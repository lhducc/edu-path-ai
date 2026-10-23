ALTER TABLE classes ADD COLUMN homeroom_teacher_id text;
ALTER TABLE classes ADD CONSTRAINT homeroom_school_scope
 FOREIGN KEY(homeroom_teacher_id,school_id) REFERENCES users(id,school_id);
ALTER TABLE classes ADD CONSTRAINT homeroom_requires_year
 CHECK(homeroom_teacher_id IS NULL OR academic_year_id IS NOT NULL);
CREATE UNIQUE INDEX one_homeroom_per_teacher_year
 ON classes(academic_year_id,homeroom_teacher_id) WHERE homeroom_teacher_id IS NOT NULL;
