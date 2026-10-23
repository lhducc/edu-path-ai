CREATE TABLE assistant_turns (
 id text PRIMARY KEY, user_id text NOT NULL REFERENCES users,
 school_id text NOT NULL REFERENCES schools, subject text NOT NULL, grade integer NOT NULL,
 lesson_id text NOT NULL REFERENCES lessons, conversation_id text NOT NULL,
 delivery_id text NOT NULL DEFAULT '', question_id text NOT NULL DEFAULT '',
 message text NOT NULL CHECK(octet_length(message)<=1500), answer text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX assistant_turn_context ON assistant_turns(user_id,school_id,subject,grade,lesson_id,conversation_id,created_at);
