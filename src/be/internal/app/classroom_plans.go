package app

import (
	"context"
	"edupath/internal/domain"
	"encoding/json"
	"reflect"
	"strings"

	"github.com/jackc/pgx/v5"
)

func (a *App) CreateClassroomTest(ctx context.Context, u domain.User, in ClassroomTestInput) (map[string]any, error) {
	c := in.Config
	c.Title = strings.TrimSpace(c.Title)
	if !u.CanCourse("TEACHER", "") || in.Subject != u.SubjectCode() || in.Grade != u.GradeLevel() {
		return nil, Forbidden
	}
	if c.Mode != "COMMON" || c.Allocation != "BALANCED" || in.Synthetic {
		return nil, Fail(400, "UNSUPPORTED_CONFIGURATION", "Chọn đề chung và phân mã tự động.")
	}
	if len(in.ClassIDs) < 1 || len(in.ClassIDs) > 50 || len(c.Title) < 3 || len(c.Title) > 200 || c.Duration < 1 || c.Duration > 180 || c.QuestionCount < 1 || c.QuestionCount > 50 || !validCollectionLimit(c.AutoCollectAfter) {
		return nil, Fail(400, "VALIDATION", "Kiểm tra tên, thời lượng, số câu, lớp và quy tắc thu bài.")
	}
	seen := map[string]bool{}
	for _, class := range in.ClassIDs {
		if seen[class] {
			return nil, Fail(400, "VALIDATION", "Không chọn trùng lớp trong cùng đợt.")
		}
		seen[class] = true
		if !u.CanCourse("TEACHER", class) {
			return nil, Forbidden
		}
	}
	if in.PlanID == "" && (len(in.SourceIDs) != 1 || len(in.Variants) != 1 || in.Variants[0].Code != "101") {
		return nil, Fail(400, "VALIDATION", "Chọn một bộ đề đã duyệt và mã101.")
	}
	id := in.PlanID
	if id == "" {
		id = ID()
	}
	err := a.Change(ctx, u, "CLASSROOM_TEST_CREATED", id, func(tx pgx.Tx) error {
		var variants []ClassroomVariant
		var sources []string
		if in.PlanID != "" {
			p, err := One(ctx, tx, `SELECT * FROM classroom_test_plans WHERE id=$1 AND teacher_id=$2 AND school_id=$3 AND subject=$4 AND grade=$5 FOR UPDATE`, id, u.ID, u.SchoolID, u.SubjectCode(), u.GradeLevel())
			if err != nil {
				legacy, legacyErr := One(ctx, tx, `SELECT t.*,a.title,a.class_id,a.duration_seconds,s.auto_collect_after FROM classroom_tests t JOIN assessments a ON a.id=t.assessment_id JOIN test_sessions s ON s.id=t.session_id WHERE t.id=$1 AND t.teacher_id=$2 AND t.school_id=$3 AND t.subject=$4 AND t.grade=$5 FOR UPDATE OF t`, id, u.ID, u.SchoolID, u.SubjectCode(), u.GradeLevel())
				if legacyErr != nil || !u.CanCourse("TEACHER", stringValue(legacy, "class_id")) {
					return Forbidden
				}
				// A concurrent request may have promoted the record while this transaction waited.
				if legacy["plan_id"] != nil {
					p, err = One(ctx, tx, `SELECT * FROM classroom_test_plans WHERE id=$1 FOR UPDATE`, stringValue(legacy, "plan_id"))
					if err != nil {
						return err
					}
				} else {
					qs, e := questions(ctx, tx, stringValue(legacy, "assessment_id"))
					if e != nil {
						return e
					}
					prior := ClassroomTestConfig{Title: stringValue(legacy, "title"), Mode: "COMMON", Duration: intValue(legacy, "duration_seconds") / 60, QuestionCount: len(qs), Allocation: "BALANCED", ShuffleQuestions: legacy["shuffle_questions"] == true, ShuffleChoices: legacy["shuffle_choices"] == true, AutoCollectAfter: intValue(legacy, "auto_collect_after")}
					v := []ClassroomVariant{{Code: "101", Questions: qs}}
					src := []string{stringValue(legacy, "deck_id")}
					if _, e = tx.Exec(ctx, `INSERT INTO classroom_test_plans(id,school_id,teacher_id,subject,grade,config,variants,source_ids) VALUES($1,$2,$3,$4,$5,$6,$7,$8)`, id, u.SchoolID, u.ID, u.SubjectCode(), u.GradeLevel(), JSON(prior), JSON(v), JSON(src)); e != nil {
						return e
					}
					if _, e = tx.Exec(ctx, `UPDATE classroom_tests SET plan_id=$1 WHERE id=$1`, id); e != nil {
						return e
					}
					p = map[string]any{"variants": v, "source_ids": src}
				}
			}
			if err = json.Unmarshal(JSON(p["variants"]), &variants); err != nil {
				return err
			}
			if err = json.Unmarshal(JSON(p["source_ids"]), &sources); err != nil {
				return err
			}
		} else {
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
			if !reflect.DeepEqual(qs, in.Variants[0].Questions) {
				return Fail(409, "SOURCE_CHANGED", "Bộ nguồn đã thay đổi. Mở lại bước duyệt đề.")
			}
			if stringValue(d, "scoring_mode") == "POINTS_10" && !domain.TotalTenPoints(qs) {
				return Fail(400, "VALIDATION", "Đề cần phân bổ đủ10điểm.")
			}
			variants = []ClassroomVariant{{Code: "101", Questions: qs}}
			sources = in.SourceIDs
			if _, err = tx.Exec(ctx, `INSERT INTO classroom_test_plans(id,school_id,teacher_id,subject,grade,config,variants,source_ids) VALUES($1,$2,$3,$4,$5,$6,$7,$8)`, id, u.SchoolID, u.ID, u.SubjectCode(), u.GradeLevel(), JSON(c), JSON(variants), JSON(sources)); err != nil {
				return err
			}
		}
		if len(variants) != 1 || variants[0].Code != "101" || len(sources) != 1 || len(variants[0].Questions) != c.QuestionCount {
			return Fail(409, "SOURCE_CHANGED", "Số câu cần khớp bản đề đã duyệt của hồ sơ.")
		}
		qs := variants[0].Questions
		if err := a.validateDeckSources(ctx, tx, u, qs); err != nil {
			return err
		}
		var round int
		if err := tx.QueryRow(ctx, "SELECT COALESCE(max(round_index),0)+1 FROM classroom_tests WHERE plan_id=$1", id).Scan(&round); err != nil {
			return err
		}
		for _, class := range in.ClassIDs {
			if err := a.createClassroomRoom(ctx, tx, u, c, class, sources[0], id, round, qs); err != nil {
				return err
			}
		}
		return a.Audit(ctx, tx, u, "CLASSROOM_ROUND_CREATED", id, map[string]any{"round": round, "classes": in.ClassIDs, "config": c})
	})
	if err != nil {
		return nil, err
	}
	return a.ClassroomTest(ctx, u, id)
}

func (a *App) ClassroomTest(ctx context.Context, u domain.User, id string) (map[string]any, error) {
	if !u.CanCourse("TEACHER", "") {
		return nil, Forbidden
	}
	plans, err := Rows(ctx, a.DB, `SELECT * FROM classroom_test_plans WHERE id=$1 AND teacher_id=$2 AND school_id=$3 AND subject=$4 AND grade=$5`, id, u.ID, u.SchoolID, u.SubjectCode(), u.GradeLevel())
	if err != nil {
		return nil, err
	}
	if len(plans) == 0 {
		legacy, e := One(ctx, a.DB, `SELECT plan_id FROM classroom_tests WHERE id=$1 AND teacher_id=$2 AND school_id=$3 AND subject=$4 AND grade=$5`, id, u.ID, u.SchoolID, u.SubjectCode(), u.GradeLevel())
		if e != nil {
			return nil, Forbidden
		}
		if legacy["plan_id"] != nil {
			return a.ClassroomTest(ctx, u, stringValue(legacy, "plan_id"))
		}
		return a.classroomRoomPlan(ctx, u, id)
	}
	p := plans[0]
	var c ClassroomTestConfig
	var variants []ClassroomVariant
	if err = json.Unmarshal(JSON(p["config"]), &c); err != nil {
		return nil, err
	}
	if err = json.Unmarshal(JSON(p["variants"]), &variants); err != nil {
		return nil, err
	}
	ids, err := Rows(ctx, a.DB, `SELECT t.id,t.round_index FROM classroom_tests t JOIN assessments a ON a.id=t.assessment_id JOIN classes cl ON cl.id=a.class_id WHERE t.plan_id=$1 AND EXISTS(SELECT 1 FROM effective_assignments e WHERE e.user_id=$2 AND e.role='TEACHER' AND e.class_id=a.class_id AND e.subject=a.subject) ORDER BY t.round_index,cl.name,t.id`, id, u.ID)
	if err != nil {
		return nil, err
	}
	if len(ids) == 0 {
		return nil, Forbidden
	}
	rooms := []map[string]any{}
	for _, item := range ids {
		part, e := a.classroomRoomPlan(ctx, u, stringValue(item, "id"))
		if e != nil {
			return nil, e
		}
		room := part["rooms"].([]map[string]any)[0]
		room["round"] = item["round_index"]
		room["config"] = map[string]any{"title": part["title"], "duration": part["duration"], "questionCount": part["questionCount"], "shuffleQuestions": part["shuffleQuestions"], "shuffleChoices": part["shuffleChoices"], "autoCollectAfter": room["autoCollectAfter"]}
		room["variants"] = part["variants"]
		rooms = append(rooms, room)
	}
	return map[string]any{"id": id, "owner": u.ID, "subject": u.SubjectCode(), "grade": u.GradeLevel(), "title": c.Title, "mode": c.Mode, "duration": c.Duration, "questionCount": c.QuestionCount, "allocation": c.Allocation, "shuffleQuestions": c.ShuffleQuestions, "shuffleChoices": c.ShuffleChoices, "autoCollectAfter": c.AutoCollectAfter, "synthetic": false, "createdAt": asTime(p["created_at"]).UnixMilli(), "variants": variants, "sourceIds": p["source_ids"], "rooms": rooms}, nil
}
