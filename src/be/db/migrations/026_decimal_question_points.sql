ALTER TABLE questions ALTER COLUMN weight TYPE numeric(12,4);
ALTER TABLE questions DROP CONSTRAINT questions_weight_check;
ALTER TABLE questions ADD CONSTRAINT questions_weight_check CHECK(weight > 0 AND weight <= 100);
ALTER TABLE participants ALTER COLUMN score TYPE numeric(12,4), ALTER COLUMN max_score TYPE numeric(12,4);
ALTER TABLE mastery_evidence ALTER COLUMN earned TYPE numeric(12,4), ALTER COLUMN possible TYPE numeric(12,4);
ALTER TABLE practice_attempts ALTER COLUMN score TYPE numeric(12,4), ALTER COLUMN max_score TYPE numeric(12,4);
ALTER TABLE quiz_decks ADD COLUMN scoring_mode text NOT NULL DEFAULT 'WEIGHTED' CHECK(scoring_mode IN ('WEIGHTED','POINTS_10'));
