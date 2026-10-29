CREATE TABLE classroom_test_plans (
 id text PRIMARY KEY,
 school_id text NOT NULL REFERENCES schools,
 teacher_id text NOT NULL REFERENCES users,
 subject text NOT NULL,
 grade integer NOT NULL CHECK(grade BETWEEN 1 AND 12),
 config jsonb NOT NULL CHECK(jsonb_typeof(config)='object'),
 variants jsonb NOT NULL CHECK(jsonb_typeof(variants)='array' AND jsonb_array_length(variants)>0),
 source_ids jsonb NOT NULL CHECK(jsonb_typeof(source_ids)='array' AND jsonb_array_length(source_ids)>0),
 created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE classroom_tests ADD COLUMN plan_id text REFERENCES classroom_test_plans;
ALTER TABLE classroom_tests ADD COLUMN round_index integer NOT NULL DEFAULT 1 CHECK(round_index>0);
CREATE INDEX classroom_tests_plan_round ON classroom_tests(plan_id,round_index,created_at,id);
CREATE INDEX classroom_test_plans_owner ON classroom_test_plans(school_id,teacher_id,subject,grade);

CREATE FUNCTION protect_classroom_plan_scope() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW.plan_id IS NOT NULL AND NOT EXISTS(
  SELECT 1 FROM classroom_test_plans p WHERE p.id=NEW.plan_id AND p.school_id=NEW.school_id
  AND p.teacher_id=NEW.teacher_id AND p.subject=NEW.subject AND p.grade=NEW.grade
  AND p.source_ids ? NEW.deck_id
 ) THEN RAISE EXCEPTION 'CLASSROOM_PLAN_SCOPE'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER classroom_plan_scope BEFORE INSERT OR UPDATE ON classroom_tests
 FOR EACH ROW EXECUTE FUNCTION protect_classroom_plan_scope();
