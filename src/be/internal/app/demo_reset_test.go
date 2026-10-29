package app

import (
	"context"
	"os"
	"strings"
	"testing"

	"github.com/jackc/pgx/v5"
)

func TestDemoResetRollbackApplyAndGuards(t *testing.T) {
	scriptBytes, err := os.ReadFile("../../../../deploy/reset-demo-data.sql")
	if err != nil {
		t.Fatal(err)
	}
	script := string(scriptBytes)
	for _, mode := range []string{"rollback", "apply", "occupied", "busy", "missing-scope", "schema-changed"} {
		t.Run(mode, func(t *testing.T) {
			a := testApp(t)
			ctx := context.Background()
			_, err := a.DB.Exec(ctx, `UPDATE classes SET name=CASE id WHEN '6A' THEN '6A4' ELSE '6A7' END WHERE school_id='school';
INSERT INTO classes(id,school_id,name,grade,academic_year_id,setup_status) VALUES('empty','school','6A1',6,'fixture-year','DRAFT');
INSERT INTO school_roles VALUES('teacher','school','ADMIN');
INSERT INTO progress(student_id,lesson_id) VALUES('student','lesson');
INSERT INTO assistant_turns(id,user_id,school_id,subject,grade,lesson_id,conversation_id,message,answer) VALUES('turn','student','school','TIN6',6,'lesson','conversation','Question','Answer');
INSERT INTO ai_calls(id,user_id,task,provider,model,reserved,actual,state) VALUES('call','student','LEARNING_EXPLANATION','fixture','fixture',1,1,'SETTLED');
UPDATE ai_budget SET spent=1;
INSERT INTO ai_artifacts(id,output) VALUES('call','Generated demo text');
INSERT INTO bank_items VALUES('bank','school','teacher','6A','TIN6',6);
INSERT INTO bank_versions(id,item_id,revision,unit_id,body,purpose,status) VALUES('version','bank',1,'unit','{"unitId":"unit"}','TEST','READY');
INSERT INTO assessments(id,school_id,teacher_id,class_id,title,duration_seconds) VALUES('assessment','school','teacher','6A','Fixture assessment',60);
INSERT INTO questions(id,assessment_id,unit_id,stem,choices,correct,difficulty,origin,position,bank_version_id) VALUES('q','assessment','unit','Fixture question','["a","b","c","d"]',0,'EASY','MANUAL',0,'version');
INSERT INTO test_sessions(id,assessment_id,join_code,state) VALUES('session','assessment','123456','WAITING_ROOM');
INSERT INTO participants(session_id,student_id) VALUES('session','student');
INSERT INTO questions(id,assessment_id,unit_id,stem,choices,correct,difficulty,origin,position,kind) VALUES('essay','assessment','unit','Essay fixture','[]',0,'EASY','MANUAL',1,'ESSAY');
INSERT INTO essay_grades(session_id,student_id,question_id,score,teacher_id) VALUES('session','student','essay',0.5,'teacher');
INSERT INTO answers(session_id,student_id,question_id,choice,revision) VALUES('session','student','q',0,1);
INSERT INTO mastery_evidence(student_id,question_id,session_id,unit_id,earned,possible) VALUES('student','q','session','unit',1,1);
INSERT INTO session_question_orders(session_id,student_id,questions) VALUES('session','student','[]');
INSERT INTO learning_paths(id,school_id,student_id,teacher_id,summary,status,original,reassessment_session_id,proposed_artifact_id) VALUES('path','school','student','teacher','Demo path','TEACHER_REVIEW','{}','session','call');
INSERT INTO path_items(id,path_id,lesson_id,unit_id,title,reason,position) VALUES('path-item','path','lesson','unit','Fixture','Fixture',0);
INSERT INTO teacher_comments(id,teacher_id,student_id,body,visibility) VALUES('comment','teacher','student','Demo comment','TEACHER_ONLY');
INSERT INTO quiz_decks(id,school_id,teacher_id,subject,grade,title,intended_use,questions) VALUES('deck','school','teacher','TIN6',6,'Demo deck','TEST','[]');
INSERT INTO quiz_deliveries(id,deck_id,school_id,teacher_id,class_id,subject,grade,title,questions) VALUES('delivery','deck','school','teacher','6A','TIN6',6,'Demo','[]');
INSERT INTO quiz_attempts(id,delivery_id,student_id,request_id,answers,score,total) VALUES('attempt','delivery','student','request','[]',1,1);
INSERT INTO practice_runs(id,delivery_id,student_id,request_id,mode,state,attempt_id,ended_at) VALUES('run','delivery','student','request','STUDY','SUBMITTED','attempt',now());
INSERT INTO practice_explanation_cache(school_id,cache_key,state,owner_token,explanation,expires_at) VALUES('school','fixture','READY','token','Fixture explanation',now());
INSERT INTO classroom_tests(id,school_id,teacher_id,subject,grade,deck_id,assessment_id,session_id,variant_code) VALUES('classroom','school','teacher','TIN6',6,'deck','assessment','session','101');
INSERT INTO classroom_test_plans(id,school_id,teacher_id,subject,grade,config,variants,source_ids) VALUES('plan','school','teacher','TIN6',6,'{}','[{"code":"101","questions":[]}]','["deck"]');
UPDATE classroom_tests SET plan_id='plan' WHERE id='classroom';
INSERT INTO classroom_roster VALUES('classroom','student');
INSERT INTO users(id,school_id,username,name,password_hash) VALUES('foreign-teacher','other','foreign-teacher','Other teacher','unused');
INSERT INTO lessons(id,school_id,chapter,title,position) VALUES('foreign-lesson','other','Chapter','Other lesson',1);
INSERT INTO knowledge_units VALUES('foreign-unit','foreign-lesson','Other unit');
INSERT INTO bank_items VALUES('foreign-bank','other','foreign-teacher','other-class','TIN6',6);
INSERT INTO bank_versions(id,item_id,revision,unit_id,body,purpose,status) VALUES('foreign-version','foreign-bank',1,'foreign-unit','{"unitId":"foreign-unit"}','TEST','READY');`)

			if err != nil {
				t.Fatal(err)
			}
			if mode == "occupied" {
				_, err = a.DB.Exec(ctx, `INSERT INTO enrollments(id,school_id,student_id,class_id,started_at,ended_at) VALUES('past','school','student','empty',now()-interval '1 day',now())`)
			}
			if mode == "busy" {
				_, err = a.DB.Exec(ctx, `INSERT INTO ai_requests(id,user_id,task,state) VALUES('active','student','LEARNING_EXPLANATION','STARTED')`)
			}
			if mode == "schema-changed" {
				_, err = a.DB.Exec(ctx, `INSERT INTO schema_migrations(version) VALUES('999_unreviewed.sql')`)
			}
			if err != nil {
				t.Fatal(err)
			}
			conn, err := a.DB.Acquire(ctx)
			if err != nil {
				t.Fatal(err)
			}
			defer conn.Release()
			if mode != "missing-scope" {
				_, err = conn.Exec(ctx, `SELECT set_config('edupath.reset_school','school',false),set_config('edupath.reset_actor','teacher',false),set_config('edupath.reset_empty_class','empty',false),set_config('edupath.reset_backup','verified-fixture-backup',false)`)
				if err != nil {
					t.Fatal(err)
				}
			}
			run := script
			if mode == "apply" {
				run = strings.Replace(run, "ROLLBACK; -- RESET_DEFAULT_ROLLBACK", "COMMIT; -- approved isolated fixture", 1)
			}
			_, err = conn.Exec(ctx, run, pgx.QueryExecModeSimpleProtocol)
			if mode == "occupied" || mode == "busy" || mode == "missing-scope" || mode == "schema-changed" {
				if err == nil {
					t.Fatal("unsafe reset accepted")
				}
				if _, e := conn.Exec(ctx, "ROLLBACK"); e != nil {
					t.Fatal(e)
				}
			} else if err != nil {
				t.Fatal(err)
			}
			var count int
			if err = conn.QueryRow(ctx, "SELECT count(*) FROM bank_items").Scan(&count); err != nil {
				t.Fatal(err)
			}
			if mode == "apply" {
				if count != 1 {
					t.Fatal("target bank not cleared or foreign bank changed")
				}
				for _, table := range []string{"assessments", "test_sessions", "questions", "participants", "essay_grades", "answers", "mastery_evidence", "quiz_decks", "quiz_attempts", "practice_runs", "practice_explanation_cache", "classroom_tests", "classroom_test_plans", "learning_paths", "teacher_comments", "assistant_turns", "progress"} {
					if err = conn.QueryRow(ctx, "SELECT count(*) FROM "+pgx.Identifier{table}.Sanitize()).Scan(&count); err != nil || count != 0 {
						t.Fatalf("%s remains: %d / %v", table, count, err)
					}
				}
				if err = conn.QueryRow(ctx, "SELECT count(*) FROM ai_artifacts").Scan(&count); err != nil || count != 0 {
					t.Fatal("generated artifacts remain", err)
				}
				if err = conn.QueryRow(ctx, "SELECT count(*) FROM classes WHERE id IN ('6A','6B','other-class')").Scan(&count); err != nil || count != 3 {
					t.Fatal("retained classes changed", err)
				}
				if err = conn.QueryRow(ctx, "SELECT count(*) FROM audit_logs WHERE action='DEMO_DATA_RESET'").Scan(&count); err != nil || count != 1 {
					t.Fatal("audit missing", err)
				}
			} else if count != 2 {
				t.Fatal("dry run or rejected reset mutated bank")
			}
		})
	}
}
