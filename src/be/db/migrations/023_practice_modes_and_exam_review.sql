ALTER TABLE test_sessions ADD COLUMN review_released_at timestamptz;
ALTER TABLE quiz_attempts ADD COLUMN mode text NOT NULL DEFAULT 'STUDY' CHECK(mode IN ('STUDY','SELF_TEST'));
CREATE TABLE practice_runs (
 id text PRIMARY KEY,
 delivery_id text NOT NULL REFERENCES quiz_deliveries,
 student_id text NOT NULL REFERENCES users,
 request_id text NOT NULL,
 mode text NOT NULL CHECK(mode IN ('STUDY','SELF_TEST')),
 state text NOT NULL DEFAULT 'ACTIVE' CHECK(state IN ('ACTIVE','ABANDONED','SUBMITTED')),
 attempt_id text UNIQUE REFERENCES quiz_attempts,
 created_at timestamptz NOT NULL DEFAULT now(),
 ended_at timestamptz,
 UNIQUE(student_id,request_id),
 CHECK((state='ACTIVE' AND ended_at IS NULL AND attempt_id IS NULL) OR (state='ABANDONED' AND ended_at IS NOT NULL AND attempt_id IS NULL) OR (state='SUBMITTED' AND ended_at IS NOT NULL AND attempt_id IS NOT NULL))
);
CREATE UNIQUE INDEX practice_runs_one_active ON practice_runs(student_id) WHERE state='ACTIVE';
