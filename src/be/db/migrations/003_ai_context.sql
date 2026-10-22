ALTER TABLE ai_calls ADD COLUMN input_hash text NOT NULL DEFAULT '';
ALTER TABLE ai_calls ADD COLUMN request_id text NOT NULL DEFAULT '';
ALTER TABLE ai_artifacts ADD COLUMN entity_ids jsonb NOT NULL DEFAULT '[]';
CREATE INDEX ai_context_cache ON ai_calls(user_id,task,input_hash) WHERE state='SETTLED';
