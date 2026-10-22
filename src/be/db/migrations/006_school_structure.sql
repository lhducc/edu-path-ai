CREATE TABLE academic_years (
 id text PRIMARY KEY,
 school_id text NOT NULL REFERENCES schools,
 name text NOT NULL,
 start_date date NOT NULL,
 end_date date NOT NULL,
 UNIQUE(school_id,name),
 CHECK(end_date>start_date)
);
CREATE TABLE subjects (
 school_id text NOT NULL REFERENCES schools,
 code text NOT NULL,
 name text NOT NULL,
 PRIMARY KEY(school_id,code)
);
INSERT INTO subjects(school_id,code,name)
SELECT id,'TIN6','Tin học 6' FROM schools;
ALTER TABLE classes DROP CONSTRAINT classes_grade_check;
ALTER TABLE classes ADD CONSTRAINT classes_grade_check CHECK(grade BETWEEN 6 AND 9);
ALTER TABLE classes ADD COLUMN academic_year_id text REFERENCES academic_years;
CREATE UNIQUE INDEX classes_year_name ON classes(school_id,COALESCE(academic_year_id,''),name);
