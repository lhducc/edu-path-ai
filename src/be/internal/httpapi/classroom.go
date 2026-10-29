package httpapi

import (
	"edupath/internal/app"
	"edupath/internal/domain"
	"encoding/json"
	"net/http"
)

func (s Server) classroomRoutes(route func(string, Handler)) {
	route("POST /api/sessions/{id}/essay-suggestions/{student}/{question}", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return s.App.DraftEssayGrade(r.Context(), u, r.PathValue("id"), r.PathValue("student"), r.PathValue("question"))
	})
	route("GET /api/sessions/{id}/grading", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return s.App.EssayGrading(r.Context(), u, r.PathValue("id"))
	})
	route("PUT /api/sessions/{id}/essay-grades/{student}/{question}", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in app.EssayGradeInput
		if err := body(r, &in); err != nil {
			return nil, err
		}
		return s.App.SaveEssayGrade(r.Context(), u, r.PathValue("id"), r.PathValue("student"), r.PathValue("question"), in)
	})
	route("POST /api/question-explanations/draft", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in struct {
			Question domain.Question `json:"question"`
		}
		if err := body(r, &in); err != nil {
			return nil, err
		}
		return s.App.DraftQuestionExplanation(r.Context(), u, in.Question)
	})
	route("POST /api/practice-runs/{id}/explanation", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in struct {
			QuestionID string `json:"questionId"`
		}
		if err := body(r, &in); err != nil {
			return nil, err
		}
		return s.App.PracticeExplanation(r.Context(), u, r.PathValue("id"), in.QuestionID)
	})
	route("POST /api/practice-runs/{id}/check", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in app.PracticeCheckInput
		if err := body(r, &in); err != nil {
			return nil, err
		}
		return s.App.CheckPracticeAnswer(r.Context(), u, r.PathValue("id"), in)
	})
	route("GET /api/practice-runs/current", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return s.App.CurrentPracticeRun(r.Context(), u)
	})
	route("POST /api/practice-runs", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in app.PracticeRunInput
		if err := body(r, &in); err != nil {
			return nil, err
		}
		return s.App.StartPracticeRun(r.Context(), u, in)
	})
	route("POST /api/practice-runs/{id}/abandon", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return ok(s.App.AbandonPracticeRun(r.Context(), u, r.PathValue("id")))
	})
	route("GET /api/sessions/current", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return s.App.CurrentSession(r.Context(), u)
	})
	route("POST /api/sessions/{id}/admissions/{student}/{decision}", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return ok(s.App.DecideAdmission(r.Context(), u, r.PathValue("id"), r.PathValue("student"), r.PathValue("decision")))
	})
	route("DELETE /api/sessions/{id}/answers/{question}", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in struct {
			Revision int64 `json:"revision"`
		}
		if err := body(r, &in); err != nil {
			return nil, err
		}
		return ok(s.App.ClearAnswer(r.Context(), u, r.PathValue("id"), r.PathValue("question"), in.Revision))
	})
	route("GET /api/decks", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return s.App.QuizDecks(r.Context(), u)
	})
	route("POST /api/decks", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		// Extra authoring-only presentation fields are not trusted or persisted.
		var raw map[string]any
		if err := body(r, &raw); err != nil {
			return nil, err
		}
		var in app.QuizDeck
		if err := decodeClassroom(raw, &in); err != nil {
			return nil, err
		}
		return s.App.SaveQuizDeck(r.Context(), u, in)
	})
	route("GET /api/deliveries", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return s.App.QuizDeliveries(r.Context(), u)
	})
	route("POST /api/deliveries", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in app.QuizDeliveryInput
		if err := body(r, &in); err != nil {
			return nil, err
		}
		return ok(s.App.DeliverQuiz(r.Context(), u, in))
	})
	route("POST /api/deliveries/{id}/close", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return ok(s.App.CloseQuizDelivery(r.Context(), u, r.PathValue("id")))
	})
	route("GET /api/deliveries/{id}/report", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return s.App.PracticeReport(r.Context(), u, r.PathValue("id"), r.URL.Query().Get("mode"))
	})
	route("GET /api/quiz-attempts", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return s.App.QuizAttempts(r.Context(), u)
	})
	route("POST /api/quiz-attempts", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in app.QuizAttemptInput
		if err := body(r, &in); err != nil {
			return nil, err
		}
		return s.App.SubmitQuiz(r.Context(), u, in)
	})
	route("GET /api/test-plans", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		return s.App.ClassroomTests(r.Context(), u)
	})
	route("POST /api/test-plans", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in app.ClassroomTestInput
		if err := body(r, &in); err != nil {
			return nil, err
		}
		return s.App.CreateClassroomTest(r.Context(), u, in)
	})
	route("POST /api/test-plans/{id}/rooms/{room}", func(w http.ResponseWriter, r *http.Request, u domain.User) (any, error) {
		var in struct {
			Action     string   `json:"action"`
			StudentID  string   `json:"studentId"`
			Value      string   `json:"value"`
			StudentIDs []string `json:"studentIds"`
		}
		if err := body(r, &in); err != nil {
			return nil, err
		}
		students := []string{in.StudentID}
		if in.Action == "SET_COLLECTION_RULE" {
			students = []string{in.Value}
		}
		if in.Action == "COLLECT" {
			students = in.StudentIDs
		}
		return s.App.ClassroomAction(r.Context(), u, r.PathValue("id"), r.PathValue("room"), in.Action, students...)
	})
}

func decodeClassroom(raw map[string]any, v any) error {
	if err := json.Unmarshal(app.JSON(raw), v); err != nil {
		return app.Fail(400, "VALIDATION", "Dữ liệu bộ câu hỏi không hợp lệ.")
	}
	return nil
}
