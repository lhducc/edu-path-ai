CREATE INDEX login_limits_expiry ON login_limits(reset_at);
CREATE TABLE ai_requests (
 id text PRIMARY KEY,
 user_id text NOT NULL REFERENCES users,
 task text NOT NULL,
 state text NOT NULL CHECK(state IN ('STARTED','FINISHED','ABANDONED')),
 created_at timestamptz NOT NULL DEFAULT now(),
 finished_at timestamptz
);
CREATE UNIQUE INDEX ai_request_active_user ON ai_requests(user_id) WHERE state='STARTED';
CREATE INDEX ai_request_quota ON ai_requests(user_id,task);
-- Preserve the already consumed campaign quota rather than resetting at upgrade.
INSERT INTO ai_requests(id,user_id,task,state,created_at,finished_at)
 SELECT id,user_id,task,'FINISHED',created_at,created_at FROM ai_calls
 WHERE task IN ('LEARNING_EXPLANATION','ASSESSMENT_GENERATION','LEARNING_PATH_PROPOSAL','PARENT_SUMMARY');
