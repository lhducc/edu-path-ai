CREATE TABLE session_admissions (
 session_id text NOT NULL REFERENCES test_sessions(id),
 student_id text NOT NULL REFERENCES users(id),
 status text NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','APPROVED','REJECTED')),
 requested_at timestamptz NOT NULL DEFAULT now(),
 decided_at timestamptz,
 decided_by text REFERENCES users(id),
 PRIMARY KEY(session_id,student_id),
 CHECK ((status='PENDING' AND decided_at IS NULL AND decided_by IS NULL) OR
        (status<>'PENDING' AND decided_at IS NOT NULL AND decided_by IS NOT NULL))
);
CREATE FUNCTION protect_admission_year() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE class_id text;
BEGIN
 SELECT a.class_id INTO STRICT class_id FROM test_sessions s JOIN assessments a ON a.id=s.assessment_id WHERE s.id=NEW.session_id;
 PERFORM assert_class_writable(class_id,true);
 RETURN NEW;
END $$;
CREATE TRIGGER admission_year_write BEFORE INSERT OR UPDATE ON session_admissions FOR EACH ROW EXECUTE FUNCTION protect_admission_year();
