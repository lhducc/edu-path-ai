package app

import (
	"context"
	"edupath/internal/domain"
	"github.com/jackc/pgx/v5"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"time"
)

func (a *App) validateDocumentScope(ctx context.Context, u domain.User, in BookInput) error {
	if in.DocumentID != "" {
		var exists bool
		if err := a.DB.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM knowledge_documents WHERE id=$1 AND school_id=$2 AND subject=$3 AND grade=$4 AND COALESCE(lesson_id,'')=$5 AND COALESCE(section_id,'')=$6 AND shared=$7)`, in.DocumentID, u.SchoolID, u.SubjectCode(), u.GradeLevel(), in.LessonID, in.SectionID, in.Shared).Scan(&exists); err != nil {
			return err
		}
		if !exists {
			return Forbidden
		}
		return nil
	}
	if in.Shared {
		if in.LessonID != "" || in.SectionID != "" {
			return Fail(400, "VALIDATION", "Tài liệu dùng chung không gắn riêng một bài hoặc phần.")
		}
		return nil
	}
	var exists bool
	if err := a.DB.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM lessons l WHERE l.id=$1 AND l.school_id=$2 AND l.subject=$3 AND l.grade=$4 AND ($5='' OR EXISTS(SELECT 1 FROM lesson_sections s WHERE s.id=$5 AND s.lesson_id=l.id)))`, in.LessonID, u.SchoolID, u.SubjectCode(), u.GradeLevel(), in.SectionID).Scan(&exists); err != nil {
		return err
	}
	if !exists {
		return Forbidden
	}
	return nil
}
func (a *App) validateKnowledgeChunks(ctx context.Context, tx pgx.Tx, u domain.User, id string) error {
	var total, invalid int
	err := tx.QueryRow(ctx, `SELECT count(*),count(*) FILTER(WHERE length(trim(c.content))=0 OR (NOT COALESCE(d.shared,false) AND c.lesson_id IS NULL) OR (d.lesson_id IS NOT NULL AND c.lesson_id IS DISTINCT FROM d.lesson_id) OR (c.section_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM lesson_sections s WHERE s.id=c.section_id AND s.lesson_id=c.lesson_id)) OR ($2 AND (c.embedding IS NULL OR c.embedding_model<>$3))) FROM chunks c JOIN knowledge_versions v ON v.id=c.version_id LEFT JOIN knowledge_documents d ON d.id=v.document_id WHERE v.id=$1`, id, a.Config.GeminiKey != "", a.Config.EmbeddingModel).Scan(&total, &invalid)
	if err != nil {
		return err
	}
	if total == 0 || invalid > 0 {
		return Fail(409, "KNOWLEDGE_NOT_READY", "Kiểm tra nội dung, trang nguồn và bài/phần trước khi gửi duyệt.")
	}
	return nil
}
func (a *App) ReviewKnowledge(ctx context.Context, u domain.User, id, action, note string) error {
	cap := "edit"
	if action == "publish" || action == "reject" || action == "archive" {
		cap = "review"
	}
	if err := a.requireKnowledge(ctx, u, cap); err != nil {
		return err
	}
	if cap == "edit" {
		if err := a.requireSourceEditor(ctx, u, id); err != nil {
			return err
		}
	}
	if len(note) > 2000 {
		return Fail(400, "VALIDATION", "Ghi chú duyệt tối đa 2.000 ký tự.")
	}
	return a.Change(ctx, u, "KNOWLEDGE_"+strings.ToUpper(action), id, func(tx pgx.Tx) error {
		m, err := One(ctx, tx, `SELECT status,document_id FROM knowledge_versions WHERE id=$1 AND school_id=$2 AND subject=$3 AND grade=$4 FOR UPDATE`, id, u.SchoolID, u.SubjectCode(), u.GradeLevel())
		if err != nil {
			return Forbidden
		}
		state := stringValue(m, "status")
		switch action {
		case "process", "retry":
			if state != "DRAFT" && state != "PROCESSING_FAILED" {
				return InvalidState
			}
			_, err = tx.Exec(ctx, `UPDATE knowledge_versions SET status='UPLOADED',error='',processing_requested_by=$2,updated_by=$2,updated_at=now() WHERE id=$1`, id, u.ID)
		case "submit":
			if state != "READY_FOR_REVIEW" {
				return InvalidState
			}
			if err = a.validateKnowledgeChunks(ctx, tx, u, id); err != nil {
				return err
			}
			_, err = tx.Exec(ctx, `UPDATE knowledge_versions SET status='SUBMITTED',submitted_by=$2,submitted_at=now(),updated_by=$2,updated_at=now(),review_note='' WHERE id=$1`, id, u.ID)
		case "reject":
			if state != "SUBMITTED" {
				return InvalidState
			}
			if strings.TrimSpace(note) == "" {
				return Fail(400, "VALIDATION", "Nhập nội dung cần sửa để trả về người biên soạn.")
			}
			_, err = tx.Exec(ctx, `UPDATE knowledge_versions SET status='READY_FOR_REVIEW',review_note=$2,reviewed_by=$3,updated_by=$3,updated_at=now() WHERE id=$1`, id, note, u.ID)
		case "publish":
			if state != "SUBMITTED" {
				return InvalidState
			}
			if err = a.validateKnowledgeChunks(ctx, tx, u, id); err != nil {
				return err
			}
			// A document is the publication boundary; other lesson sources stay active.
			var old []map[string]any
			old, err = Rows(ctx, tx, `UPDATE knowledge_versions SET status='ARCHIVED',active=false WHERE document_id=$1 AND id<>$2 AND active RETURNING id`, m["document_id"], id)
			if err != nil {
				return err
			}
			for _, v := range old {
				if err = a.Audit(ctx, tx, u, "KNOWLEDGE_ARCHIVED", stringValue(v, "id"), map[string]any{"replacedBy": id}); err != nil {
					return err
				}
			}
			_, err = tx.Exec(ctx, `UPDATE knowledge_versions SET status='PUBLISHED',active=true,published_by=$2,reviewed_by=$2,updated_by=$2,updated_at=now(),review_note=$3 WHERE id=$1`, id, u.ID, note)
		case "archive":
			if state != "PUBLISHED" {
				return InvalidState
			}
			_, err = tx.Exec(ctx, `UPDATE knowledge_versions SET status='ARCHIVED',active=false,updated_by=$2,updated_at=now() WHERE id=$1`, id, u.ID)
		default:
			return InvalidState
		}
		return err
	}, map[string]any{"note": note})
}

type ReviewedPage struct {
	Page        int    `json:"page"`
	PrintedPage int    `json:"printedPage"`
	SectionID   string `json:"sectionId"`
	Content     string `json:"content"`
}

func (a *App) SaveReviewedPages(ctx context.Context, u domain.User, id string, pages []ReviewedPage, revision int) error {
	if err := a.requireSourceEditor(ctx, u, id); err != nil {
		return err
	}
	if len(pages) == 0 || len(pages) > 30 {
		return Fail(400, "VALIDATION", "Nhập từ 1–30 trang để đối chiếu.")
	}
	for _, p := range pages {
		if p.Page < 1 || p.Page > 10000 || p.PrintedPage < 0 || p.PrintedPage > 10000 || len(strings.TrimSpace(p.Content)) < 2 || len(p.Content) > 12000 {
			return Fail(400, "VALIDATION", "Kiểm tra số trang; nội dung không được để trống hoặc quá dài. Hãy chia nội dung dài thành các đoạn nhỏ hơn.")
		}
	}
	return a.Change(ctx, u, "KNOWLEDGE_CONTENT_EDITED", id, func(tx pgx.Tx) error {
		m, err := One(ctx, tx, `SELECT v.status,v.revision,d.lesson_id,d.section_id,d.shared FROM knowledge_versions v JOIN knowledge_documents d ON d.id=v.document_id WHERE v.id=$1 AND v.school_id=$2 AND v.subject=$3 AND v.grade=$4 FOR UPDATE OF v`, id, u.SchoolID, u.SubjectCode(), u.GradeLevel())
		if err != nil {
			return Forbidden
		}
		if revision != intValue(m, "revision") {
			return Fail(409, "STALE_REVISION", "Tài liệu đã được người khác cập nhật. Giữ lại nội dung đang soạn và tải lại trước khi lưu.")
		}
		if m["status"] != "DRAFT" && m["status"] != "READY_FOR_REVIEW" && m["status"] != "PROCESSING_FAILED" {
			return InvalidState
		}
		// Submitted/published versions are immutable; replacement is only within a draft.
		if _, err = tx.Exec(ctx, `DELETE FROM chunks WHERE version_id=$1`, id); err != nil {
			return err
		}
		for i, p := range pages {
			section := p.SectionID
			if stringValue(m, "section_id") != "" {
				section = stringValue(m, "section_id")
			}
			if section != "" {
				var valid bool
				if err = tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM lesson_sections WHERE id=$1 AND lesson_id=$2)`, section, m["lesson_id"]).Scan(&valid); err != nil {
					return err
				}
				if !valid {
					return Forbidden
				}
			}
			if _, err = tx.Exec(ctx, `INSERT INTO chunks(id,version_id,lesson_id,section_id,page,printed_page,position,content) VALUES($1,$2,$3,NULLIF($4,''),$5,NULLIF($6,0),$7,$8)`, ID(), id, m["lesson_id"], section, p.Page, p.PrintedPage, i, strings.TrimSpace(p.Content)); err != nil {
				return err
			}
		}
		_, err = tx.Exec(ctx, `UPDATE knowledge_versions SET status='READY_FOR_REVIEW',error='',updated_by=$2,updated_at=now(),revision=revision+1 WHERE id=$1`, id, u.ID)
		return err
	})
}

func (a *App) ExtractKnowledgeText(ctx context.Context, u domain.User, id string) error {
	if err := a.requireSourceEditor(ctx, u, id); err != nil {
		return err
	}
	m, err := a.Book(ctx, u, id)
	if err != nil {
		return err
	}
	state := stringValue(m, "status")
	if state != "DRAFT" && state != "PROCESSING_FAILED" {
		return InvalidState
	}
	taskCtx, cancel := context.WithTimeout(ctx, 60*time.Second)
	defer cancel()
	cmd := exec.CommandContext(taskCtx, "pdftotext", "-layout", "-enc", "UTF-8", filepath.Join(a.Config.DataDir, id+".pdf"), "-")
	pipe, err := cmd.StdoutPipe()
	if err != nil {
		return err
	}
	if err = cmd.Start(); err != nil {
		return Fail(422, "EXTRACTION_FAILED", "Chưa trích xuất được chữ từ PDF. Bạn có thể biên soạn bản đối chiếu.")
	}
	raw, readErr := io.ReadAll(io.LimitReader(pipe, (4<<20)+1))
	if len(raw) > 4<<20 {
		cmd.Process.Kill()
		cmd.Wait()
		return Fail(422, "EXTRACTION_TOO_LARGE", "Tài liệu quá dài. Chọn PDF của riêng bài học.")
	}
	waitErr := cmd.Wait()
	if readErr != nil || waitErr != nil {
		return Fail(422, "EXTRACTION_FAILED", "Chưa trích xuất được PDF. Kiểm tra tệp hoặc biên soạn bản đối chiếu.")
	}
	parts := SplitPages(string(raw))
	if len(parts) == 0 {
		return Fail(422, "OCR_REQUIRED", "PDF chưa có lớp chữ. Cần đọc ảnh và đối chiếu trước; bạn có thể nhập nội dung đã kiểm tra.")
	}
	if len(parts) > 30 {
		return Fail(422, "EXTRACTION_TOO_LARGE", "Chỉ trích tối đa 30 đoạn mỗi tài liệu. Chọn phạm vi nhỏ hơn.")
	}
	pages := make([]ReviewedPage, 0, len(parts))
	for _, p := range parts {
		pages = append(pages, ReviewedPage{Page: p.Page, Content: p.Content})
	}
	return a.SaveReviewedPages(ctx, u, id, pages, intValue(m, "revision"))
}
func (a *App) ReviseKnowledge(ctx context.Context, u domain.User, id string) (string, error) {
	if err := a.requireSourceEditor(ctx, u, id); err != nil {
		return "", err
	}
	prior, err := a.Book(ctx, u, id)
	if err != nil {
		return "", err
	}
	if prior["status"] != "PUBLISHED" || prior["document_id"] == nil {
		return "", InvalidState
	}
	next := ID()
	original, err := os.Open(filepath.Join(a.Config.DataDir, id+".pdf"))
	if err != nil {
		return "", Fail(409, "ORIGINAL_REQUIRED", "Chưa mở được PDF gốc để tạo phiên bản mới.")
	}
	defer original.Close()
	target := filepath.Join(a.Config.DataDir, next+".pdf")
	out, err := os.OpenFile(target, os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0600)
	if err != nil {
		return "", err
	}
	_, err = io.Copy(out, io.LimitReader(original, 32<<20))
	closeErr := out.Close()
	if err == nil {
		err = closeErr
	}
	if err != nil {
		os.Remove(target)
		return "", err
	}
	err = a.Change(ctx, u, "KNOWLEDGE_REVISION_CREATED", next, func(tx pgx.Tx) error {
		// Lock the source so archive/publication racing this request cannot fork stale content.
		var state string
		if err := tx.QueryRow(ctx, `SELECT status FROM knowledge_versions WHERE id=$1 FOR SHARE`, id).Scan(&state); err != nil {
			return err
		}
		if state != "PUBLISHED" {
			return InvalidState
		}
		if _, err := tx.Exec(ctx, `INSERT INTO knowledge_versions(id,school_id,subject,grade,document_id,title,publisher,book_series,version_label,filename,checksum,status,uploaded_by,updated_by) SELECT $2,school_id,subject,grade,document_id,title,publisher,book_series,left(version_label,45)||' · '||$2,filename,checksum,'READY_FOR_REVIEW',$3,$3 FROM knowledge_versions WHERE id=$1`, id, next, u.ID); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `INSERT INTO knowledge_section_pages(section_id,version_id,page,printed_page,selected_by) SELECT section_id,$2,page,printed_page,$3 FROM knowledge_section_pages WHERE version_id=$1`, id, next, u.ID); err != nil {
			return err
		}
		_, err := tx.Exec(ctx, `INSERT INTO chunks(id,version_id,lesson_id,section_id,page,printed_page,position,content,embedding,embedding_model) SELECT $2||'-'||position,$2,lesson_id,section_id,page,printed_page,position,content,embedding,embedding_model FROM chunks WHERE version_id=$1`, id, next)
		return err
	}, map[string]any{"previousVersion": id})
	if err != nil {
		os.Remove(target)
	}
	return next, err
}
