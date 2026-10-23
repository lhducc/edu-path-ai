package app

import (
	"context"
	"edupath/internal/domain"
	"github.com/jackc/pgx/v5"
	"time"
)

func (a *App) CurrentSession(ctx context.Context, u domain.User) (map[string]any, error) {
	rows, err := Rows(ctx, a.DB, `SELECT s.id,a.title,s.state,s.end_at,r.status admission_status FROM test_sessions s
 JOIN assessments a ON a.id=s.assessment_id
 LEFT JOIN participants p ON p.session_id=s.id AND p.student_id=$1
 LEFT JOIN session_admissions r ON r.session_id=s.id AND r.student_id=$1
 WHERE a.school_id=$2 AND a.subject=$3 AND a.grade=$4 AND p.submitted_at IS NULL
 AND (p.student_id IS NOT NULL OR r.status='PENDING')
 AND (s.state='WAITING_ROOM' OR (s.state='IN_PROGRESS' AND s.end_at>now()))
 AND EXISTS(SELECT 1 FROM effective_assignments e WHERE e.user_id=$1 AND e.role='STUDENT' AND e.class_id=a.class_id AND e.subject=a.subject)
 ORDER BY s.created_at DESC LIMIT 1`, u.ID, u.SchoolID, u.SubjectCode(), u.GradeLevel())
	if err != nil {
		return nil, err
	}
	if len(rows) == 0 {
		return nil, nil
	}
	return rows[0], nil
}

// Pending applicants get only their own decision, never the session's questions.
func (a *App) admissionStatus(ctx context.Context, u domain.User, id string, original error) (map[string]any, error) {
	m, err := One(ctx, a.DB, `SELECT s.id,s.state,s.end_at,a.title,a.class_id,r.status admission_status
 FROM session_admissions r JOIN test_sessions s ON s.id=r.session_id JOIN assessments a ON a.id=s.assessment_id
 WHERE r.session_id=$1 AND r.student_id=$2 AND a.school_id=$3 AND a.subject=$4 AND a.grade=$5`, id, u.ID, u.SchoolID, u.SubjectCode(), u.GradeLevel())
	if err != nil {
		return nil, original
	}
	if !u.CanCourse("STUDENT", stringValue(m, "class_id")) {
		return nil, Forbidden
	}
	delete(m, "class_id")
	if stringValue(m, "state") != "IN_PROGRESS" || !time.Now().Before(asTime(m["end_at"])) {
		m["admission_status"] = "EXPIRED"
	}
	m["server_now"] = time.Now().UTC()
	return m, nil
}

func (a *App) DecideAdmission(ctx context.Context, u domain.User, id, student, action string) error {
	if action != "approve" && action != "reject" {
		return InvalidState
	}
	return a.Change(ctx, u, "SESSION_LATE_ADMISSION_"+action, id+":"+student, func(tx pgx.Tx) error {
		m, teacher, err := a.sessionScope(ctx, tx, u, id, true)
		if err != nil {
			return err
		}
		if !teacher {
			return Forbidden
		}
		if stringValue(m, "state") != "IN_PROGRESS" || !time.Now().Before(asTime(m["end_at"])) {
			return Fail(409, "ADMISSION_CLOSED", "Đã hết thời gian duyệt vào phòng.")
		}
		request, err := One(ctx, tx, "SELECT status FROM session_admissions WHERE session_id=$1 AND student_id=$2 FOR UPDATE", id, student)
		if err != nil {
			return err
		}
		status := "APPROVED"
		if action == "reject" {
			status = "REJECTED"
		}
		if request["status"] == status {
			return nil
		}
		if request["status"] != "PENDING" {
			return Fail(409, "ADMISSION_DECIDED", "Yêu cầu này đã có quyết định.")
		}
		if action == "approve" {
			var active bool
			if err = tx.QueryRow(ctx, "SELECT active FROM users WHERE id=$1 AND school_id=$2 FOR UPDATE", student, u.SchoolID).Scan(&active); err != nil {
				return Forbidden
			}
			var eligible bool
			err = tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM effective_assignments WHERE user_id=$1 AND role='STUDENT' AND class_id=$2 AND subject=$3)
   AND (NOT EXISTS(SELECT 1 FROM classroom_tests WHERE session_id=$4) OR EXISTS(SELECT 1 FROM classroom_tests t JOIN classroom_roster r ON r.test_id=t.id WHERE t.session_id=$4 AND r.student_id=$1))`, student, m["class_id"], u.SubjectCode(), id).Scan(&eligible)
			if err != nil {
				return err
			}
			if !active || !eligible {
				return Forbidden
			}
			if _, err = tx.Exec(ctx, "INSERT INTO participants(session_id,student_id) VALUES($1,$2) ON CONFLICT DO NOTHING", id, student); err != nil {
				return err
			}
		}
		_, err = tx.Exec(ctx, "UPDATE session_admissions SET status=$3,decided_at=now(),decided_by=$4 WHERE session_id=$1 AND student_id=$2", id, student, status, u.ID)
		return err
	})
}
