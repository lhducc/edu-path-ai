-- Existing question and answer identities are preserved; bounds follow the actual choices.
ALTER TABLE questions DROP CONSTRAINT questions_correct_check;
ALTER TABLE questions ADD CONSTRAINT questions_correct_check
 CHECK (jsonb_typeof(choices)='array' AND jsonb_array_length(choices) BETWEEN 2 AND 26 AND correct>=0 AND correct<jsonb_array_length(choices));
ALTER TABLE answers DROP CONSTRAINT answers_choice_check;
ALTER TABLE answers ADD CONSTRAINT answers_choice_check CHECK(choice BETWEEN 0 AND 25);
ALTER TABLE questions ADD COLUMN correct_answers jsonb NOT NULL DEFAULT '[]' CHECK(jsonb_typeof(correct_answers)='array');
ALTER TABLE answers ADD COLUMN selected_choices jsonb NOT NULL DEFAULT '[]' CHECK(jsonb_typeof(selected_choices)='array');
ALTER TABLE quiz_attempts ADD COLUMN selections jsonb NOT NULL DEFAULT '{}' CHECK(jsonb_typeof(selections)='object');
ALTER TABLE practice_attempts ADD COLUMN selections jsonb NOT NULL DEFAULT '{}' CHECK(jsonb_typeof(selections)='object');
