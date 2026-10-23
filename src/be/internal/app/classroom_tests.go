package app

import (
	"context"
	"crypto/rand"
	"encoding/json"
	"math/big"
	"reflect"
	"strings"
	"time"

	"edupath/internal/domain"
	"github.com/jackc/pgx/v5"
)

type ClassroomTestConfig struct {
	Title            string `json:"title"`
	Mode             string `json:"mode"`
	Duration         int    `json:"duration"`
	QuestionCount    int    `json:"questionCount"`
	Allocation       string `json:"allocation"`
	ShuffleQuestions bool   `json:"shuffleQuestions"`
	ShuffleChoices   bool   `json:"shuffleChoices"`
}
type ClassroomVariant struct {
	Code      string            `json:"code"`
	Questions []domain.Question `json:"questions"`
}
type ClassroomTestInput struct {
	Config    ClassroomTestConfig `json:"config"`
	Variants  []ClassroomVariant  `json:"variants"`
	SourceIDs []string            `json:"sourceIds"`
	ClassIDs  []string            `json:"classIds"`
	Subject   string              `json:"subject"`
	Grade     int                 `json:"grade"`
	Synthetic bool                `json:"synthetic"`
}

func (a *App) CreateClassroomTest(ctx context.Context, u domain.User, in ClassroomTestInput) (map[string]any, error) {
	c := in.Config
	c.Title = strings.TrimSpace(c.Title)
	if !u.CanCourse("TEACHER", "") || in.Subject != u.SubjectCode() || in.Grade != u.GradeLevel() {
		return nil, Forbidden
	}
	if c.Mode != "COMMON" || c.Allocation != "BALANCED" || in.Synthetic || len(in.ClassIDs) != 1 || len(in.SourceIDs) != 1 || len(in.Variants) != 1 {
		return nil, Fail(400, "UNSUPPORTED_CONFIGURATION", "Chọn một đề chung và một lớp.")
	}
	if len(c.Title) < 3 || len(c.Title) > 200 || c.Duration < 1 || c.Duration > 180 || c.QuestionCount < 1 || c.QuestionCount > 50 || in.Variants[0].Code != "101" {
		return nil, Fail(400, "VALIDATION", "Kiểm tra tên, thời lượng, số câu và mã đề 101.")
	}
	id, aid, sid := ID(), ID(), ID()
	err := a.Change(ctx, u, "CLASSROOM_TEST_CREATED", id, func(tx pgx.Tx) error {
		if !u.CanCourse("TEACHER", in.ClassIDs[0]) {
			return Forbidden
		}
		d, err := One(ctx, tx, `SELECT * FROM quiz_decks WHERE id=$1 AND school_id=$2 AND teacher_id=$3 AND subject=$4 AND grade=$5 FOR SHARE`, in.SourceIDs[0], u.SchoolID, u.ID, u.SubjectCode(), u.GradeLevel())
		if err != nil {
			return Forbidden
		}
		if d["reviewed"] != true || d["intended_use"] != "TEST" {
			return Fail(409, "NOT_REVIEWED", "Chọn bộ kiểm tra đã duyệt.")
		}
		var qs []domain.Question
		if err = json.Unmarshal(JSON(d["questions"]), &qs); err != nil {
			return err
		}
		if err = a.validateDeckSources(ctx, tx, u, qs); err != nil {
			return err
		}
		// A changed source requires a fresh review; client snapshots never supply scoring truth.
		if len(qs) != c.QuestionCount || !reflect.DeepEqual(qs, in.Variants[0].Questions) {
			return Fail(409, "SOURCE_CHANGED", "Bộ nguồn đã thay đổi. Mở lại bước duyệt đề.")
		}
		if _, err = tx.Exec(ctx, `INSERT INTO assessments(id,school_id,teacher_id,class_id,subject,grade,title,duration_seconds,status) VALUES($1,$2,$3,$4,$5,$6,$7,$8,'PUBLISHED')`, aid, u.SchoolID, u.ID, in.ClassIDs[0], u.SubjectCode(), u.GradeLevel(), c.Title, c.Duration*60); err != nil {
			return err
		}
		if c.ShuffleQuestions {
			for _, q := range qs {
				if q.GroupID != "" {
					return Fail(400, "GROUP_ORDER", "Tắt đảo câu để giữ ngữ liệu nhóm.")
				}
			}
		}
		for i, q := range qs {
			if err = q.Validate(); err != nil {
				return Fail(400, "VALIDATION", err.Error())
			}
			if _, err = tx.Exec(ctx, `INSERT INTO questions(id,assessment_id,unit_id,stem,choices,correct,explanation,weight,difficulty,origin,source_ids,position,shuffle_safe,group_id,bank_version_id) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$11,$12,$10,$13,$14,NULLIF($15,''))`, ID(), aid, q.UnitID, q.Stem, JSON(q.Choices), q.Correct, q.Explanation, q.Weight, q.Difficulty, i, q.Origin, JSON(q.SourceIDs), q.ShuffleSafe, q.GroupID, q.BankVersionID); err != nil {
				return err
			}
		}
		// A unique database constraint resolves room-code collisions without losing the transaction.
		for attempts := 0; attempts < 10; attempts++ {
			n, err := rand.Int(rand.Reader, big.NewInt(900000))
			if err != nil {
				return err
			}
			tag, err := tx.Exec(ctx, `INSERT INTO test_sessions(id,assessment_id,join_code,state) VALUES($1,$2,$3,'CREATED') ON CONFLICT(join_code) DO NOTHING`, sid, aid, formatCode(n.Int64()+100000))
			if err != nil {
				return err
			}
			if tag.RowsAffected() == 1 {
				break
			}
			if attempts == 9 {
				return Fail(503, "ROOM_CODE_BUSY", "Chưa tạo được mã phòng. Vui lòng thử lại.")
			}
		}
		if _, err = tx.Exec(ctx, `INSERT INTO classroom_tests(id,school_id,teacher_id,subject,grade,deck_id,assessment_id,session_id,variant_code,shuffle_questions,shuffle_choices) VALUES($1,$2,$3,$4,$5,$6,$7,$8,'101',$9,$10)`, id, u.SchoolID, u.ID, u.SubjectCode(), u.GradeLevel(), in.SourceIDs[0], aid, sid, c.ShuffleQuestions, c.ShuffleChoices); err != nil {
			return err
		}
		// Retain the eligible roster even if later enrollment changes.
		_, err = tx.Exec(ctx, `INSERT INTO classroom_roster(test_id,student_id) SELECT $1,u.id FROM users u JOIN effective_assignments e ON e.user_id=u.id WHERE e.class_id=$2 AND e.role='STUDENT' AND e.subject=$3 AND u.school_id=$4 AND u.active ON CONFLICT DO NOTHING`, id, in.ClassIDs[0], u.SubjectCode(), u.SchoolID)
		return err
	})
	if err != nil {
		return nil, err
	}
	return a.ClassroomTest(ctx, u, id)
}
func (a *App) ClassroomTests(ctx context.Context, u domain.User) ([]map[string]any, error) {
	if !u.CanCourse("TEACHER", "") {
		return nil, Forbidden
	}
	ids, err := Rows(ctx, a.DB, `SELECT t.id FROM classroom_tests t JOIN assessments a ON a.id=t.assessment_id WHERE t.school_id=$1 AND t.teacher_id=$2 AND t.subject=$3 AND t.grade=$4 AND EXISTS(SELECT 1 FROM effective_assignments e WHERE e.user_id=$2 AND e.role='TEACHER' AND e.class_id=a.class_id AND e.subject=a.subject) ORDER BY t.created_at,t.id`, u.SchoolID, u.ID, u.SubjectCode(), u.GradeLevel())
	if err != nil {
		return nil, err
	}
	out := []map[string]any{}
	for _, r := range ids {
		p, err := a.ClassroomTest(ctx, u, stringValue(r, "id"))
		if err != nil {
			return nil, err
		}
		out = append(out, p)
	}
	return out, nil
}
func (a *App) ClassroomTest(ctx context.Context, u domain.User, id string) (map[string]any, error) {
	m, err := One(ctx, a.DB, `SELECT t.*,a.title,a.class_id,a.duration_seconds,c.name class_name FROM classroom_tests t JOIN assessments a ON a.id=t.assessment_id JOIN classes c ON c.id=a.class_id WHERE t.id=$1 AND t.school_id=$2 AND t.teacher_id=$3 AND t.subject=$4 AND t.grade=$5`, id, u.SchoolID, u.ID, u.SubjectCode(), u.GradeLevel())
	if err != nil {
		return nil, err
	}
	if !u.CanCourse("TEACHER", stringValue(m, "class_id")) {
		return nil, Forbidden
	}
	sid := stringValue(m, "session_id")
	if err = a.ExpireSession(ctx, sid); err != nil {
		return nil, err
	}
	room, err := a.Session(ctx, u, sid)
	if err != nil {
		return nil, err
	}
	qs, err := questions(ctx, a.DB, stringValue(m, "assessment_id"))
	if err != nil {
		return nil, err
	}
	roster, err := Rows(ctx, a.DB, `SELECT u.id,u.name,u.username,COALESCE(f.student_code,u.username) code,p.joined_at,p.submitted_at,p.last_seen FROM classroom_roster r JOIN users u ON u.id=r.student_id LEFT JOIN student_profiles f ON f.user_id=u.id LEFT JOIN participants p ON p.student_id=u.id AND p.session_id=$2 WHERE r.test_id=$1 ORDER BY u.name,u.id`, id, sid)
	if err != nil {
		return nil, err
	}
	answers, err := Rows(ctx, a.DB, `SELECT student_id,question_id,choice FROM answers WHERE session_id=$1 AND choice IS NOT NULL`, sid)
	if err != nil {
		return nil, err
	}
	events, err := Rows(ctx, a.DB, `SELECT student_id,type,received_at FROM suspicious_events WHERE session_id=$1 ORDER BY received_at,id`, sid)
	if err != nil {
		return nil, err
	}
	people := []map[string]any{}
	for _, p := range roster {
		pid := stringValue(p, "id")
		selected := map[string]int{}
		history := []map[string]any{}
		away, fullscreen := false, false
		for _, r := range answers {
			if r["student_id"] == pid {
				selected[stringValue(r, "question_id")] = intValue(r, "choice")
			}
		}
		for _, r := range events {
			if r["student_id"] == pid {
				kind := stringValue(r, "type")
				history = append(history, map[string]any{"type": kind, "at": asTime(r["received_at"]).UnixMilli()})
				switch kind {
				case "TAB_BLUR", "WINDOW_FOCUS_LOST", "PAGE_LEAVE":
					away = true
				case "FOCUS_RETURN":
					away = false
				case "FULLSCREEN_EXIT":
					fullscreen = true
				case "FULLSCREEN_RETURN":
					fullscreen = false
				}
			}
		}
		connection := "OFFLINE"
		if p["last_seen"] != nil && time.Since(asTime(p["last_seen"])) < 12*time.Second {
			connection = "ONLINE"
		}
		people = append(people, map[string]any{"id": pid, "name": p["name"], "code": p["code"], "joined": p["joined_at"] != nil, "submitted": p["submitted_at"] != nil, "variant": m["variant_code"], "questions": qs, "answers": selected, "connection": connection, "away": away, "fullscreenExit": fullscreen, "events": history})
	}
	r := map[string]any{"id": sid, "classId": m["class_id"], "name": m["class_name"], "joinCode": room["join_code"], "state": room["state"], "participants": people, "released": room["released_at"] != nil}
	r["lateRequests"] = room["late_requests"]
	if room["started_at"] != nil {
		r["startedAt"] = asTime(room["started_at"]).UnixMilli()
	}
	if room["end_at"] != nil {
		r["endAt"] = asTime(room["end_at"]).UnixMilli()
	}
	return map[string]any{"id": id, "owner": u.ID, "subject": u.SubjectCode(), "grade": u.GradeLevel(), "title": m["title"], "mode": "COMMON", "duration": intValue(m, "duration_seconds") / 60, "questionCount": len(qs), "allocation": "BALANCED", "shuffleQuestions": m["shuffle_questions"], "shuffleChoices": m["shuffle_choices"], "synthetic": false, "createdAt": asTime(m["created_at"]).UnixMilli(), "variants": []ClassroomVariant{{Code: stringValue(m, "variant_code"), Questions: qs}}, "rooms": []map[string]any{r}}, nil
}
func (a *App) ClassroomAction(ctx context.Context, u domain.User, id, sid, action string, students ...string) (map[string]any, error) {
	m, err := One(ctx, a.DB, `SELECT a.class_id FROM classroom_tests t JOIN assessments a ON a.id=t.assessment_id WHERE t.id=$1 AND t.session_id=$2 AND t.school_id=$3 AND t.teacher_id=$4 AND t.subject=$5 AND t.grade=$6`, id, sid, u.SchoolID, u.ID, u.SubjectCode(), u.GradeLevel())
	if err != nil {
		return nil, err
	}
	if !u.CanCourse("TEACHER", stringValue(m, "class_id")) {
		return nil, Forbidden
	}
	if action == "OPEN" || action == "CANCEL" {
		err = a.Change(ctx, u, "CLASSROOM_"+action, sid, func(tx pgx.Tx) error {
			r, _, err := a.sessionScope(ctx, tx, u, sid, true)
			if err != nil {
				return err
			}
			state := stringValue(r, "state")
			next := "WAITING_ROOM"
			if action == "CANCEL" {
				next = "CANCELLED"
				if state == next {
					return nil
				}
				if state != "CREATED" && state != "WAITING_ROOM" {
					return InvalidState
				}
			} else {
				if state == next {
					return nil
				}
				if state != "CREATED" {
					return InvalidState
				}
			}
			_, err = tx.Exec(ctx, "UPDATE test_sessions SET state=$2 WHERE id=$1", sid, next)
			return err
		})
	} else {
		switch action {
		case "START", "CLOSE", "RELEASE":
			err = a.SessionAction(ctx, u, sid, strings.ToLower(action))
		case "APPROVE_LATE", "REJECT_LATE":
			if len(students) != 1 || students[0] == "" {
				return nil, Fail(400, "VALIDATION", "Chọn học sinh cần xét yêu cầu.")
			}
			decision := "approve"
			if action == "REJECT_LATE" {
				decision = "reject"
			}
			err = a.DecideAdmission(ctx, u, sid, students[0], decision)
		default:
			err = Fail(400, "INVALID_ACTION", "Thao tác phòng kiểm tra không hợp lệ.")
		}
	}
	if err != nil {
		return nil, err
	}
	return a.ClassroomTest(ctx, u, id)
}
