-- The ceiling controls admission. Already-incurred provider charges must still
-- be recorded honestly when they exceed it, with new requests paused.
ALTER TABLE ai_budget DROP CONSTRAINT ai_budget_check;
ALTER TABLE ai_budget ADD COLUMN paused boolean NOT NULL DEFAULT false;
