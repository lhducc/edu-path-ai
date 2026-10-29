ALTER TABLE test_sessions ADD COLUMN auto_collect_after integer NOT NULL DEFAULT 0 CHECK(auto_collect_after IN (0,3,5));
ALTER TABLE participants ADD COLUMN screen_away boolean NOT NULL DEFAULT false;
ALTER TABLE participants ADD COLUMN screen_departures integer NOT NULL DEFAULT 0 CHECK(screen_departures >= 0);
