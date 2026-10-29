ALTER TABLE test_sessions DROP CONSTRAINT test_sessions_auto_collect_after_check;
ALTER TABLE test_sessions ADD CONSTRAINT test_sessions_auto_collect_after_check
 CHECK (auto_collect_after>=0);
