ALTER TABLE academic_years ADD COLUMN status text NOT NULL DEFAULT 'ACTIVE' CHECK(status IN ('PREPARING','ACTIVE','CLOSED'));
UPDATE academic_years SET status=CASE
 WHEN end_date<(now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date THEN 'CLOSED'
 WHEN start_date>(now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date THEN 'PREPARING' ELSE 'ACTIVE' END;

CREATE FUNCTION assert_year_writable(year_id text, academic boolean) RETURNS void LANGUAGE plpgsql AS $$
DECLARE y academic_years%ROWTYPE;
BEGIN
 IF year_id IS NULL THEN
  IF academic THEN RAISE EXCEPTION 'YEAR_REQUIRED'; END IF;
  RETURN;
 END IF;
 SELECT * INTO STRICT y FROM academic_years WHERE id=year_id FOR SHARE;
 IF y.status='CLOSED' OR y.end_date<(now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date THEN RAISE EXCEPTION 'YEAR_READ_ONLY'; END IF;
 IF academic AND y.status<>'ACTIVE' THEN RAISE EXCEPTION 'YEAR_NOT_ACTIVE'; END IF;
END $$;
CREATE FUNCTION assert_class_writable(class_id text, academic boolean) RETURNS void LANGUAGE plpgsql AS $$
DECLARE year_id text;
BEGIN
 SELECT academic_year_id INTO STRICT year_id FROM classes WHERE id=class_id;
 PERFORM assert_year_writable(year_id,academic);
END $$;
CREATE FUNCTION protect_academic_year() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP<>'INSERT' THEN PERFORM assert_year_writable(OLD.id,false); END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 IF NEW.end_date<(now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date THEN NEW.status:='CLOSED';
 ELSIF TG_OP='INSERT' AND NEW.start_date>(now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date THEN NEW.status:='PREPARING'; END IF;
 IF NEW.status='CLOSED' AND TG_OP='UPDATE' AND EXISTS(
  SELECT 1 FROM test_sessions s JOIN assessments a ON a.id=s.assessment_id JOIN classes c ON c.id=a.class_id
  WHERE c.academic_year_id=OLD.id AND s.state IN ('CREATED','WAITING_ROOM','IN_PROGRESS')
 ) THEN RAISE EXCEPTION 'YEAR_HAS_OPEN_EXAMS'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER academic_year_write BEFORE INSERT OR UPDATE OR DELETE ON academic_years FOR EACH ROW EXECUTE FUNCTION protect_academic_year();

CREATE FUNCTION protect_year_scoped_write() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE row_value jsonb; prior jsonb; class_id text; academic boolean:=false;
BEGIN
 IF TG_OP='DELETE' THEN row_value:=to_jsonb(OLD); ELSE row_value:=to_jsonb(NEW); END IF;
 IF TG_OP='UPDATE' THEN prior:=to_jsonb(OLD); END IF;
 IF TG_TABLE_NAME='classes' THEN
  IF TG_OP='UPDATE' THEN PERFORM assert_year_writable(OLD.academic_year_id,false); END IF;
  PERFORM assert_year_writable(row_value->>'academic_year_id',false);
 ELSIF TG_TABLE_NAME='enrollments' AND TG_OP='UPDATE' AND row_value->>'ended_at' IS NOT NULL AND prior->>'ended_at' IS NULL AND (prior-'ended_at')=(row_value-'ended_at') THEN
  -- Ending an enrollment preserves history and permits promotion after closure.
  NULL;
 ELSE
  class_id:=row_value->>'class_id';
  IF TG_TABLE_NAME='assignments' AND row_value->>'role' NOT IN ('TEACHER','STUDENT') THEN RETURN COALESCE(NEW,OLD); END IF;
  IF TG_TABLE_NAME='test_sessions' THEN
   -- Deadline grading must finish even if the calendar year just ended.
   IF TG_OP='UPDATE' AND NEW.state<>OLD.state AND NEW.state IN ('CLOSED','GRADING','COMPLETED') THEN RETURN NEW; END IF;
   SELECT a.class_id INTO STRICT class_id FROM assessments a WHERE a.id=row_value->>'assessment_id';
  ELSIF TG_TABLE_NAME='questions' THEN
   SELECT a.class_id INTO STRICT class_id FROM assessments a WHERE a.id=row_value->>'assessment_id';
  ELSIF TG_TABLE_NAME='answers' THEN
   SELECT a.class_id INTO STRICT class_id FROM test_sessions s JOIN assessments a ON a.id=s.assessment_id WHERE s.id=row_value->>'session_id';
  ELSIF TG_TABLE_NAME='quiz_attempts' THEN
   SELECT d.class_id INTO STRICT class_id FROM quiz_deliveries d WHERE d.id=row_value->>'delivery_id';
  END IF;
  academic:=TG_TABLE_NAME IN ('grade_entries','assessments','questions','test_sessions','answers','quiz_deliveries','quiz_attempts');
  PERFORM assert_class_writable(class_id,academic);
  IF TG_OP='UPDATE' AND prior->>'class_id' IS DISTINCT FROM row_value->>'class_id' AND prior->>'class_id' IS NOT NULL THEN PERFORM assert_class_writable(prior->>'class_id',academic); END IF;
 END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 RETURN NEW;
END $$;
DO $$ DECLARE table_name text; BEGIN
 FOREACH table_name IN ARRAY ARRAY['classes','class_subjects','assignments','enrollments','assessments','questions','test_sessions','answers','grade_entries','quiz_deliveries','quiz_attempts'] LOOP
  EXECUTE format('CREATE TRIGGER year_scoped_write BEFORE INSERT OR UPDATE OR DELETE ON %I FOR EACH ROW EXECUTE FUNCTION protect_year_scoped_write()',table_name);
 END LOOP;
END $$;
