-- Manual maintenance only: stop API/worker writers, verify a fresh DB + uploads
-- restore, then set edupath.reset_school/reset_actor/reset_empty_class/reset_backup
-- on this connection. Default is ROLLBACK; never run as a migration or deploy hook.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';
CREATE TEMP TABLE reset_scope ON COMMIT DROP AS
SELECT current_setting('edupath.reset_school',true) school_id,
       current_setting('edupath.reset_actor',true) actor_id,
       current_setting('edupath.reset_empty_class',true) empty_class,
       current_setting('edupath.reset_backup',true) backup;
DO $$
DECLARE item record;
BEGIN
  IF EXISTS(SELECT 1 FROM reset_scope WHERE coalesce(school_id,'')='' OR coalesce(actor_id,'')='' OR coalesce(empty_class,'')='' OR coalesce(backup,'')='') THEN
    RAISE EXCEPTION 'Missing explicit school/admin/empty class/verified backup reference';
  END IF;
  FOR item IN SELECT tablename FROM pg_tables WHERE schemaname=current_schema() ORDER BY tablename LOOP
    EXECUTE format('LOCK TABLE %I IN SHARE ROW EXCLUSIVE MODE',item.tablename);
  END LOOP;
  -- Essay grades must be removed before participants/questions and AI artifacts.
  IF (SELECT max(version) FROM schema_migrations)<>'032_session_collection_rule.sql' OR (SELECT count(*) FROM schema_migrations)<>32 THEN
    RAISE EXCEPTION 'Schema differs from reviewed migration032; review reset dependencies again';
  END IF;
  IF NOT EXISTS(SELECT 1 FROM users u JOIN school_roles r ON r.user_id=u.id AND r.school_id=u.school_id JOIN reset_scope s ON s.school_id=u.school_id AND s.actor_id=u.id WHERE u.active AND r.role='ADMIN') THEN
    RAISE EXCEPTION 'Reset actor must be an active school admin';
  END IF;
  IF NOT EXISTS(SELECT 1 FROM classes c JOIN reset_scope s ON c.school_id=s.school_id AND c.id=s.empty_class WHERE c.name='6A1' AND c.setup_status='DRAFT' AND c.homeroom_teacher_id IS NULL)
     OR EXISTS(SELECT 1 FROM enrollments e JOIN reset_scope s ON e.class_id=s.empty_class)
     OR EXISTS(SELECT 1 FROM assignments a JOIN reset_scope s ON a.class_id=s.empty_class) THEN
    RAISE EXCEPTION 'Approved 6A1 must still be empty and unassigned, without enrollment history';
  END IF;
  IF (SELECT count(*) FROM classes c JOIN reset_scope s ON c.school_id=s.school_id WHERE c.id<>s.empty_class)<>2
     OR (SELECT count(*) FROM classes c JOIN reset_scope s ON c.school_id=s.school_id WHERE c.name IN ('6A4','6A7') AND c.grade=6 AND c.id<>s.empty_class)<>2 THEN
    RAISE EXCEPTION 'Unexpected class inventory; review scope again';
  END IF;
  IF EXISTS(SELECT 1 FROM classes c JOIN reset_scope s ON c.school_id=s.school_id LEFT JOIN academic_years y ON y.id=c.academic_year_id WHERE y.id IS NULL OR y.status<>'ACTIVE' OR y.end_date<CURRENT_DATE)
     OR EXISTS(SELECT 1 FROM test_sessions t JOIN assessments a ON a.id=t.assessment_id JOIN reset_scope s ON a.school_id=s.school_id WHERE t.state IN ('IN_PROGRESS','GRADING'))
     OR EXISTS(SELECT 1 FROM ai_requests r JOIN users u ON u.id=r.user_id JOIN reset_scope s ON u.school_id=s.school_id WHERE r.state='STARTED')
     OR EXISTS(SELECT 1 FROM ai_calls a JOIN users u ON u.id=a.user_id JOIN reset_scope s ON u.school_id=s.school_id WHERE a.state='RESERVED') THEN
    RAISE EXCEPTION 'Closed year or active exam/AI work; stop writers and review first';
  END IF;
END $$;
CREATE TEMP TABLE reset_preserved(name text PRIMARY KEY, fingerprint text) ON COMMIT DROP;
CREATE FUNCTION pg_temp.reset_fingerprint(table_name text) RETURNS text LANGUAGE plpgsql AS $$
DECLARE result text;
BEGIN
  EXECUTE format('SELECT md5(coalesce(string_agg(row_data,chr(10) ORDER BY row_data),'''')) FROM (SELECT to_jsonb(t)::text row_data FROM %I t) rows',table_name) INTO result;
  RETURN result;
END $$;
DO $$
DECLARE name text;
BEGIN
  FOREACH name IN ARRAY ARRAY['schools','users','school_roles','assignments','parent_links','student_profiles','cohorts','enrollments','academic_years','subjects','school_setup_metadata','curriculum_chapters','lessons','lesson_sections','knowledge_units','knowledge_documents','knowledge_versions','knowledge_permissions','knowledge_lesson_editors','knowledge_section_pages','chunks','subject_heads','ai_budget','ai_calls','ai_requests'] LOOP
    INSERT INTO reset_preserved VALUES(name,pg_temp.reset_fingerprint(name));
  END LOOP;
END $$;
CREATE TEMP TABLE reset_classes ON COMMIT DROP AS SELECT to_jsonb(c) body FROM classes c,reset_scope s WHERE c.id<>s.empty_class;
CREATE TEMP TABLE reset_subjects ON COMMIT DROP AS SELECT to_jsonb(c) body FROM class_subjects c,reset_scope s WHERE c.class_id<>s.empty_class;
CREATE TEMP TABLE reset_counts(name text PRIMARY KEY, removed bigint) ON COMMIT DROP;
WITH removed AS (DELETE FROM essay_grades target USING reset_scope s WHERE target.session_id IN (SELECT t.id FROM test_sessions t JOIN assessments a ON a.id=t.assessment_id WHERE a.school_id=s.school_id) RETURNING 1)
INSERT INTO reset_counts SELECT 'essay_grades',count(*) FROM removed;
WITH removed AS (DELETE FROM path_items target USING reset_scope s WHERE target.path_id IN (SELECT id FROM learning_paths WHERE school_id=s.school_id) RETURNING 1)
INSERT INTO reset_counts SELECT 'path_items',count(*) FROM removed;
WITH removed AS (DELETE FROM learning_paths target USING reset_scope s WHERE target.school_id=s.school_id RETURNING 1)
INSERT INTO reset_counts SELECT 'learning_paths',count(*) FROM removed;
WITH removed AS (DELETE FROM teacher_comments target USING reset_scope s WHERE target.student_id IN (SELECT id FROM users WHERE school_id=s.school_id) RETURNING 1)
INSERT INTO reset_counts SELECT 'teacher_comments',count(*) FROM removed;
WITH removed AS (DELETE FROM assistant_turns target USING reset_scope s WHERE target.school_id=s.school_id RETURNING 1)
INSERT INTO reset_counts SELECT 'assistant_turns',count(*) FROM removed;
WITH removed AS (DELETE FROM practice_explanation_cache target USING reset_scope s WHERE target.school_id=s.school_id RETURNING 1)
INSERT INTO reset_counts SELECT 'practice_explanation_cache',count(*) FROM removed;
WITH removed AS (DELETE FROM progress target USING reset_scope s WHERE target.student_id IN (SELECT id FROM users WHERE school_id=s.school_id) RETURNING 1)
INSERT INTO reset_counts SELECT 'progress',count(*) FROM removed;
WITH removed AS (DELETE FROM practice_attempts target USING reset_scope s WHERE target.school_id=s.school_id RETURNING 1)
INSERT INTO reset_counts SELECT 'practice_attempts',count(*) FROM removed;
WITH removed AS (DELETE FROM practice_runs target USING reset_scope s WHERE target.delivery_id IN (SELECT id FROM quiz_deliveries WHERE school_id=s.school_id) RETURNING 1)
INSERT INTO reset_counts SELECT 'practice_runs',count(*) FROM removed;
WITH removed AS (DELETE FROM quiz_attempts target USING reset_scope s WHERE target.delivery_id IN (SELECT id FROM quiz_deliveries WHERE school_id=s.school_id) RETURNING 1)
INSERT INTO reset_counts SELECT 'quiz_attempts',count(*) FROM removed;
WITH removed AS (DELETE FROM grade_entries target USING reset_scope s WHERE target.school_id=s.school_id RETURNING 1)
INSERT INTO reset_counts SELECT 'grade_entries',count(*) FROM removed;
WITH removed AS (DELETE FROM grade_imports target USING reset_scope s WHERE target.school_id=s.school_id RETURNING 1)
INSERT INTO reset_counts SELECT 'grade_imports',count(*) FROM removed;
WITH removed AS (DELETE FROM session_question_orders target USING reset_scope s WHERE target.session_id IN (SELECT t.id FROM test_sessions t JOIN assessments a ON a.id=t.assessment_id WHERE a.school_id=s.school_id) RETURNING 1)
INSERT INTO reset_counts SELECT 'session_question_orders',count(*) FROM removed;
WITH removed AS (DELETE FROM session_admissions target USING reset_scope s WHERE target.session_id IN (SELECT t.id FROM test_sessions t JOIN assessments a ON a.id=t.assessment_id WHERE a.school_id=s.school_id) RETURNING 1)
INSERT INTO reset_counts SELECT 'session_admissions',count(*) FROM removed;
WITH removed AS (DELETE FROM suspicious_events target USING reset_scope s WHERE target.session_id IN (SELECT t.id FROM test_sessions t JOIN assessments a ON a.id=t.assessment_id WHERE a.school_id=s.school_id) RETURNING 1)
INSERT INTO reset_counts SELECT 'suspicious_events',count(*) FROM removed;
WITH removed AS (DELETE FROM answers target USING reset_scope s WHERE target.session_id IN (SELECT t.id FROM test_sessions t JOIN assessments a ON a.id=t.assessment_id WHERE a.school_id=s.school_id) RETURNING 1)
INSERT INTO reset_counts SELECT 'answers',count(*) FROM removed;
WITH removed AS (DELETE FROM mastery_evidence target USING reset_scope s WHERE target.session_id IN (SELECT t.id FROM test_sessions t JOIN assessments a ON a.id=t.assessment_id WHERE a.school_id=s.school_id) RETURNING 1)
INSERT INTO reset_counts SELECT 'mastery_evidence',count(*) FROM removed;
WITH removed AS (DELETE FROM participants target USING reset_scope s WHERE target.session_id IN (SELECT t.id FROM test_sessions t JOIN assessments a ON a.id=t.assessment_id WHERE a.school_id=s.school_id) RETURNING 1)
INSERT INTO reset_counts SELECT 'participants',count(*) FROM removed;
WITH removed AS (DELETE FROM classroom_roster target USING reset_scope s WHERE target.test_id IN (SELECT id FROM classroom_tests WHERE school_id=s.school_id) RETURNING 1)
INSERT INTO reset_counts SELECT 'classroom_roster',count(*) FROM removed;
WITH removed AS (DELETE FROM classroom_tests target USING reset_scope s WHERE target.school_id=s.school_id RETURNING 1)
INSERT INTO reset_counts SELECT 'classroom_tests',count(*) FROM removed;
WITH removed AS (DELETE FROM classroom_test_plans target USING reset_scope s WHERE target.school_id=s.school_id RETURNING 1)
INSERT INTO reset_counts SELECT 'classroom_test_plans',count(*) FROM removed;
WITH removed AS (DELETE FROM quiz_deliveries target USING reset_scope s WHERE target.school_id=s.school_id RETURNING 1)
INSERT INTO reset_counts SELECT 'quiz_deliveries',count(*) FROM removed;
WITH removed AS (DELETE FROM questions target USING reset_scope s WHERE target.assessment_id IN (SELECT id FROM assessments WHERE school_id=s.school_id) RETURNING 1)
INSERT INTO reset_counts SELECT 'questions',count(*) FROM removed;
WITH removed AS (DELETE FROM test_sessions target USING reset_scope s WHERE target.assessment_id IN (SELECT id FROM assessments WHERE school_id=s.school_id) RETURNING 1)
INSERT INTO reset_counts SELECT 'test_sessions',count(*) FROM removed;
WITH removed AS (DELETE FROM assessments target USING reset_scope s WHERE target.school_id=s.school_id RETURNING 1)
INSERT INTO reset_counts SELECT 'assessments',count(*) FROM removed;
WITH removed AS (DELETE FROM quiz_decks target USING reset_scope s WHERE target.school_id=s.school_id RETURNING 1)
INSERT INTO reset_counts SELECT 'quiz_decks',count(*) FROM removed;
WITH removed AS (DELETE FROM bank_versions target USING reset_scope s WHERE target.item_id IN (SELECT id FROM bank_items WHERE school_id=s.school_id) RETURNING 1)
INSERT INTO reset_counts SELECT 'bank_versions',count(*) FROM removed;
WITH removed AS (DELETE FROM bank_items target USING reset_scope s WHERE target.school_id=s.school_id RETURNING 1)
INSERT INTO reset_counts SELECT 'bank_items',count(*) FROM removed;
WITH removed AS (DELETE FROM class_subjects target USING reset_scope s WHERE target.class_id=s.empty_class RETURNING 1)
INSERT INTO reset_counts SELECT 'class_subjects',count(*) FROM removed;
WITH removed AS (DELETE FROM classes target USING reset_scope s WHERE target.id=s.empty_class RETURNING 1)
INSERT INTO reset_counts SELECT 'classes',count(*) FROM removed;
-- Keep billing calls/requests; remove generated artifacts so caches cannot reuse them.
WITH removed AS (
 DELETE FROM ai_artifacts WHERE id IN (SELECT a.id FROM ai_calls a JOIN users u ON u.id=a.user_id JOIN reset_scope s ON u.school_id=s.school_id) RETURNING 1
) INSERT INTO reset_counts SELECT 'ai_artifacts',count(*) FROM removed;
DO $$
DECLARE item record;
BEGIN
 FOR item IN SELECT * FROM reset_preserved LOOP
  IF item.fingerprint<>pg_temp.reset_fingerprint(item.name) THEN
   RAISE EXCEPTION 'Preserved table changed: %',item.name;
  END IF;
 END LOOP;
 IF EXISTS((SELECT body FROM reset_classes EXCEPT SELECT to_jsonb(c) FROM classes c) UNION ALL (SELECT to_jsonb(c) FROM classes c EXCEPT SELECT body FROM reset_classes))
 OR EXISTS((SELECT body FROM reset_subjects EXCEPT SELECT to_jsonb(c) FROM class_subjects c) UNION ALL (SELECT to_jsonb(c) FROM class_subjects c EXCEPT SELECT body FROM reset_subjects)) THEN
  RAISE EXCEPTION 'Retained classes or subjects changed';
 END IF;
END $$;
INSERT INTO audit_logs(school_id,actor_id,action,entity_id,details,request_id)
SELECT school_id,actor_id,'DEMO_DATA_RESET',school_id,
 jsonb_build_object('backup',backup,'emptyClass',empty_class,'counts',(SELECT jsonb_object_agg(name,removed) FROM reset_counts)),
 'manual-demo-reset-'||txid_current()::text FROM reset_scope;
SELECT name,removed FROM reset_counts ORDER BY name;
ROLLBACK; -- RESET_DEFAULT_ROLLBACK
