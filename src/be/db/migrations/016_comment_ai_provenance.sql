ALTER TABLE teacher_comments ADD COLUMN ai_artifact_id text REFERENCES ai_artifacts(id);
