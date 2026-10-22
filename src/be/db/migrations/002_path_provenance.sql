ALTER TABLE learning_paths ADD COLUMN proposed_artifact_id text REFERENCES ai_artifacts;
ALTER TABLE knowledge_versions ADD COLUMN processing_updated_at timestamptz;
