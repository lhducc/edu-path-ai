ALTER TABLE questions ADD COLUMN kind text NOT NULL DEFAULT 'CHOICE' CHECK(kind IN ('CHOICE','TRUE_FALSE','SHORT_ANSWER','MATCHING','ESSAY'));
ALTER TABLE questions ADD COLUMN content jsonb NOT NULL DEFAULT '{}' CHECK(jsonb_typeof(content)='object');
ALTER TABLE questions DROP CONSTRAINT questions_correct_check;
ALTER TABLE questions ADD CONSTRAINT questions_correct_check CHECK(
 jsonb_typeof(choices)='array' AND
 ((kind='CHOICE' AND jsonb_array_length(choices) BETWEEN 2 AND 26 AND correct>=0 AND correct<jsonb_array_length(choices)) OR
  (kind='MATCHING' AND jsonb_array_length(choices) BETWEEN 2 AND 26 AND correct=0) OR
  (kind IN ('TRUE_FALSE','SHORT_ANSWER','ESSAY') AND jsonb_array_length(choices)=0 AND correct=0))
);
ALTER TABLE answers ADD COLUMN response jsonb CHECK(response IS NULL OR jsonb_typeof(response)='object');
ALTER TABLE quiz_attempts ADD COLUMN responses jsonb NOT NULL DEFAULT '{}' CHECK(jsonb_typeof(responses)='object');
ALTER TABLE quiz_attempts ADD COLUMN partial_count integer NOT NULL DEFAULT 0 CHECK(partial_count>=0 AND partial_count<=total);
ALTER TABLE practice_attempts ADD COLUMN responses jsonb NOT NULL DEFAULT '{}' CHECK(jsonb_typeof(responses)='object');
