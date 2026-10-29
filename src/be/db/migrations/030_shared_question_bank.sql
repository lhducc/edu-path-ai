-- Preserve historical versions; purpose no longer restricts question reuse.
ALTER TABLE bank_versions DROP CONSTRAINT bank_versions_purpose_check;
ALTER TABLE bank_versions ADD CONSTRAINT bank_versions_purpose_check
 CHECK (purpose IN ('PRACTICE','TEST','SHARED'));
ALTER TABLE bank_versions ALTER COLUMN purpose SET DEFAULT 'SHARED';
