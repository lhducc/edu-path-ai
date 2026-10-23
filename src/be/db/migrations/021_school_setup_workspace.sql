CREATE TABLE school_setup_metadata (
 school_id text PRIMARY KEY REFERENCES schools,
 value jsonb NOT NULL DEFAULT '{}'::jsonb
);
ALTER TABLE cohorts ADD COLUMN intake_status text NOT NULL DEFAULT 'OPEN' CHECK(intake_status IN ('OPEN','CLOSED'));
ALTER TABLE student_profiles ADD COLUMN profile_details jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE student_profiles ADD COLUMN credentials_issued boolean NOT NULL DEFAULT true;
ALTER TABLE classes ADD COLUMN setup_revision integer NOT NULL DEFAULT 0;
ALTER TABLE classes ADD COLUMN setup_status text NOT NULL DEFAULT 'READY' CHECK(setup_status IN ('DRAFT','READY'));
ALTER TABLE classes ADD COLUMN setup_draft jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE academic_years ADD COLUMN setup_details jsonb NOT NULL DEFAULT '{}'::jsonb;
