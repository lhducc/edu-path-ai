ALTER TABLE participants ADD COLUMN auto_score numeric(12,4);
ALTER TABLE participants ADD COLUMN auto_max_score numeric(12,4);
ALTER TABLE participants ADD COLUMN pending_count integer NOT NULL DEFAULT 0 CHECK(pending_count>=0);
UPDATE participants SET auto_score=score,auto_max_score=max_score WHERE submitted_at IS NOT NULL;
ALTER TABLE participants DROP CONSTRAINT participant_grade_complete;
ALTER TABLE participants ADD CONSTRAINT participant_grade_complete CHECK(
 (submitted_at IS NULL AND score IS NULL AND max_score IS NULL AND pending_count=0)
 OR (submitted_at IS NOT NULL AND max_score IS NOT NULL AND max_score>0 AND
  ((pending_count=0 AND score IS NOT NULL AND score BETWEEN 0 AND max_score)
   OR (pending_count>0 AND score IS NULL AND auto_score IS NOT NULL AND auto_max_score IS NOT NULL AND auto_max_score<=max_score)))
);
ALTER TABLE participants ADD CONSTRAINT participant_pending_score CHECK(pending_count=0 OR score IS NULL);
ALTER TABLE participants ADD CONSTRAINT participant_auto_points CHECK(auto_score>=0 AND auto_max_score>=0 AND auto_score<=auto_max_score);

CREATE TABLE essay_grades(
 session_id text NOT NULL,
 student_id text NOT NULL,
 question_id text NOT NULL REFERENCES questions,
 score numeric(12,4) NOT NULL CHECK(score>=0),
 comment text NOT NULL DEFAULT '' CHECK(char_length(comment)<=4000),
 revision integer NOT NULL DEFAULT 1 CHECK(revision>0),
 teacher_id text NOT NULL REFERENCES users,
 ai_artifact_id text REFERENCES ai_artifacts,
 graded_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(session_id,student_id,question_id),
 FOREIGN KEY(session_id,student_id) REFERENCES participants(session_id,student_id)
);
CREATE FUNCTION protect_essay_grade() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE target_class text;
BEGIN
 SELECT a.class_id INTO target_class FROM test_sessions s
 JOIN assessments a ON a.id=s.assessment_id
 JOIN questions q ON q.assessment_id=a.id
 JOIN users t ON t.id=NEW.teacher_id AND t.school_id=a.school_id
 JOIN users u ON u.id=NEW.student_id AND u.school_id=a.school_id
 WHERE s.id=NEW.session_id AND q.id=NEW.question_id AND q.kind='ESSAY'
 AND a.teacher_id=NEW.teacher_id AND NEW.score<=q.weight;
 IF target_class IS NULL THEN RAISE EXCEPTION 'ESSAY_GRADE_SCOPE'; END IF;
 PERFORM assert_class_writable(target_class,true);
 RETURN NEW;
END $$;
CREATE TRIGGER essay_grade_scope BEFORE INSERT OR UPDATE ON essay_grades FOR EACH ROW EXECUTE FUNCTION protect_essay_grade();

-- A pending teacher decision is an unfinished exam for year closure too.
CREATE OR REPLACE FUNCTION protect_academic_year() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP<>'INSERT' THEN PERFORM assert_year_writable(OLD.id,false); END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 IF NEW.end_date<(now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date THEN NEW.status:='CLOSED';
 ELSIF TG_OP='INSERT' AND NEW.start_date>(now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date THEN NEW.status:='PREPARING'; END IF;
 IF NEW.status='CLOSED' AND TG_OP='UPDATE' AND EXISTS(
  SELECT 1 FROM test_sessions s JOIN assessments a ON a.id=s.assessment_id JOIN classes c ON c.id=a.class_id
  WHERE c.academic_year_id=OLD.id AND s.state IN ('CREATED','WAITING_ROOM','IN_PROGRESS','GRADING')
 ) THEN RAISE EXCEPTION 'YEAR_HAS_OPEN_EXAMS'; END IF;
 RETURN NEW;
END $$;
