package app

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"time"

	"edupath/internal/domain"
	"github.com/jackc/pgx/v5"
)

type BookInput struct {
	Title     string `json:"title"`
	Publisher string `json:"publisher"`
	Version   string `json:"version"`
	Series    string `json:"series"`
}

func validateBookInput(u domain.User, in BookInput) (BookInput, error) {
	in.Title = strings.TrimSpace(in.Title)
	in.Publisher = strings.TrimSpace(in.Publisher)
	in.Version = strings.TrimSpace(in.Version)
	in.Series = strings.TrimSpace(in.Series)
	if in.Series == "" && u.SubjectCode() == "TIN6" && u.GradeLevel() == 6 {
		in.Series = "Kết nối tri thức với cuộc sống"
	}
	if in.Title == "" || in.Publisher == "" || in.Version == "" || in.Series == "" || len(in.Title) > 200 || len(in.Publisher) > 200 || len(in.Version) > 80 || len(in.Series) > 200 {
		return in, Fail(400, "VALIDATION", "Điền tên nguồn, bộ sách, nhà xuất bản và phiên bản hợp lệ.")
	}
	return in, nil
}

func (a *App) UploadBook(ctx context.Context, u domain.User, in BookInput, filename string, reader io.Reader) (string, error) {
	if !u.Can("SUBJECT_HEAD", u.SubjectCode(), "") {
		return "", Forbidden
	}
	validated, validationErr := validateBookInput(u, in)
	if validationErr != nil {
		return "", validationErr
	}
	in = validated
	if err := os.MkdirAll(a.Config.DataDir, 0700); err != nil {
		return "", err
	}
	id := ID()
	path := filepath.Join(a.Config.DataDir, id+".pdf")
	f, err := os.OpenFile(path, os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0600)
	if err != nil {
		return "", err
	}
	hash := sha256.New()
	n, err := io.Copy(io.MultiWriter(f, hash), io.LimitReader(reader, 32<<20))
	closeErr := f.Close()
	if err == nil {
		err = closeErr
	}
	if err != nil || n < 5 || n >= 32<<20 {
		os.Remove(path)
		return "", Fail(400, "UPLOAD_INVALID", "PDF phải có nội dung và nhỏ hơn 32 MB.")
	}
	head := make([]byte, 5)
	check, err := os.Open(path)
	if err != nil {
		return "", err
	}
	_, err = io.ReadFull(check, head)
	check.Close()
	if err != nil || string(head) != "%PDF-" {
		os.Remove(path)
		return "", Fail(400, "UPLOAD_INVALID", "Chỉ nhận tệp PDF hợp lệ.")
	}
	err = a.Change(ctx, u, "KNOWLEDGE_UPLOADED", id, func(tx pgx.Tx) error {
		_, err := tx.Exec(ctx, `INSERT INTO knowledge_versions(id,school_id,title,book_series,publisher,version_label,filename,checksum,status,uploaded_by,subject,grade,processing_requested_by) VALUES($1,$2,$3,$9,$4,$5,$6,$7,'UPLOADED',$8,$10,$11,$8)`, id, u.SchoolID, in.Title, in.Publisher, in.Version, filepath.Base(filename), hex.EncodeToString(hash.Sum(nil)), u.ID, in.Series, u.SubjectCode(), u.GradeLevel())
		return err
	})
	if err != nil {
		os.Remove(path)
	}
	return id, err
}
func (a *App) Books(ctx context.Context, u domain.User) ([]map[string]any, error) {
	if !u.Can("SUBJECT_HEAD", u.SubjectCode(), "") && !u.Can("ADMIN", "", "") {
		return nil, Forbidden
	}
	return Rows(ctx, a.DB, "SELECT id,title,book_series,publisher,version_label,status,active,error,created_at,(SELECT count(*) FROM chunks c WHERE c.version_id=v.id) chunk_count FROM knowledge_versions v WHERE school_id=$1 AND subject=$2 AND grade=$3 ORDER BY created_at DESC", u.SchoolID, u.SubjectCode(), u.GradeLevel())
}
func (a *App) Book(ctx context.Context, u domain.User, id string) (map[string]any, error) {
	if !u.Can("SUBJECT_HEAD", u.SubjectCode(), "") {
		return nil, Forbidden
	}
	m, err := One(ctx, a.DB, "SELECT id,title,publisher,version_label,book_series,status,error FROM knowledge_versions WHERE id=$1 AND school_id=$2 AND subject=$3 AND grade=$4", id, u.SchoolID, u.SubjectCode(), u.GradeLevel())
	if err != nil {
		return nil, err
	}
	c, err := Rows(ctx, a.DB, "SELECT id,lesson_id,page,position,content FROM chunks WHERE version_id=$1 ORDER BY position", id)
	m["chunks"] = c
	return m, err
}
func (a *App) EditBookMetadata(ctx context.Context, u domain.User, id string, in BookInput) error {
	if !u.Can("SUBJECT_HEAD", u.SubjectCode(), "") {
		return Forbidden
	}
	validated, err := validateBookInput(u, in)
	if err != nil {
		return err
	}
	in = validated
	details := map[string]any{"after": in}
	return a.Change(ctx, u, "KNOWLEDGE_METADATA_EDITED", id, func(tx pgx.Tx) error {
		prior, err := One(ctx, tx, "SELECT title,publisher,version_label,book_series,status FROM knowledge_versions WHERE id=$1 AND school_id=$2 AND subject=$3 AND grade=$4 FOR UPDATE", id, u.SchoolID, u.SubjectCode(), u.GradeLevel())
		if err != nil {
			return err
		}
		state := stringValue(prior, "status")
		if state != "UPLOADED" && state != "PROCESSING_FAILED" && state != "READY_FOR_REVIEW" {
			return InvalidState
		}
		details["before"] = prior
		return checkChanged(tx.Exec(ctx, "UPDATE knowledge_versions SET title=$2,publisher=$3,version_label=$4,book_series=$5 WHERE id=$1", id, in.Title, in.Publisher, in.Version, in.Series))
	}, details)
}
func (a *App) MapChunk(ctx context.Context, u domain.User, id, lesson string) error {
	if !u.Can("SUBJECT_HEAD", u.SubjectCode(), "") {
		return Forbidden
	}
	return a.Change(ctx, u, "KNOWLEDGE_CHUNK_MAPPED", id, func(tx pgx.Tx) error {
		return checkChanged(tx.Exec(ctx, `UPDATE chunks c SET lesson_id=l.id FROM knowledge_versions v,lessons l WHERE c.id=$1 AND c.version_id=v.id AND v.school_id=$3 AND v.subject=$4 AND v.grade=$5 AND v.status='READY_FOR_REVIEW' AND l.id=$2 AND l.school_id=v.school_id AND l.subject=v.subject AND l.grade=v.grade`, id, lesson, u.SchoolID, u.SubjectCode(), u.GradeLevel()))
	})
}
func (a *App) BookAction(ctx context.Context, u domain.User, id, action string) error {
	if !u.Can("SUBJECT_HEAD", u.SubjectCode(), "") {
		return Forbidden
	}
	return a.Change(ctx, u, "KNOWLEDGE_"+action, id, func(tx pgx.Tx) error {
		m, err := One(ctx, tx, "SELECT status FROM knowledge_versions WHERE id=$1 AND school_id=$2 AND subject=$3 AND grade=$4 FOR UPDATE", id, u.SchoolID, u.SubjectCode(), u.GradeLevel())
		if err != nil {
			return err
		}
		state := stringValue(m, "status")
		switch action {
		case "retry":
			if state != "PROCESSING_FAILED" {
				return InvalidState
			}
			_, err = tx.Exec(ctx, "UPDATE knowledge_versions SET status='UPLOADED',error='',processing_requested_by=$2 WHERE id=$1", id, u.ID)
			return err
		case "publish":
			if state != "READY_FOR_REVIEW" {
				return InvalidState
			}
			var total, invalid int
			if err = tx.QueryRow(ctx, "SELECT count(*),count(*) FILTER(WHERE lesson_id IS NULL OR embedding IS NULL OR embedding_model<>$2) FROM chunks WHERE version_id=$1", id, a.Config.EmbeddingModel).Scan(&total, &invalid); err != nil {
				return err
			}
			if total == 0 || invalid > 0 {
				return Fail(409, "KNOWLEDGE_NOT_READY", "Gán bài học cho tất cả đoạn và hoàn thành embedding trước khi xuất bản.")
			}
			old, err := Rows(ctx, tx, "UPDATE knowledge_versions SET status='ARCHIVED',active=false WHERE school_id=$1 AND subject=$2 AND grade=$3 AND active RETURNING id", u.SchoolID, u.SubjectCode(), u.GradeLevel())
			if err != nil {
				return err
			}
			for _, v := range old {
				if err = a.Audit(ctx, tx, u, "KNOWLEDGE_ARCHIVED", stringValue(v, "id"), map[string]any{"replacedBy": id}); err != nil {
					return err
				}
			}
			_, err = tx.Exec(ctx, "UPDATE knowledge_versions SET status='PUBLISHED',active=true,reviewed_by=$2,published_by=$2 WHERE id=$1", id, u.ID)
			return err
		case "archive":
			if state != "PUBLISHED" {
				return InvalidState
			}
			_, err = tx.Exec(ctx, "UPDATE knowledge_versions SET status='ARCHIVED',active=false WHERE id=$1", id)
			return err
		}
		return InvalidState
	})
}

// SplitPages preserves page provenance and never rewrites academic wording.
func SplitPages(text string) []struct {
	Page    int
	Content string
} {
	out := []struct {
		Page    int
		Content string
	}{}
	for page, raw := range strings.Split(text, "\f") {
		raw = strings.TrimSpace(raw)
		if raw == "" {
			continue
		}
		paragraphs := strings.Split(raw, "\n\n")
		buffer := ""
		flush := func() {
			if strings.TrimSpace(buffer) != "" {
				out = append(out, struct {
					Page    int
					Content string
				}{page + 1, strings.TrimSpace(buffer)})
				buffer = ""
			}
		}
		for _, p := range paragraphs {
			r := []rune(p)
			for len(r) > 1800 {
				flush()
				out = append(out, struct {
					Page    int
					Content string
				}{page + 1, string(r[:1800])})
				r = r[1800:]
			}
			if len([]rune(buffer))+len(r) > 1800 {
				flush()
			}
			buffer += string(r) + "\n\n"
		}
		flush()
	}
	return out
}
func (a *App) ProcessOne(ctx context.Context) error {
	tx, err := a.DB.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	rows, err := Rows(ctx, tx, "SELECT id,school_id,COALESCE(processing_requested_by,uploaded_by) requested_by,subject,grade FROM knowledge_versions WHERE status='UPLOADED' ORDER BY created_at FOR UPDATE SKIP LOCKED LIMIT 1")
	if err != nil || len(rows) == 0 {
		return err
	}
	id := stringValue(rows[0], "id")
	u, authErr := a.User(ctx, stringValue(rows[0], "requested_by"))
	u.ActiveSubject = stringValue(rows[0], "subject")
	u.ActiveGrade = intValue(rows[0], "grade")
	if authErr != nil || !u.Can("SUBJECT_HEAD", u.SubjectCode(), "") {
		if _, err = tx.Exec(ctx, "UPDATE knowledge_versions SET status='PROCESSING_FAILED',error='Người yêu cầu xử lý không còn quyền. Tổ trưởng hợp lệ cần kiểm tra và thử lại.' WHERE id=$1", id); err != nil {
			return err
		}
		actor := domain.User{ID: "system:knowledge-worker", SchoolID: stringValue(rows[0], "school_id")}
		if err = a.Audit(ctx, tx, actor, "KNOWLEDGE_PROCESSING_DENIED", id, map[string]any{"requestedBy": rows[0]["requested_by"]}); err != nil {
			return err
		}
		return tx.Commit(ctx)
	}
	if _, err = tx.Exec(ctx, "UPDATE knowledge_versions SET status='PROCESSING',processing_updated_at=now() WHERE id=$1", id); err != nil {
		return err
	}
	if err = a.Audit(ctx, tx, u, "KNOWLEDGE_PROCESSING_STARTED", id, map[string]any{}); err != nil {
		return err
	}
	if err = tx.Commit(ctx); err != nil {
		return err
	}
	processErr := a.process(ctx, u, id)
	finishCtx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()
	if processErr != nil {
		return a.Change(finishCtx, u, "KNOWLEDGE_PROCESSING_FAILED", id, func(tx pgx.Tx) error {
			_, err := tx.Exec(finishCtx, "UPDATE knowledge_versions SET status='PROCESSING_FAILED',error=$2 WHERE id=$1", id, processErr.Error())
			return err
		})
	}
	return nil
}
func (a *App) process(ctx context.Context, u domain.User, id string) error {
	path := filepath.Join(a.Config.DataDir, id+".pdf")
	outPath := filepath.Join(a.Config.DataDir, id+".txt")
	defer os.Remove(outPath)
	extractCtx, cancel := context.WithTimeout(ctx, 90*time.Second)
	defer cancel()
	cmd := exec.CommandContext(extractCtx, "pdftotext", "-layout", "-enc", "UTF-8", path, outPath)
	if err := cmd.Run(); err != nil {
		return Fail(422, "EXTRACTION_FAILED", "Không trích xuất được PDF. Kiểm tra tệp hoặc cài Poppler; sách scan cần quy trình OCR được kiểm tra riêng.")
	}
	info, err := os.Stat(outPath)
	if err != nil {
		return err
	}
	if info.Size() > 4<<20 {
		return Fail(422, "EXTRACTION_TOO_LARGE", "Nội dung trích xuất vượt giới hạn 4 MB.")
	}
	text, err := os.ReadFile(outPath)
	if err != nil {
		return err
	}
	parts := SplitPages(string(text))
	if len(parts) == 0 || len(parts) > 3000 {
		return Fail(422, "EXTRACTION_FAILED", "Không có văn bản phù hợp hoặc số đoạn quá lớn. Cần kiểm tra PDF/OCR.")
	}
	for i, p := range parts {
		var already bool
		if err = a.DB.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM chunks WHERE version_id=$1 AND position=$2 AND content=$3 AND embedding_model=$4 AND embedding IS NOT NULL)", id, i, p.Content, a.Config.EmbeddingModel).Scan(&already); err != nil {
			return err
		}
		if already {
			continue
		}
		v, err := a.embed(ctx, u, p.Content, true)
		if err != nil {
			return err
		}
		if _, err = a.DB.Exec(ctx, "INSERT INTO chunks(id,version_id,page,position,content,embedding,embedding_model) VALUES($1,$2,$3,$4,$5,$6::vector,$7) ON CONFLICT(version_id,position) DO UPDATE SET content=EXCLUDED.content,embedding=EXCLUDED.embedding,embedding_model=EXCLUDED.embedding_model", ID(), id, p.Page, i, p.Content, Vector(v), a.Config.EmbeddingModel); err != nil {
			return err
		}
		if _, err = a.DB.Exec(ctx, "UPDATE knowledge_versions SET processing_updated_at=now() WHERE id=$1", id); err != nil {
			return err
		}
	}
	return a.Change(ctx, u, "KNOWLEDGE_READY_FOR_REVIEW", id, func(tx pgx.Tx) error {
		_, err := tx.Exec(ctx, "UPDATE knowledge_versions SET status='READY_FOR_REVIEW',error='' WHERE id=$1", id)
		return err
	})
}
func (a *App) Worker(ctx context.Context) error {
	jobs := make(chan error, 1)
	go func() {
		jobTicker := time.NewTicker(3 * time.Second)
		defer jobTicker.Stop()
		for {
			select {
			case <-ctx.Done():
				return
			case <-jobTicker.C:
				if err := a.ProcessOne(ctx); err != nil {
					jobs <- err
					return
				}
			}
		}
	}()
	ticker := time.NewTicker(3 * time.Second)
	defer ticker.Stop()
	for {
		select {
		case <-ctx.Done():
			return nil
		case err := <-jobs:
			return err
		case <-ticker.C:
			if err := a.RecoverStaleJobs(ctx); err != nil {
				return err
			}
			expired, err := Rows(ctx, a.DB, `SELECT s.id FROM test_sessions s WHERE s.state='IN_PROGRESS' AND s.end_at<=now()`)
			if err != nil {
				return err
			}
			for _, s := range expired {
				if err = a.ExpireSession(ctx, stringValue(s, "id")); err != nil {
					return err
				}
			}
		}
	}
}

func (a *App) RecoverStaleJobs(ctx context.Context) error {
	tx, err := a.DB.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	stale, err := Rows(ctx, tx, "UPDATE knowledge_versions SET status='PROCESSING_FAILED',error='Xử lý bị gián đoạn. Kiểm tra worker rồi thử lại; các đoạn đã embedding sẽ được giữ.' WHERE status='PROCESSING' AND processing_updated_at<now()-interval '15 minutes' RETURNING id,school_id")
	if err != nil {
		return err
	}
	for _, v := range stale {
		if err = a.Audit(ctx, tx, domain.User{ID: "SYSTEM_WORKER", SchoolID: stringValue(v, "school_id")}, "KNOWLEDGE_PROCESSING_INTERRUPTED", stringValue(v, "id"), map[string]any{}); err != nil {
			return err
		}
	}
	if _, err = tx.Exec(ctx, "UPDATE ai_calls SET state='UNCERTAIN' WHERE state='RESERVED' AND created_at<now()-interval '15 minutes'"); err != nil {
		return err
	}
	if _, err = tx.Exec(ctx, "UPDATE ai_requests SET state='ABANDONED',finished_at=now() WHERE state='STARTED' AND created_at<now()-interval '15 minutes'"); err != nil {
		return err
	}
	return tx.Commit(ctx)
}
