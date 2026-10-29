package httpapi

import (
	"edupath/internal/app"
	"edupath/internal/domain"
	"net/http"
)

func (s Server) lmsRoutes(route func(string, Handler)) {
	route("POST /api/word-questions/enrich", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in app.WordQuestionsInput
		if err := body(r, &in); err != nil {
			return nil, err
		}
		return s.App.EnrichWordQuestions(r.Context(), u, in)
	})
	route("POST /api/bank/import-word", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in app.WordBankInput
		if err := body(r, &in); err != nil {
			return nil, err
		}
		return s.App.ImportWordBank(r.Context(), u, in)
	})
	route("PUT /api/admin/classes/{id}/subjects", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in struct {
			Subjects []string `json:"subjects"`
		}
		if err := body(r, &in); err != nil {
			return nil, err
		}
		if err := s.App.SetClassSubjects(r.Context(), u, r.PathValue("id"), in.Subjects); err != nil {
			return nil, err
		}
		return ok(s.refreshCookie(w, r, u.ID))
	})
	route("GET /api/practice-history", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return s.App.PracticeHistory(r.Context(), u)
	})
	route("POST /api/grade-imports", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in app.GradeImport
		if err := body(r, &in); err != nil {
			return nil, err
		}
		return s.App.ImportGrades(r.Context(), u, in)
	})
	route("POST /api/admin/parents", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in struct {
			Name      string `json:"name"`
			StudentID string `json:"studentId"`
			Verified  bool   `json:"verified"`
		}
		if err := body(r, &in); err != nil {
			return nil, err
		}
		if !in.Verified {
			return nil, app.Fail(400, "VERIFICATION_REQUIRED", "Xác nhận đã đối chiếu quan hệ phụ huynh–học sinh.")
		}
		return s.App.ProvisionParent(r.Context(), u, in.Name, in.StudentID)
	})
	route("GET /api/bank", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return s.App.Bank(r.Context(), u)
	})
	route("POST /api/bank", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in app.BankInput
		if err := body(r, &in); err != nil {
			return nil, err
		}
		id, err := s.App.SaveBank(r.Context(), u, "", in)
		return map[string]string{"id": id}, err
	})
	route("PUT /api/bank/{id}", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in app.BankInput
		if err := body(r, &in); err != nil {
			return nil, err
		}
		id, err := s.App.SaveBank(r.Context(), u, r.PathValue("id"), in)
		return map[string]string{"id": id}, err
	})
	route("POST /api/bank-versions/{id}/{action}", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return ok(s.App.BankAction(r.Context(), u, r.PathValue("id"), r.PathValue("action")))
	})
	route("POST /api/practice", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in struct {
			UnitID string `json:"unitId"`
		}
		if err := body(r, &in); err != nil {
			return nil, err
		}
		id, err := s.App.StartPractice(r.Context(), u, in.UnitID)
		return map[string]string{"id": id}, err
	})
	route("GET /api/practice/{id}", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return s.App.Practice(r.Context(), u, r.PathValue("id"))
	})
	route("POST /api/practice/{id}/submit", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in struct {
			Answers    map[string]int                     `json:"answers"`
			Selections map[string][]int                   `json:"selections"`
			Responses  map[string]domain.QuestionResponse `json:"responses"`
		}
		if err := body(r, &in); err != nil {
			return nil, err
		}
		return ok(s.App.SubmitPracticeResponses(r.Context(), u, r.PathValue("id"), in.Answers, in.Selections, in.Responses))
	})
	route("GET /api/gradebook", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return s.App.Gradebook(r.Context(), u, r.URL.Query().Get("studentId"))
	})
	route("GET /api/report-card", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return s.App.ReportCard(r.Context(), u, r.URL.Query().Get("studentId"))
	})
	route("POST /api/gradebook", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in app.GradeInput
		if err := body(r, &in); err != nil {
			return nil, err
		}
		id, err := s.App.SaveGrade(r.Context(), u, "", in)
		return map[string]string{"id": id}, err
	})
	route("PUT /api/gradebook/{id}", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in app.GradeInput
		if err := body(r, &in); err != nil {
			return nil, err
		}
		id, err := s.App.SaveGrade(r.Context(), u, r.PathValue("id"), in)
		return map[string]string{"id": id}, err
	})
	route("POST /api/gradebook/{id}/publish", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in struct {
			Revision int `json:"revision"`
		}
		if err := body(r, &in); err != nil {
			return nil, err
		}
		return ok(s.App.PublishGrade(r.Context(), u, r.PathValue("id"), in.Revision))
	})
	route("POST /api/sessions/{id}/record-grades", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in struct {
			Semester int    `json:"semester"`
			Category string `json:"category"`
		}
		if err := body(r, &in); err != nil {
			return nil, err
		}
		return ok(s.App.RecordSessionGrades(r.Context(), u, r.PathValue("id"), in.Semester, in.Category))
	})
	route("POST /api/password", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in struct {
			Current string `json:"current"`
			Next    string `json:"next"`
		}
		if err := body(r, &in); err != nil {
			return nil, err
		}
		if err := s.App.ChangePassword(r.Context(), u, in.Current, in.Next); err != nil {
			return nil, err
		}
		return ok(s.refreshCookie(w, r, u.ID))
	})
	route("POST /api/admin/users/{id}/reset-password", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return s.App.ResetPassword(r.Context(), u, r.PathValue("id"))
	})
	route("GET /api/admin/intake", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return s.App.IntakeCatalog(r.Context(), u)
	})
	route("POST /api/admin/cohorts", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in app.CohortInput
		if err := body(r, &in); err != nil {
			return nil, err
		}
		id, err := s.App.CreateCohort(r.Context(), u, in)
		return map[string]string{"id": id}, err
	})
	route("POST /api/admin/intake", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in app.IntakeInput
		if err := body(r, &in); err != nil {
			return nil, err
		}
		return s.App.Intake(r.Context(), u, in)
	})
	route("GET /api/students/{id}/enrollments", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return s.App.EnrollmentHistory(r.Context(), u, r.PathValue("id"))
	})
	route("POST /api/admin/students/{id}/transfer", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in app.TransferInput
		if err := body(r, &in); err != nil {
			return nil, err
		}
		return ok(s.App.TransferStudent(r.Context(), u, r.PathValue("id"), in))
	})
}
