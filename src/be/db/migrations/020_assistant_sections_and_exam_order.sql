ALTER TABLE assistant_turns ADD COLUMN section_id text NOT NULL DEFAULT '';
ALTER TABLE questions ADD COLUMN shuffle_safe boolean NOT NULL DEFAULT false;
ALTER TABLE questions ADD COLUMN group_id text NOT NULL DEFAULT '';
ALTER TABLE classroom_tests ADD COLUMN shuffle_questions boolean NOT NULL DEFAULT false;
ALTER TABLE classroom_tests ADD COLUMN shuffle_choices boolean NOT NULL DEFAULT false;
CREATE TABLE session_question_orders (
 session_id text NOT NULL REFERENCES test_sessions,
 student_id text NOT NULL REFERENCES users,
 questions jsonb NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(session_id,student_id),
 FOREIGN KEY(session_id,student_id) REFERENCES participants(session_id,student_id)
);
