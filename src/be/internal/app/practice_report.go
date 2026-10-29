package app

import (
	"context"
	"edupath/internal/domain"
)

// Report uses the current authorized class roster; unfinished work is never a zero.
func (a *App) PracticeReport(ctx context.Context, u domain.User, id string, modes ...string) (map[string]any, error) {
	mode := "STUDY"
	if len(modes) > 0 && modes[0] != "" {
		mode = modes[0]
	}
	if mode != "STUDY" && mode != "SELF_TEST" {
		return nil, Fail(400, "VALIDATION", "Chế độ báo cáo không hợp lệ.")
	}
	if !u.CanCourse("TEACHER", "") {
		return nil, Forbidden
	}
	d, err := One(ctx, a.DB, `SELECT id,title,class_id,questions FROM quiz_deliveries WHERE id=$1 AND school_id=$2 AND teacher_id=$3 AND subject=$4 AND grade=$5`, id, u.SchoolID, u.ID, u.SubjectCode(), u.GradeLevel())
	if err != nil || !u.CanCourse("TEACHER", stringValue(d, "class_id")) {
		return nil, Forbidden
	}
	rows, err := Rows(ctx, a.DB, `SELECT s.id "studentId",s.name "studentName",q.id "attemptId",q.score,q.total,q.partial_count "partialCount",q.answers,q.selections,q.responses,q.submitted_at "submittedAt"
		FROM users s JOIN effective_assignments e ON e.user_id=s.id AND e.role='STUDENT' AND e.class_id=$2 AND e.subject=$3
		LEFT JOIN LATERAL(SELECT a.id,a.score,a.total,a.partial_count,a.answers,a.selections,a.responses,a.submitted_at FROM quiz_attempts a WHERE a.delivery_id=$1 AND a.student_id=s.id AND a.mode=$5 ORDER BY a.submitted_at DESC,a.id DESC LIMIT 1)q ON true
		WHERE s.school_id=$4 GROUP BY s.id,s.name,q.id,q.score,q.total,q.partial_count,q.answers,q.selections,q.responses,q.submitted_at ORDER BY s.name,s.id`, id, d["class_id"], u.SubjectCode(), u.SchoolID, mode)
	if err != nil {
		return nil, err
	}
	completed := 0
	for _, row := range rows {
		if row["attemptId"] != nil {
			row["questions"] = d["questions"]
			if err := addPracticeCounts(row); err != nil {
				return nil, err
			}
			delete(row, "questions")
			completed++
		}
		delete(row, "answers")
		delete(row, "selections")
		delete(row, "responses")
	}
	return map[string]any{"deliveryId": id, "title": d["title"], "mode": mode, "students": rows, "assigned": len(rows), "completed": completed, "notStarted": len(rows) - completed}, nil
}
