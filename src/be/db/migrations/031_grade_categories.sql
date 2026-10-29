-- Older grades remain unclassified until a teacher explicitly reviews them.
ALTER TABLE grade_entries ADD COLUMN category text
 CHECK (category IN ('REGULAR','MIDTERM','FINAL'));
