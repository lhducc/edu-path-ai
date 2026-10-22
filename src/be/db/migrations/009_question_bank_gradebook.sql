CREATE TABLE bank_items(id text PRIMARY KEY, school_id text NOT NULL REFERENCES schools, teacher_id text NOT NULL, class_id text NOT NULL, subject text NOT NULL, grade integer NOT NULL,
 FOREIGN KEY(teacher_id,school_id) REFERENCES users(id,school_id), FOREIGN KEY(class_id,school_id,grade) REFERENCES classes(id,school_id,grade), FOREIGN KEY(school_id,subject) REFERENCES subjects(school_id,code));
CREATE TABLE bank_versions(id text PRIMARY KEY,item_id text NOT NULL REFERENCES bank_items,revision integer NOT NULL CHECK(revision>0),unit_id text NOT NULL REFERENCES knowledge_units,body jsonb NOT NULL CHECK(body->>'unitId'=unit_id),
 purpose text NOT NULL CHECK(purpose IN ('PRACTICE','TEST')),status text NOT NULL CHECK(status IN ('DRAFT','READY','ARCHIVED')),created_at timestamptz NOT NULL DEFAULT now(),UNIQUE(item_id,revision));
CREATE UNIQUE INDEX one_ready_bank_version ON bank_versions(item_id) WHERE status='READY';
ALTER TABLE questions ADD COLUMN bank_version_id text REFERENCES bank_versions;
CREATE TABLE practice_attempts(id text PRIMARY KEY,school_id text NOT NULL,student_id text NOT NULL,subject text NOT NULL,grade integer NOT NULL CHECK(grade BETWEEN 6 AND 9),
 questions jsonb NOT NULL,answers jsonb,score integer,max_score integer,started_at timestamptz NOT NULL DEFAULT now(),submitted_at timestamptz,
 FOREIGN KEY(student_id,school_id) REFERENCES users(id,school_id),FOREIGN KEY(school_id,subject) REFERENCES subjects(school_id,code),
 CHECK((submitted_at IS NULL AND answers IS NULL AND score IS NULL AND max_score IS NULL) OR (submitted_at IS NOT NULL AND answers IS NOT NULL AND score>=0 AND max_score>0 AND score<=max_score)));
CREATE UNIQUE INDEX one_open_practice ON practice_attempts(student_id,subject,grade) WHERE submitted_at IS NULL;
ALTER TABLE classes ADD CONSTRAINT classes_year_scope UNIQUE(id,school_id,academic_year_id);
CREATE TABLE grade_entries(id text PRIMARY KEY,school_id text NOT NULL,student_id text NOT NULL,teacher_id text NOT NULL,class_id text NOT NULL,subject text NOT NULL,grade integer NOT NULL,
 academic_year_id text NOT NULL,semester integer NOT NULL CHECK(semester IN (1,2)),title text NOT NULL CHECK(length(title) BETWEEN 3 AND 200),score numeric NOT NULL CHECK(score>=0),max_score numeric NOT NULL CHECK(max_score>0 AND score<=max_score),
 session_id text REFERENCES test_sessions,revision integer NOT NULL DEFAULT 1 CHECK(revision>0),published_at timestamptz,created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(session_id,student_id),FOREIGN KEY(student_id,school_id) REFERENCES users(id,school_id),FOREIGN KEY(teacher_id,school_id) REFERENCES users(id,school_id),
 FOREIGN KEY(class_id,school_id,grade) REFERENCES classes(id,school_id,grade),FOREIGN KEY(class_id,school_id,academic_year_id) REFERENCES classes(id,school_id,academic_year_id),FOREIGN KEY(academic_year_id,school_id) REFERENCES academic_years(id,school_id),FOREIGN KEY(school_id,subject) REFERENCES subjects(school_id,code));
CREATE INDEX grade_student_history ON grade_entries(school_id,student_id,academic_year_id,subject);
CREATE TABLE grade_imports(id text PRIMARY KEY,school_id text NOT NULL REFERENCES schools,teacher_id text NOT NULL,checksum text NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),UNIQUE(school_id,teacher_id,checksum),FOREIGN KEY(teacher_id,school_id) REFERENCES users(id,school_id));
