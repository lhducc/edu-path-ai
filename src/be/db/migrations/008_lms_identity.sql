ALTER TABLE users ADD COLUMN must_change_password boolean NOT NULL DEFAULT false;
ALTER TABLE users ADD COLUMN temporary_password_expires_at timestamptz;
ALTER TABLE users ADD CONSTRAINT temporary_password_state CHECK(must_change_password OR temporary_password_expires_at IS NULL);
CREATE TABLE cohorts (
 id text PRIMARY KEY, school_id text NOT NULL REFERENCES schools, code text NOT NULL CHECK(code ~ '^[a-z][a-z0-9]{1,11}$'),
 name text NOT NULL CHECK(length(name) BETWEEN 2 AND 100), entry_year integer NOT NULL CHECK(entry_year BETWEEN 2000 AND 2200),
 UNIQUE(school_id,code), UNIQUE(id,school_id)
);
CREATE TABLE student_profiles (
 user_id text PRIMARY KEY, school_id text NOT NULL, cohort_id text NOT NULL, student_code text NOT NULL CHECK(student_code ~ '^[a-z0-9]{1,20}$'),
 UNIQUE(school_id,student_code), FOREIGN KEY(user_id,school_id) REFERENCES users(id,school_id), FOREIGN KEY(cohort_id,school_id) REFERENCES cohorts(id,school_id)
);
CREATE TABLE enrollments (
 id text PRIMARY KEY, school_id text NOT NULL, student_id text NOT NULL, class_id text NOT NULL,
 started_at timestamptz NOT NULL DEFAULT now(), ended_at timestamptz, CHECK(ended_at IS NULL OR ended_at>=started_at),
 FOREIGN KEY(student_id,school_id) REFERENCES users(id,school_id), FOREIGN KEY(class_id,school_id) REFERENCES classes(id,school_id)
);
CREATE UNIQUE INDEX current_enrollment ON enrollments(student_id) WHERE ended_at IS NULL;
CREATE INDEX enrollment_history ON enrollments(school_id,student_id,started_at);
-- Legacy assignments are preserved; incompatible multiple-class histories require review instead of guessed enrollment.
INSERT INTO enrollments(id,school_id,student_id,class_id)
 SELECT 'legacy-'||user_id,min(school_id),user_id,min(class_id) FROM assignments WHERE role='STUDENT' GROUP BY user_id HAVING count(DISTINCT class_id)=1;
