package httpapi

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	"edupath/internal/app"
	"edupath/internal/domain"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
)

type Server struct{ App *app.App }
type Handler func(http.ResponseWriter, *http.Request, domain.User) (any, error)

func (s Server) wrap(auth bool, h Handler) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		id := app.ID()
		ctx := app.WithRequestID(r.Context(), id)
		r = r.WithContext(ctx)
		w.Header().Set("X-Request-ID", id)
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("Referrer-Policy", "same-origin")
		w.Header().Set("X-Frame-Options", "DENY")
		if s.App.Config.Production {
			w.Header().Set("Strict-Transport-Security", "max-age=31536000")
		}
		var u domain.User
		var err error
		if r.Method != "GET" && r.Method != "HEAD" && r.Header.Get("Origin") != s.App.Config.PublicURL {
			err = app.Fail(403, "INVALID_ORIGIN", "Nguồn yêu cầu không hợp lệ.")
		}
		if err == nil && auth {
			cookie, e := r.Cookie("edupath_token")
			if e != nil {
				err = app.Fail(401, "UNAUTHENTICATED", "Vui lòng đăng nhập.")
			} else {
				c, e := app.Verify(s.App.Config.JWTSecret, cookie.Value, time.Now())
				if e != nil {
					err = app.Fail(401, "UNAUTHENTICATED", "Phiên đăng nhập đã kết thúc.")
				} else {
					u, err = s.App.User(ctx, c.Subject)
					if err == nil && u.TokenVersion != c.Version {
						err = app.Fail(401, "UNAUTHENTICATED", "Phiên đăng nhập đã được thu hồi.")
					}
				}
			}
		}
		var result any
		if err == nil && auth && u.MustChangePassword && r.URL.Path != "/api/me" && r.URL.Path != "/api/logout" && r.URL.Path != "/api/password" {
			err = app.Fail(403, "PASSWORD_CHANGE_REQUIRED", "Vui lòng đổi mật khẩu tạm trước khi sử dụng nền tảng.")
		}
		if err == nil && auth {
			u.ActiveSubject = r.URL.Query().Get("subject")
			if u.ActiveSubject == "" {
				e := s.App.DB.QueryRow(ctx, "SELECT s.code FROM subjects s WHERE s.school_id=$1 ORDER BY CASE WHEN EXISTS(SELECT 1 FROM effective_assignments a WHERE a.user_id=$2 AND a.subject=s.code) THEN 0 ELSE 1 END,s.code LIMIT 1", u.SchoolID, u.ID).Scan(&u.ActiveSubject)
				if e != nil && !errors.Is(e, pgx.ErrNoRows) {
					err = e
				}
			}
			u.ActiveGrade = 6
			if requested := r.URL.Query().Get("grade"); requested != "" {
				grade, e := strconv.Atoi(requested)
				if e != nil || grade < 6 || grade > 9 {
					err = app.Fail(400, "VALIDATION", "Khối phải từ 6–9.")
				} else {
					u.ActiveGrade = grade
				}
			}
			if err == nil && u.ActiveSubject != "" {
				var exists bool
				if e := s.App.DB.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM subjects WHERE school_id=$1 AND code=$2)", u.SchoolID, u.ActiveSubject).Scan(&exists); e != nil {
					err = e
				} else if !exists {
					err = app.Forbidden
				}
			}
		}
		if err == nil {
			result, err = h(w, r, u)
		}
		if err != nil {
			status := 500
			code, msg := "INTERNAL_ERROR", "Chưa thể hoàn thành thao tác. Vui lòng thử lại."
			var ae *app.Error
			if errors.As(err, &ae) {
				status, code, msg = ae.Status, ae.Code, ae.Message
			} else {
				var pg *pgconn.PgError
				if errors.As(err, &pg) && pg.Code == "23505" {
					status, code, msg = 409, "DUPLICATE", "Thông tin đã tồn tại. Kiểm tra tên đăng nhập, thứ tự hoặc phiên bản."
				} else if errors.As(err, &pg) && pg.Code == "P0001" && strings.HasPrefix(pg.Message, "YEAR_") {
					status, code, msg = 409, pg.Message, "Năm học đã đóng, chưa mở hoặc chưa được cấu hình cho thao tác này."
					if pg.Message == "YEAR_HAS_OPEN_EXAMS" {
						msg = "Kết thúc hoặc hủy các phòng kiểm tra trước khi đóng năm học."
					}
				} else if errors.As(err, &pg) && (pg.Code == "23503" || pg.Code == "23514") {
					status, code, msg = 400, "VALIDATION", "Dữ liệu tham chiếu hoặc giá trị chưa hợp lệ. Vui lòng kiểm tra lại."
				}
				slog.Error("request failed", "request_id", id, "path", r.URL.Path, "error", err)
			}
			w.Header().Set("Content-Type", "application/json; charset=utf-8")
			w.WriteHeader(status)
			json.NewEncoder(w).Encode(map[string]any{"code": code, "message": msg, "requestId": id})
			return
		}
		if result != nil {
			w.Header().Set("Content-Type", "application/json; charset=utf-8")
			json.NewEncoder(w).Encode(result)
		}
	}
}
func body(r *http.Request, v any) error {
	d := json.NewDecoder(io.LimitReader(r.Body, 256<<10))
	d.DisallowUnknownFields()
	if err := d.Decode(v); err != nil {
		return app.Fail(400, "VALIDATION", "Dữ liệu gửi lên không hợp lệ.")
	}
	if err := d.Decode(new(any)); err != io.EOF {
		return app.Fail(400, "VALIDATION", "Chỉ nhận một đối tượng JSON.")
	}
	return nil
}
func ok(err error) (any, error) { return map[string]bool{"ok": err == nil}, err }
func (s Server) Routes() http.Handler {
	mux := http.NewServeMux()
	route := func(pattern string, h Handler) { mux.HandleFunc(pattern, s.wrap(true, h)) }
	mux.HandleFunc("GET /api/health", s.wrap(false, func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		ctx, cancel := context.WithTimeout(r.Context(), 2*time.Second)
		defer cancel()
		if err := s.App.DB.Ping(ctx); err != nil {
			return nil, app.Fail(503, "NOT_READY", "Dịch vụ dữ liệu chưa sẵn sàng.")
		}
		return map[string]string{"status": "ok"}, nil
	}))
	s.authRoutes(mux, route)
	s.lmsRoutes(route)
	s.classroomRoutes(route)
	route("GET /api/setup", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return s.App.SetupCatalog(r.Context(), u)
	})
	route("POST /api/setup/{action}", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in map[string]any
		if err := body(r, &in); err != nil {
			return nil, err
		}
		result, err := s.App.SetupChange(r.Context(), u, r.PathValue("action"), in)
		if err != nil {
			return nil, err
		}
		if err = s.refreshCookie(w, r, u.ID); err != nil {
			return nil, err
		}
		return result, nil
	})
	route("GET /api/overview", s.overview)
	route("GET /api/admin/school", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return s.App.SchoolAdmin(r.Context(), u)
	})
	route("PUT /api/admin/users/{id}/name", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in struct {
			Name string `json:"name"`
		}
		if err := body(r, &in); err != nil {
			return nil, err
		}
		return ok(s.App.UpdateUserName(r.Context(), u, r.PathValue("id"), in.Name))
	})
	route("POST /api/admin/parent-links", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in app.ParentLinkInput
		if err := body(r, &in); err != nil {
			return nil, err
		}
		if err := s.App.ParentLink(r.Context(), u, in); err != nil {
			return nil, err
		}
		if in.ParentID == u.ID {
			return ok(s.refreshCookie(w, r, u.ID))
		}
		return ok(nil)
	})
	for _, method := range []string{"POST", "PUT"} {
		pattern := method + " /api/admin/{kind}"
		if method == "PUT" {
			pattern += "/{id}"
		}
		route(pattern, func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
			var in app.SchoolInput
			if err := body(r, &in); err != nil {
				return nil, err
			}
			id, err := s.App.SaveSchoolResource(r.Context(), u, r.PathValue("kind"), r.PathValue("id"), in)
			return map[string]string{"id": id}, err
		})
	}
	route("POST /api/admin/years/{id}/{action}", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return ok(s.App.YearAction(r.Context(), u, r.PathValue("id"), r.PathValue("action")))
	})
	route("POST /api/admin/assignments/add", s.assignment(false))
	route("PUT /api/admin/classes/{id}/homeroom", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in struct {
			TeacherID string `json:"teacherId"`
		}
		if err := body(r, &in); err != nil {
			return nil, err
		}
		return ok(s.App.AssignHomeroom(r.Context(), u, r.PathValue("id"), in.TeacherID))
	})
	route("POST /api/admin/assignments/remove", s.assignment(true))
	route("PUT /api/admin/users/{id}/status", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in struct {
			Active *bool `json:"active"`
		}
		if err := body(r, &in); err != nil {
			return nil, err
		}
		if in.Active == nil {
			return nil, app.Fail(400, "VALIDATION", "Chọn trạng thái tài khoản.")
		}
		return ok(s.App.SetUserActive(r.Context(), u, r.PathValue("id"), *in.Active))
	})
	route("POST /api/users", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in app.NewUser
		if err := body(r, &in); err != nil {
			return nil, err
		}
		id, err := s.App.CreateUser(r.Context(), u, in)
		return map[string]string{"id": id}, err
	})
	route("GET /api/budget/calls", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		if !u.Can("ADMIN", "", "") {
			return nil, app.Forbidden
		}
		return app.Rows(r.Context(), s.App.DB, "SELECT c.id,c.task,c.provider,c.model,c.reserved,c.actual,c.state,c.created_at FROM ai_calls c JOIN users u ON u.id=c.user_id WHERE u.school_id=$1 AND c.state='UNCERTAIN' ORDER BY c.created_at DESC LIMIT 100", u.SchoolID)
	})
	route("POST /api/budget/calls/{id}/reconcile", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in struct {
			Actual    *int64 `json:"actualMicroUsd"`
			Reference string `json:"reference"`
			Confirmed bool   `json:"confirmed"`
		}
		if err := body(r, &in); err != nil {
			return nil, err
		}
		if in.Actual == nil || !in.Confirmed {
			return nil, app.Fail(400, "BILLING_CONFIRMATION_REQUIRED", "Xác nhận chi phí đã được đối chiếu với nhà cung cấp.")
		}
		return ok(s.App.ReconcileBudget(r.Context(), u, r.PathValue("id"), *in.Actual, in.Reference))
	})
	route("POST /api/budget/resume", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in struct {
			PricesVerified bool `json:"pricesVerified"`
		}
		if err := body(r, &in); err != nil {
			return nil, err
		}
		if !in.PricesVerified {
			return nil, app.Fail(400, "PRICE_CONFIRMATION_REQUIRED", "Kiểm tra model và bảng giá trước khi mở lại AI.")
		}
		return ok(s.App.ResumeBudget(r.Context(), u))
	})
	route("GET /api/curriculum", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return s.App.Curriculum(r.Context(), u)
	})
	route("POST /api/curriculum", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in app.LessonInput
		if err := body(r, &in); err != nil {
			return nil, err
		}
		id, err := s.App.CreateLesson(r.Context(), u, in)
		return map[string]string{"id": id}, err
	})
	route("GET /api/lessons/{id}", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return s.App.Lesson(r.Context(), u, r.PathValue("id"))
	})
	route("POST /api/lessons/{id}/complete", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return ok(s.App.CompleteLesson(r.Context(), u, r.PathValue("id")))
	})
	route("POST /api/assistant", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in app.AssistantInput
		if err := body(r, &in); err != nil {
			return nil, err
		}
		return s.App.AskAssistant(r.Context(), u, in)
	})
	route("POST /api/ai-feedback", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in app.FeedbackInput
		if err := body(r, &in); err != nil {
			return nil, err
		}
		return s.App.Feedback(r.Context(), u, in)
	})
	route("GET /api/knowledge", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return s.App.Books(r.Context(), u)
	})
	route("GET /api/knowledge-workspace", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return s.App.KnowledgeWorkspace(r.Context(), u)
	})
	route("PUT /api/curriculum-lessons/{id}/editors", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in struct {
			UserID   string `json:"userId"`
			Assigned bool   `json:"assigned"`
		}
		if err := body(r, &in); err != nil {
			return nil, err
		}
		return ok(s.App.AssignLessonEditor(r.Context(), u, r.PathValue("id"), in.UserID, in.Assigned))
	})
	route("GET /api/knowledge/{id}/pages", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return s.App.SourcePages(r.Context(), u, r.PathValue("id"))
	})
	route("GET /api/knowledge/{id}/pages/{page}/image", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		page, err := strconv.Atoi(r.PathValue("page"))
		if err != nil {
			return nil, app.Forbidden
		}
		raw, err := s.App.SourcePageImage(r.Context(), u, r.PathValue("id"), page)
		if err != nil {
			return nil, err
		}
		w.Header().Set("Content-Type", "image/png")
		w.Header().Set("Cache-Control", "private, max-age=300")
		_, err = w.Write(raw)
		return nil, err
	})
	route("PUT /api/lesson-sections/{id}/pages", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in struct {
			Pages    []app.SectionPageInput `json:"pages"`
			Revision int                    `json:"revision"`
		}
		if err := body(r, &in); err != nil {
			return nil, err
		}
		return ok(s.App.SetSectionPages(r.Context(), u, r.PathValue("id"), in.Pages, in.Revision))
	})
	route("PUT /api/knowledge-permissions", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in app.KnowledgeGrant
		if err := body(r, &in); err != nil {
			return nil, err
		}
		return ok(s.App.GrantKnowledge(r.Context(), u, in))
	})
	route("POST /api/curriculum-chapters", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in app.ChapterInput
		if err := body(r, &in); err != nil {
			return nil, err
		}
		id, err := s.App.SaveChapter(r.Context(), u, "", in)
		return map[string]string{"id": id}, err
	})
	route("PUT /api/curriculum-chapters/{id}", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in app.ChapterInput
		if err := body(r, &in); err != nil {
			return nil, err
		}
		id, err := s.App.SaveChapter(r.Context(), u, r.PathValue("id"), in)
		return map[string]string{"id": id}, err
	})
	route("POST /api/curriculum-lessons", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in app.WorkspaceLessonInput
		if err := body(r, &in); err != nil {
			return nil, err
		}
		id, err := s.App.SaveWorkspaceLesson(r.Context(), u, "", in)
		return map[string]string{"id": id}, err
	})
	route("PUT /api/curriculum-lessons/{id}", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in app.WorkspaceLessonInput
		if err := body(r, &in); err != nil {
			return nil, err
		}
		id, err := s.App.SaveWorkspaceLesson(r.Context(), u, r.PathValue("id"), in)
		return map[string]string{"id": id}, err
	})
	route("PUT /api/knowledge/{id}/pages", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in struct {
			Pages    []app.ReviewedPage `json:"pages"`
			Revision int                `json:"revision"`
		}
		if err := body(r, &in); err != nil {
			return nil, err
		}
		return ok(s.App.SaveReviewedPages(r.Context(), u, r.PathValue("id"), in.Pages, in.Revision))
	})
	route("POST /api/knowledge/{id}/extract-text", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return ok(s.App.ExtractKnowledgeText(r.Context(), u, r.PathValue("id")))
	})
	route("POST /api/knowledge/{id}/revision", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		id, err := s.App.ReviseKnowledge(r.Context(), u, r.PathValue("id"))
		return map[string]string{"id": id}, err
	})
	route("POST /api/knowledge", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		if err := s.App.CheckKnowledgeEdit(r.Context(), u); err != nil {
			return nil, err
		}
		r.Body = http.MaxBytesReader(w, r.Body, 33<<20)
		if err := r.ParseMultipartForm(1 << 20); err != nil {
			return nil, app.Fail(400, "UPLOAD_INVALID", "Tệp quá lớn hoặc không hợp lệ.")
		}
		defer r.MultipartForm.RemoveAll()
		f, header, err := r.FormFile("file")
		if err != nil {
			return nil, app.Fail(400, "UPLOAD_INVALID", "Chọn tệp PDF sách giáo khoa.")
		}
		defer f.Close()
		id, err := s.App.UploadBook(r.Context(), u, app.BookInput{Title: r.FormValue("title"), Publisher: r.FormValue("publisher"), Version: r.FormValue("version"), Series: r.FormValue("series"), LessonID: r.FormValue("lessonId"), SectionID: r.FormValue("sectionId"), DocumentID: r.FormValue("documentId"), Shared: r.FormValue("shared") == "true"}, header.Filename, f)
		return map[string]string{"id": id}, err
	})
	route("GET /api/knowledge/{id}", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return s.App.Book(r.Context(), u, r.PathValue("id"))
	})
	route("PUT /api/knowledge/{id}", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in app.BookInput
		if err := body(r, &in); err != nil {
			return nil, err
		}
		return ok(s.App.EditBookMetadata(r.Context(), u, r.PathValue("id"), in))
	})
	route("POST /api/knowledge/{id}/{action}", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in struct {
			Note string `json:"note"`
		}
		if err := body(r, &in); err != nil {
			return nil, err
		}
		return ok(s.App.ReviewKnowledge(r.Context(), u, r.PathValue("id"), r.PathValue("action"), in.Note))
	})
	route("PUT /api/chunks/{id}", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in struct {
			LessonID string `json:"lessonId"`
		}
		if err := body(r, &in); err != nil {
			return nil, err
		}
		return ok(s.App.MapChunk(r.Context(), u, r.PathValue("id"), in.LessonID))
	})
	route("POST /api/assessments", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in app.AssessmentInput
		if err := body(r, &in); err != nil {
			return nil, err
		}
		id, err := s.App.SaveAssessment(r.Context(), u, "", in)
		return map[string]string{"id": id}, err
	})
	route("GET /api/assessments/{id}", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return s.App.Assessment(r.Context(), u, r.PathValue("id"))
	})
	route("PUT /api/assessments/{id}", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in app.AssessmentInput
		if err := body(r, &in); err != nil {
			return nil, err
		}
		id, err := s.App.SaveAssessment(r.Context(), u, r.PathValue("id"), in)
		return map[string]string{"id": id}, err
	})
	route("POST /api/assessments/{id}/publish", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return ok(s.App.PublishAssessment(r.Context(), u, r.PathValue("id")))
	})
	route("POST /api/assessments/{id}/sessions", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		id, err := s.App.OpenSession(r.Context(), u, r.PathValue("id"))
		return map[string]string{"id": id}, err
	})
	route("POST /api/generate-questions", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in struct {
			LessonID string `json:"lessonId"`
			Count    int    `json:"count"`
		}
		if err := body(r, &in); err != nil {
			return nil, err
		}
		return s.App.GenerateQuestions(r.Context(), u, in.LessonID, in.Count)
	})
	route("POST /api/sessions/join", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in struct {
			Code string `json:"code"`
		}
		if err := body(r, &in); err != nil {
			return nil, err
		}
		id, err := s.App.Join(r.Context(), u, in.Code)
		return map[string]string{"id": id}, err
	})
	route("GET /api/sessions/{id}", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return s.App.Session(r.Context(), u, r.PathValue("id"))
	})
	route("GET /api/sessions/{id}/analytics", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return s.App.Analytics(r.Context(), u, r.PathValue("id"))
	})
	route("GET /api/sessions/{id}/stream", s.stream)
	route("POST /api/sessions/{id}/submit", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return ok(s.App.Submit(r.Context(), u, r.PathValue("id")))
	})
	route("POST /api/sessions/{id}/events", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in app.EventInput
		if err := body(r, &in); err != nil {
			return nil, err
		}
		return ok(s.App.Event(r.Context(), u, r.PathValue("id"), in))
	})
	route("POST /api/sessions/{id}/{action}", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return ok(s.App.SessionAction(r.Context(), u, r.PathValue("id"), r.PathValue("action")))
	})
	route("PUT /api/sessions/{id}/answers/{question}", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in app.AnswerInput
		if err := body(r, &in); err != nil {
			return nil, err
		}
		return ok(s.App.SaveAnswer(r.Context(), u, r.PathValue("id"), r.PathValue("question"), in))
	})
	route("GET /api/students/{id}/profile", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return s.App.Profile(r.Context(), u, r.PathValue("id"))
	})
	route("POST /api/paths", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in app.PathInput
		if err := body(r, &in); err != nil {
			return nil, err
		}
		id, err := s.App.CreatePath(r.Context(), u, in)
		return map[string]string{"id": id}, err
	})
	route("POST /api/students/{id}/path-proposal", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return s.App.ProposePath(r.Context(), u, r.PathValue("id"))
	})
	route("POST /api/students/{id}/parent-summary", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return s.App.ParentSummary(r.Context(), u, r.PathValue("id"))
	})
	route("PUT /api/paths/{id}/reassessment", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in struct {
			SessionID string `json:"sessionId"`
		}
		if err := body(r, &in); err != nil {
			return nil, err
		}
		return ok(s.App.LinkReassessment(r.Context(), u, r.PathValue("id"), in.SessionID))
	})
	route("POST /api/paths/{id}/{action}", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return ok(s.App.PathAction(r.Context(), u, r.PathValue("id"), r.PathValue("action")))
	})
	route("PUT /api/paths/{id}", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in app.PathInput
		if err := body(r, &in); err != nil {
			return nil, err
		}
		return ok(s.App.EditPath(r.Context(), u, r.PathValue("id"), in))
	})
	route("GET /api/knowledge/{id}/original", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		if _, err := s.App.Book(r.Context(), u, r.PathValue("id")); err != nil {
			return nil, err
		}
		w.Header().Set("Content-Type", "application/pdf")
		w.Header().Set("Content-Disposition", "inline; filename=\"textbook.pdf\"")
		http.ServeFile(w, r, filepath.Join(s.App.Config.DataDir, r.PathValue("id")+".pdf"))
		return nil, nil
	})
	route("POST /api/path-items/{id}/complete", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return ok(s.App.CompleteItem(r.Context(), u, r.PathValue("id")))
	})
	route("POST /api/comments", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in app.CommentInput
		if err := body(r, &in); err != nil {
			return nil, err
		}
		return ok(s.App.Comment(r.Context(), u, in))
	})
	mux.HandleFunc("/api/", func(w http.ResponseWriter, r *http.Request) { http.Error(w, "Not found", 404) })
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != "GET" && r.Method != "HEAD" {
			w.WriteHeader(405)
			return
		}
		w.Header().Set("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; font-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		clean := filepath.Clean(r.URL.Path)
		path := filepath.Join(s.App.Config.WebDir, clean)
		if _, err := os.Stat(path); err != nil {
			path = filepath.Join(s.App.Config.WebDir, "index.html")
		}
		http.ServeFile(w, r, path)
	})
	return mux
}
func (s Server) assignment(remove bool) Handler {
	return func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in app.AssignmentInput
		if err := body(r, &in); err != nil {
			return nil, err
		}
		if err := s.App.Assign(r.Context(), u, in, remove); err != nil {
			return nil, err
		}
		if in.UserID == u.ID {
			return ok(s.refreshCookie(w, r, u.ID))
		}
		return ok(nil)
	}
}
func (s Server) refreshCookie(w http.ResponseWriter, r *http.Request, id string) error {
	current, err := s.App.User(r.Context(), id)
	if err != nil {
		return err
	}
	http.SetCookie(w, &http.Cookie{Name: "edupath_token", Value: app.Token(s.App.Config.JWTSecret, current, time.Now()), Path: "/", HttpOnly: true, Secure: s.App.Config.Production, SameSite: http.SameSiteStrictMode, MaxAge: 8 * 3600})
	return nil
}
func (s Server) overview(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
	ctx := r.Context()
	out := map[string]any{"user": u}
	selected := map[string]any{"code": "", "name": "Chưa cấu hình môn học"}
	var err error
	if u.ActiveSubject != "" {
		selected, err = app.One(ctx, s.App.DB, "SELECT code,name FROM subjects WHERE school_id=$1 AND code=$2", u.SchoolID, u.ActiveSubject)
		if err != nil {
			return nil, err
		}
	}
	out["subject"] = selected
	selected["grade"] = u.GradeLevel()
	school, err := app.One(ctx, s.App.DB, "SELECT id,name FROM schools WHERE id=$1", u.SchoolID)
	if err != nil {
		return nil, err
	}
	out["school"] = school
	subjects, err := app.Rows(ctx, s.App.DB, `SELECT s.*,(SELECT count(*) FROM knowledge_versions v WHERE v.school_id=s.school_id AND v.subject=s.code AND v.active AND v.status='PUBLISHED') published_count FROM subjects s WHERE s.school_id=$1 ORDER BY s.name`, u.SchoolID)
	if err != nil {
		return nil, err
	}
	out["subjects"] = subjects
	classes, err := app.Rows(ctx, s.App.DB, "SELECT c.id,c.name,c.grade,c.homeroom_teacher_id,y.name year_name FROM classes c LEFT JOIN academic_years y ON y.id=c.academic_year_id WHERE c.school_id=$1 AND c.grade=$4 AND (EXISTS(SELECT 1 FROM effective_assignments a WHERE a.user_id=$2 AND a.class_id=c.id AND (a.subject=$3 OR(a.role='STUDENT' AND a.subject=''))) OR EXISTS(SELECT 1 FROM effective_assignments a WHERE a.user_id=$2 AND a.role='ADMIN')) ORDER BY c.name", u.SchoolID, u.ID, u.SubjectCode(), u.GradeLevel())
	if err != nil {
		return nil, err
	}
	out["classes"] = classes
	if u.CanCourse("STUDENT", "") || u.CanCourse("TEACHER", "") || u.Can("SUBJECT_HEAD", u.SubjectCode(), "") || u.Can("ADMIN", "", "") {
		lessons, err := s.App.Curriculum(ctx, u)
		if err != nil {
			return nil, err
		}
		out["lessons"] = lessons
		units, err := app.Rows(ctx, s.App.DB, "SELECT k.*,l.title lesson_title FROM knowledge_units k JOIN lessons l ON l.id=k.lesson_id WHERE l.school_id=$1 AND l.subject=$2 AND l.grade=$3 ORDER BY l.position", u.SchoolID, u.SubjectCode(), u.GradeLevel())
		if err != nil {
			return nil, err
		}
		out["units"] = units
	}
	if u.CanCourse("STUDENT", "") {
		profile, err := s.App.Profile(ctx, u, u.ID)
		if err != nil {
			return nil, err
		}
		out["profile"] = profile
		active, err := s.App.CurrentSession(ctx, u)
		if err != nil {
			return nil, err
		}
		if active != nil {
			out["mySession"] = active
		}
	}
	if u.Can("PARENT", "", "") {
		children, err := app.Rows(ctx, s.App.DB, "SELECT s.id,s.name,s.username,f.student_code,h.name cohort_name FROM parent_links p JOIN users s ON s.id=p.student_id LEFT JOIN student_profiles f ON f.user_id=s.id LEFT JOIN cohorts h ON h.id=f.cohort_id WHERE p.parent_id=$1 AND s.school_id=$2 ORDER BY s.name,s.id", u.ID, u.SchoolID)
		if err != nil {
			return nil, err
		}
		out["children"] = children
	}
	if u.CanCourse("TEACHER", "") {
		students, err := app.Rows(ctx, s.App.DB, "SELECT s.id,s.name,string_agg(DISTINCT c.name, ', ' ORDER BY c.name) class_name,array_agg(DISTINCT c.id) class_ids FROM users s JOIN effective_assignments e ON e.user_id=s.id AND e.role='STUDENT' JOIN classes c ON c.id=e.class_id JOIN effective_assignments t ON t.class_id=e.class_id AND t.subject=e.subject AND t.role='TEACHER' WHERE t.user_id=$1 AND s.school_id=$2 AND t.subject=$3 AND c.grade=$4 GROUP BY s.id,s.name ORDER BY s.name,s.id", u.ID, u.SchoolID, u.SubjectCode(), u.GradeLevel())
		if err != nil {
			return nil, err
		}
		out["students"] = students
		assessments, err := app.Rows(ctx, s.App.DB, "SELECT a.* FROM assessments a JOIN classes c ON c.id=a.class_id WHERE a.teacher_id=$1 AND a.school_id=$2 AND a.subject=$3 AND c.grade=$4 ORDER BY a.created_at DESC", u.ID, u.SchoolID, u.SubjectCode(), u.GradeLevel())
		if err != nil {
			return nil, err
		}
		out["assessments"] = assessments
		sessions, err := app.Rows(ctx, s.App.DB, "SELECT s.id,s.join_code,s.state,a.title FROM test_sessions s JOIN assessments a ON a.id=s.assessment_id JOIN classes c ON c.id=a.class_id WHERE a.teacher_id=$1 AND a.school_id=$2 AND a.subject=$3 AND c.grade=$4 ORDER BY s.created_at DESC LIMIT 30", u.ID, u.SchoolID, u.SubjectCode(), u.GradeLevel())
		if err != nil {
			return nil, err
		}
		out["sessions"] = sessions
	}
	if u.Can("ADMIN", "", "") {
		management, err := s.App.SchoolAdmin(ctx, u)
		if err != nil {
			return nil, err
		}
		out["management"] = management
		users, err := app.Rows(ctx, s.App.DB, "SELECT u.id,u.name,u.username,u.active,u.must_change_password,p.student_code,h.name cohort_name,COALESCE(jsonb_agg(DISTINCT a.role) FILTER(WHERE a.role IS NOT NULL),'[]') roles FROM users u LEFT JOIN effective_assignments a ON a.user_id=u.id LEFT JOIN student_profiles p ON p.user_id=u.id LEFT JOIN cohorts h ON h.id=p.cohort_id WHERE u.school_id=$1 GROUP BY u.id,p.student_code,h.name ORDER BY u.created_at", u.SchoolID)
		if err != nil {
			return nil, err
		}
		out["users"] = users
		budget, err := app.One(ctx, s.App.DB, "SELECT * FROM ai_budget WHERE id=1")
		if err != nil {
			return nil, err
		}
		out["budget"] = budget
	}
	return out, nil
}
func (s Server) stream(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
	if _, err := s.App.Session(r.Context(), u, r.PathValue("id")); err != nil {
		return nil, err
	}
	flusher, ok := w.(http.Flusher)
	if !ok {
		return nil, errors.New("stream unsupported")
	}
	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("X-Accel-Buffering", "no")
	ticker := time.NewTicker(2 * time.Second)
	defer ticker.Stop()
	deadline := time.NewTimer(10 * time.Minute)
	defer deadline.Stop()
	for {
		m, err := s.App.Session(r.Context(), u, r.PathValue("id"))
		if err != nil {
			fmt.Fprint(w, "event: expired\ndata: {}\n\n")
			flusher.Flush()
			return nil, nil
		}
		fmt.Fprintf(w, "data: %s\n\n", app.JSON(m))
		flusher.Flush()
		select {
		case <-r.Context().Done():
			return nil, nil
		case <-deadline.C:
			return nil, nil
		case <-ticker.C:
			cookie, _ := r.Cookie("edupath_token")
			c, err := app.Verify(s.App.Config.JWTSecret, cookie.Value, time.Now())
			if err != nil {
				return nil, nil
			}
			current, err := s.App.User(r.Context(), u.ID)
			if err != nil || current.TokenVersion != c.Version {
				return nil, nil
			}
			current.ActiveSubject = u.ActiveSubject
			current.ActiveGrade = u.ActiveGrade
			u = current
		}
	}
}

var _ = strings.TrimSpace
