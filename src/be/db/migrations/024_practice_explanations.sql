ALTER TABLE practice_runs ADD COLUMN explanations jsonb NOT NULL DEFAULT '{}' CHECK(jsonb_typeof(explanations)='object');
CREATE TABLE practice_explanation_cache (
 school_id text NOT NULL REFERENCES schools,
 cache_key text NOT NULL,
 state text NOT NULL CHECK(state IN ('GENERATING','READY','FAILED')),
 owner_token text NOT NULL,
 explanation text,
 expires_at timestamptz NOT NULL,
 updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(school_id,cache_key),
 CHECK((state='READY' AND explanation IS NOT NULL AND length(trim(explanation)) BETWEEN 1 AND 4000) OR (state<>'READY' AND explanation IS NULL))
);
