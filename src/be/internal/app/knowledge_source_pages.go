package app

import (
	"context"
	"edupath/internal/domain"
	"fmt"
	"github.com/jackc/pgx/v5"
	"io"
	"os/exec"
	"path/filepath"
	"strconv"
	"strings"
	"time"
)

var sourcePreviewSlots = make(chan struct{}, 2)

func (a *App) SourcePages(ctx context.Context, u domain.User, id string) ([]map[string]any, error) {
	if _, err := a.Book(ctx, u, id); err != nil {
		var allowed bool
		if !u.CanCourse("STUDENT", "") {
			return nil, err
		}
		if e := a.DB.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM knowledge_versions v JOIN knowledge_documents d ON d.id=v.document_id JOIN lessons l ON l.id=d.lesson_id WHERE v.id=$1 AND v.school_id=$2 AND v.subject=$3 AND v.grade=$4 AND v.status='PUBLISHED' AND v.active AND l.school_id=v.school_id AND l.subject=v.subject AND l.grade=v.grade)`, id, u.SchoolID, u.SubjectCode(), u.GradeLevel()).Scan(&allowed); e != nil {
			return nil, e
		}
		if !allowed {
			return nil, Forbidden
		}
	}
	var count *int
	if err := a.DB.QueryRow(ctx, `SELECT pdf_pages FROM knowledge_versions WHERE id=$1`, id).Scan(&count); err != nil {
		return nil, err
	}
	if count == nil {
		taskCtx, cancel := context.WithTimeout(ctx, 15*time.Second)
		defer cancel()
		cmd := exec.CommandContext(taskCtx, "pdfinfo", filepath.Join(a.Config.DataDir, id+".pdf"))
		pipe, err := cmd.StdoutPipe()
		if err != nil {
			return nil, err
		}
		if err = cmd.Start(); err != nil {
			return nil, err
		}
		raw, readErr := io.ReadAll(io.LimitReader(pipe, (1<<20)+1))
		if len(raw) > 1<<20 {
			cmd.Process.Kill()
			cmd.Wait()
			return nil, Fail(422, "PDF_UNREADABLE", "Thông tin tệp PDF quá lớn. Hãy xuất lại tệp của riêng bài học.")
		}
		if err = cmd.Wait(); err != nil || readErr != nil {
			return nil, Fail(422, "PDF_UNREADABLE", "Chưa mở được PDF. Kiểm tra tệp đã tải lên.")
		}
		n := 0
		for _, line := range strings.Split(string(raw), "\n") {
			if strings.HasPrefix(line, "Pages:") {
				n, _ = strconv.Atoi(strings.TrimSpace(strings.TrimPrefix(line, "Pages:")))
			}
		}
		if n < 1 || n > 300 {
			return nil, Fail(422, "PDF_PAGE_LIMIT", "Mỗi tài liệu hỗ trợ tối đa 300 trang. Hãy chọn PDF của riêng bài học.")
		}
		if _, err = a.DB.Exec(ctx, `UPDATE knowledge_versions SET pdf_pages=$2 WHERE id=$1`, id, n); err != nil {
			return nil, err
		}
		count = &n
	}
	out := []map[string]any{}
	for p := 1; p <= *count; p++ {
		out = append(out, map[string]any{"version_id": id, "page": p})
	}
	return out, nil
}

func (a *App) SourcePageImage(ctx context.Context, u domain.User, id string, page int) ([]byte, error) {
	select {
	case sourcePreviewSlots <- struct{}{}:
		defer func() { <-sourcePreviewSlots }()
	case <-ctx.Done():
		return nil, ctx.Err()
	}
	pages, err := a.SourcePages(ctx, u, id)
	if err != nil {
		return nil, err
	}
	if page < 1 || page > len(pages) {
		return nil, Forbidden
	}
	taskCtx, cancel := context.WithTimeout(ctx, 20*time.Second)
	defer cancel()
	cmd := exec.CommandContext(taskCtx, "pdftoppm", "-f", strconv.Itoa(page), "-l", strconv.Itoa(page), "-singlefile", "-scale-to", "1100", "-png", filepath.Join(a.Config.DataDir, id+".pdf"))
	pipe, err := cmd.StdoutPipe()
	if err != nil {
		return nil, err
	}
	if err = cmd.Start(); err != nil {
		return nil, err
	}
	raw, readErr := io.ReadAll(io.LimitReader(pipe, (8<<20)+1))
	if len(raw) > 8<<20 {
		cmd.Process.Kill()
		cmd.Wait()
		return nil, Fail(422, "PDF_IMAGE_LIMIT", "Trang quá lớn để xem trước.")
	}
	waitErr := cmd.Wait()
	if readErr != nil || waitErr != nil {
		return nil, Fail(422, "PDF_PREVIEW_FAILED", "Chưa tạo được ảnh xem trước. Bạn vẫn có thể mở PDF gốc.")
	}
	return raw, nil
}

type SectionPageInput struct {
	VersionID   string `json:"versionId"`
	Page        int    `json:"page"`
	PrintedPage int    `json:"printedPage"`
}

func (a *App) SetSectionPages(ctx context.Context, u domain.User, section string, pages []SectionPageInput, revision int) error {
	m, err := One(ctx, a.DB, `SELECT s.lesson_id FROM lesson_sections s JOIN lessons l ON l.id=s.lesson_id WHERE s.id=$1 AND l.school_id=$2 AND l.subject=$3 AND l.grade=$4`, section, u.SchoolID, u.SubjectCode(), u.GradeLevel())
	if err != nil {
		return Forbidden
	}
	if err = a.requireLessonEditor(ctx, u, stringValue(m, "lesson_id")); err != nil {
		return err
	}
	if len(pages) > 300 {
		return Fail(400, "VALIDATION", "Chọn tối đa 300 trang cho một phần học.")
	}
	return a.Change(ctx, u, "SECTION_SOURCE_PAGES_SAVED", section, func(tx pgx.Tx) error {
		var current int
		if err := tx.QueryRow(ctx, `SELECT source_revision FROM lesson_sections WHERE id=$1 FOR UPDATE`, section).Scan(&current); err != nil {
			return err
		}
		if current != revision {
			return Fail(409, "STALE_REVISION", "Danh sách trang đã được cập nhật. Mở lại phần học trước khi lưu.")
		}
		old, err := Rows(ctx, tx, `SELECT p.version_id,p.page,v.status FROM knowledge_section_pages p JOIN knowledge_versions v ON v.id=p.version_id WHERE p.section_id=$1 AND v.status<>'ARCHIVED' ORDER BY p.version_id,p.page`, section)
		if err != nil {
			return err
		}
		selected := map[string]bool{}
		for _, p := range pages {
			key := fmt.Sprintf("%s:%d", p.VersionID, p.Page)
			if selected[key] || p.PrintedPage < 0 || p.PrintedPage > 10000 {
				return Fail(400, "VALIDATION", "Trang bị lặp hoặc số trang sách chưa hợp lệ.")
			}
			selected[key] = true
			v, err := One(ctx, tx, `SELECT v.status,v.pdf_pages FROM knowledge_versions v JOIN knowledge_documents d ON d.id=v.document_id WHERE v.id=$1 AND d.lesson_id=$2 AND v.school_id=$3 AND v.subject=$4 AND v.grade=$5 FOR UPDATE OF v`, p.VersionID, m["lesson_id"], u.SchoolID, u.SubjectCode(), u.GradeLevel())
			if err != nil {
				return Forbidden
			}
			if p.Page < 1 || p.Page > intValue(v, "pdf_pages") {
				return Fail(400, "VALIDATION", "Mở kho trang để kiểm tra trang PDF trước khi chọn.")
			}
			if v["status"] == "PUBLISHED" {
				found := false
				for _, o := range old {
					if o["version_id"] == p.VersionID && intValue(o, "page") == p.Page {
						found = true
					}
				}
				if !found {
					return InvalidState
				}
				continue
			}
			if v["status"] != "DRAFT" && v["status"] != "READY_FOR_REVIEW" && v["status"] != "PROCESSING_FAILED" {
				return InvalidState
			}
			if _, err = tx.Exec(ctx, `INSERT INTO knowledge_section_pages(section_id,version_id,page,printed_page,selected_by) VALUES($1,$2,$3,NULLIF($4,0),$5) ON CONFLICT(section_id,version_id,page) DO UPDATE SET printed_page=EXCLUDED.printed_page,selected_by=EXCLUDED.selected_by`, section, p.VersionID, p.Page, p.PrintedPage, u.ID); err != nil {
				return err
			}
		}
		for _, o := range old {
			if !selected[fmt.Sprintf("%s:%d", o["version_id"], intValue(o, "page"))] {
				if o["status"] == "PUBLISHED" || o["status"] == "SUBMITTED" {
					return InvalidState
				}
				if _, err = tx.Exec(ctx, `DELETE FROM knowledge_section_pages WHERE section_id=$1 AND version_id=$2 AND page=$3`, section, o["version_id"], o["page"]); err != nil {
					return err
				}
			}
		}
		_, err = tx.Exec(ctx, `UPDATE lesson_sections SET source_revision=source_revision+1 WHERE id=$1`, section)
		return err
	}, map[string]any{"pages": pages})
}
