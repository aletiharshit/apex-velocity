BEGIN IMMEDIATE;
CREATE TABLE IF NOT EXISTS times(name TEXT, class TEXT, seconds REAL, stamp INTEGER);
CREATE INDEX IF NOT EXISTS class_time ON times(class,seconds,stamp);
CREATE TABLE IF NOT EXISTS results(
 race TEXT NOT NULL, driver TEXT NOT NULL, circuit TEXT NOT NULL,
 layout TEXT NOT NULL, ruleset TEXT NOT NULL, place INTEGER, seconds REAL,
 laps INTEGER NOT NULL, status TEXT NOT NULL, stamp INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS race_results ON results(race);
COMMIT;
