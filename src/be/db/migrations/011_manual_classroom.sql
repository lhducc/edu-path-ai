CREATE TABLE quiz_decks (
 id text PRIMARY KEY, school_id text NOT NULL REFERENCES schools,
 teacher_id text NOT NULL REFERENCES users, subject text NOT NULL, grade integer NOT NULL CHECK(grade BETWEEN 6 AND 9),
 title text NOT NULL, intended_use text NOT NULL CHECK(intended_use IN ('PRACTICE','TEST')),
 reviewed boolean NOT NULL DEFAULT false, revision integer NOT NULL DEFAULT 1 CHECK(revision>0),
 questions jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(school_id,subject) REFERENCES subjects(school_id,code)
);
CREATE INDEX quiz_decks_owner ON quiz_decks(teacher_id,subject,grade);
CREATE TABLE quiz_deliveries (
 id text PRIMARY KEY, deck_id text NOT NULL REFERENCES quiz_decks, school_id text NOT NULL REFERENCES schools,
 teacher_id text NOT NULL REFERENCES users, class_id text NOT NULL REFERENCES classes,
 subject text NOT NULL, grade integer NOT NULL, title text NOT NULL, questions jsonb NOT NULL,
 open boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(class_id,school_id) REFERENCES classes(id,school_id)
);
CREATE INDEX quiz_deliveries_class ON quiz_deliveries(class_id,subject,grade);
CREATE TABLE quiz_attempts (
 id text PRIMARY KEY, delivery_id text NOT NULL REFERENCES quiz_deliveries,
 student_id text NOT NULL REFERENCES users, request_id text NOT NULL,
 answers jsonb NOT NULL, score integer NOT NULL CHECK(score>=0), total integer NOT NULL CHECK(total>0),
 submitted_at timestamptz NOT NULL DEFAULT now(), UNIQUE(student_id,request_id), CHECK(score<=total)
);
CREATE TABLE classroom_tests (
 id text PRIMARY KEY, school_id text NOT NULL REFERENCES schools, teacher_id text NOT NULL REFERENCES users,
 subject text NOT NULL, grade integer NOT NULL, deck_id text NOT NULL REFERENCES quiz_decks,
 assessment_id text UNIQUE NOT NULL REFERENCES assessments, session_id text UNIQUE NOT NULL REFERENCES test_sessions,
 variant_code text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE test_sessions DROP CONSTRAINT test_sessions_state_check;
ALTER TABLE test_sessions ADD CONSTRAINT test_sessions_state_check CHECK(state IN ('CREATED','WAITING_ROOM','IN_PROGRESS','CLOSED','GRADING','COMPLETED','CANCELLED'));
ALTER TABLE test_sessions DROP CONSTRAINT session_timing;
ALTER TABLE test_sessions ADD CONSTRAINT session_timing CHECK((state IN ('CREATED','WAITING_ROOM','CANCELLED') AND started_at IS NULL AND end_at IS NULL) OR (state IN ('IN_PROGRESS','CLOSED','GRADING','COMPLETED') AND started_at IS NOT NULL AND end_at IS NOT NULL AND end_at>started_at));
CREATE TABLE classroom_roster(test_id text NOT NULL REFERENCES classroom_tests,student_id text NOT NULL REFERENCES users,PRIMARY KEY(test_id,student_id));
ALTER TABLE participants ADD COLUMN last_seen timestamptz NOT NULL DEFAULT now();
ALTER TABLE answers ALTER COLUMN choice DROP NOT NULL;
ALTER TABLE suspicious_events DROP CONSTRAINT suspicious_events_type_check;
ALTER TABLE suspicious_events ADD CONSTRAINT suspicious_events_type_check CHECK(type IN ('TAB_BLUR','WINDOW_FOCUS_LOST','FULLSCREEN_EXIT','PAGE_LEAVE','DISCONNECTED','RECONNECTED','RELOAD','FOCUS_RETURN','FULLSCREEN_RETURN'));
