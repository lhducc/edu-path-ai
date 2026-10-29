package app

import (
	"context"
	"edupath/internal/domain"
	"github.com/jackc/pgx/v5"
	"math"
	"strings"
	"unicode/utf8"
)

type EssayGradeInput struct {
	Score        *float64 `json:"score"`
	Comment      string   `json:"comment"`
	Revision     int      `json:"revision"`
	SuggestionID string   `json:"suggestionId,omitempty"`
}

func (a *App) EssayGrading(ctx context.Context, u domain.User, sid string) (map[string]any, error) {
	m, teacher, err := a.sessionScope(ctx, a.DB, u, sid, false)
	if err != nil {
		return nil, err
	}
	if !teacher {
		return nil, Forbidden
	}
	if state := stringValue(m, "state"); state != "GRADING" && state != "COMPLETED" {
		return nil, InvalidState
	}
	qs, err := questions(ctx, a.DB, stringValue(m, "assessment_id"))
	if err != nil {
		return nil, err
	}
	essays := []domain.Question{}
	for _, q := range qs {
		if q.EffectiveKind() == domain.EssayQuestion {
			essays = append(essays, q)
		}
	}
	people, err := Rows(ctx, a.DB, `SELECT p.student_id,u.name,u.username,p.score,p.max_score,p.auto_score,p.auto_max_score,p.pending_count FROM participants p JOIN users u ON u.id=p.student_id WHERE p.session_id=$1 AND p.submitted_at IS NOT NULL ORDER BY u.name,u.id`, sid)
	if err != nil {
		return nil, err
	}
	answers, err := Rows(ctx, a.DB, `SELECT a.student_id,a.question_id,a.response FROM answers a JOIN questions q ON q.id=a.question_id AND q.kind='ESSAY' JOIN participants p ON p.session_id=a.session_id AND p.student_id=a.student_id AND p.submitted_at IS NOT NULL WHERE a.session_id=$1`, sid)
	if err != nil {
		return nil, err
	}
	grades, err := Rows(ctx, a.DB, "SELECT student_id,question_id,score,comment,revision,teacher_id,ai_artifact_id,graded_at FROM essay_grades WHERE session_id=$1", sid)
	if err != nil {
		return nil, err
	}
	return map[string]any{"sessionId": sid, "title": m["title"], "state": m["state"], "published": m["released_at"] != nil, "questions": essays, "students": people, "answers": answers, "grades": grades}, nil
}

func (a *App) SaveEssayGrade(ctx context.Context, u domain.User, sid, student, qid string, in EssayGradeInput) (map[string]any, error) {
	if in.Score == nil || math.IsNaN(*in.Score) || math.IsInf(*in.Score, 0) || *in.Score < 0 || math.Abs(*in.Score*10000-math.Round(*in.Score*10000)) > 0.000001 || in.Revision < 0 || !utf8.ValidString(in.Comment) || strings.ContainsRune(in.Comment, 0) || utf8.RuneCountInString(in.Comment) > 4000 {
		return nil, Fail(400, "VALIDATION", "Nhập điểm hợp lệ, tối đa4chữ số thập phân và nhận xét tối đa4000ký tự.")
	}
	var result map[string]any
	err := a.Change(ctx, u, "ESSAY_GRADE_SAVED", sid, func(tx pgx.Tx) error {
		m, teacher, err := a.sessionScope(ctx, tx, u, sid, true)
		if err != nil {
			return err
		}
		if !teacher {
			return Forbidden
		}
		if m["released_at"] != nil {
			return Fail(409, "RESULT_PUBLISHED", "Điểm đã công bố; chưa hỗ trợ sửa kết quả đã công bố.")
		}
		if state := stringValue(m, "state"); state != "GRADING" && state != "COMPLETED" {
			return InvalidState
		}
		participant, err := One(ctx, tx, "SELECT submitted_at FROM participants WHERE session_id=$1 AND student_id=$2 FOR UPDATE", sid, student)
		if err != nil || participant["submitted_at"] == nil {
			return Forbidden
		}
		qs, err := questions(ctx, tx, stringValue(m, "assessment_id"))
		if err != nil {
			return err
		}
		var question *domain.Question
		for i := range qs {
			if qs[i].ID == qid && qs[i].EffectiveKind() == domain.EssayQuestion {
				question = &qs[i]
				break
			}
		}
		if question == nil {
			return Forbidden
		}
		if *in.Score > question.Weight {
			return Fail(400, "VALIDATION", "Điểm vượt mức tối đa của câu.")
		}
		prior, err := Rows(ctx, tx, "SELECT score,comment,revision,teacher_id,ai_artifact_id FROM essay_grades WHERE session_id=$1 AND student_id=$2 AND question_id=$3", sid, student, qid)
		if err != nil {
			return err
		}
		revision := 0
		if len(prior) > 0 {
			revision = intValue(prior[0], "revision")
		}
		if revision != in.Revision {
			return Fail(409, "STALE_REVISION", "Câu này đã được chấm hoặc sửa. Tải lại trước khi lưu.")
		}
		var artifact any
		if in.SuggestionID != "" {
			response, e := essaySavedResponse(ctx, tx, sid, student, qid)
			if e != nil {
				return e
			}
			input := essaySuggestionInput(*question, response, revision)
			row, e := One(ctx, tx, `SELECT f.output FROM ai_artifacts f JOIN ai_calls c ON c.id=f.id WHERE f.id=$1 AND c.user_id=$2 AND c.task='ESSAY_GRADE_DRAFT' AND c.subject=$3 AND c.grade=$4 AND c.state='SETTLED' AND c.input_hash=$5 AND f.entity_ids @> $6::jsonb`, in.SuggestionID, u.ID, u.SubjectCode(), u.GradeLevel(), contextHash(input), string(JSON([]string{sid, student, qid})))
			if e != nil {
				return Fail(409, "SUGGESTION_MISMATCH", "Gợi ý không thuộc bài, câu hoặc phiên bản điểm này. Tải lại bài trước khi lưu.")
			}
			if _, e = decodeEssaySuggestion(stringValue(row, "output"), question.Weight); e != nil {
				return e
			}
			artifact = in.SuggestionID
		}
		if err = a.Audit(ctx, tx, u, "ESSAY_GRADE_BEFORE_CHANGE", sid, map[string]any{"studentId": student, "questionId": qid, "before": prior}); err != nil {
			return err
		}
		if _, err = tx.Exec(ctx, `INSERT INTO essay_grades(session_id,student_id,question_id,score,comment,teacher_id,ai_artifact_id) VALUES($1,$2,$3,$4,$5,$6,$7) ON CONFLICT(session_id,student_id,question_id) DO UPDATE SET score=EXCLUDED.score,comment=EXCLUDED.comment,teacher_id=EXCLUDED.teacher_id,revision=essay_grades.revision+1,ai_artifact_id=EXCLUDED.ai_artifact_id,graded_at=now()`, sid, student, qid, *in.Score, strings.TrimSpace(in.Comment), u.ID, artifact); err != nil {
			return err
		}
		if _, err = tx.Exec(ctx, `INSERT INTO mastery_evidence(student_id,question_id,session_id,unit_id,earned,possible) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(student_id,question_id,session_id) DO UPDATE SET earned=EXCLUDED.earned,possible=EXCLUDED.possible`, student, qid, sid, question.UnitID, *in.Score, question.Weight); err != nil {
			return err
		}
		result, err = refreshEssayResult(ctx, tx, sid, student)
		if err != nil {
			return err
		}
		if _, err = tx.Exec(ctx, `UPDATE test_sessions SET state='COMPLETED' WHERE id=$1 AND state='GRADING' AND NOT EXISTS(SELECT 1 FROM participants WHERE session_id=$1 AND pending_count>0)`, sid); err != nil {
			return err
		}
		result["revision"] = revision + 1
		return a.Audit(ctx, tx, u, "ESSAY_GRADE_DETAIL", sid, map[string]any{"studentId": student, "questionId": qid, "score": *in.Score, "revision": revision + 1, "aiArtifactId": artifact})
	})
	return result, err
}

func refreshEssayResult(ctx context.Context, tx pgx.Tx, sid, student string) (map[string]any, error) {
	_, err := tx.Exec(ctx, `WITH summary AS (SELECT count(*) FILTER(WHERE g.question_id IS NULL)::int pending,COALESCE(sum(g.score),0) manual FROM test_sessions s JOIN questions q ON q.assessment_id=s.assessment_id AND q.kind='ESSAY' LEFT JOIN essay_grades g ON g.session_id=s.id AND g.student_id=$2 AND g.question_id=q.id WHERE s.id=$1) UPDATE participants p SET pending_count=v.pending,score=CASE WHEN v.pending=0 THEN p.auto_score+v.manual ELSE NULL END FROM summary v WHERE p.session_id=$1 AND p.student_id=$2`, sid, student)
	if err != nil {
		return nil, err
	}
	result, err := One(ctx, tx, "SELECT score,max_score,auto_score,auto_max_score,pending_count FROM participants WHERE session_id=$1 AND student_id=$2", sid, student)
	if err != nil {
		return nil, err
	}
	if intValue(result, "pending_count") == 0 {
		_, err = tx.Exec(ctx, "UPDATE learning_paths SET status='COMPLETED' WHERE student_id=$1 AND status='REASSESSMENT' AND reassessment_session_id=$2", student, sid)
	}
	return result, err
}
