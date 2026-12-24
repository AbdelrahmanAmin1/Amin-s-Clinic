-- Normal opening hours. 0 is Sunday, 6 is Saturday.
CREATE TABLE IF NOT EXISTS weekly_hours (
  weekday  INTEGER PRIMARY KEY CHECK (weekday BETWEEN 0 AND 6),
  open     INTEGER NOT NULL CHECK (open IN (0, 1)),
  opens    TEXT NOT NULL,
  closes   TEXT NOT NULL,
  capacity INTEGER NOT NULL CHECK (capacity BETWEEN 1 AND 30)
);

-- Different hours, or a closure, for a range of dates such as Ramadan or a trip.
CREATE TABLE IF NOT EXISTS season (
  id       INTEGER PRIMARY KEY,
  name     TEXT NOT NULL,
  from_day TEXT NOT NULL,
  to_day   TEXT NOT NULL,
  closed   INTEGER NOT NULL DEFAULT 0 CHECK (closed IN (0, 1)),
  opens    TEXT NOT NULL,
  closes   TEXT NOT NULL,
  capacity INTEGER NOT NULL CHECK (capacity BETWEEN 1 AND 30),
  CHECK (from_day <= to_day)
);

-- One evening changed by hand. Wins over both tables above.
CREATE TABLE IF NOT EXISTS evening (
  day      TEXT PRIMARY KEY,
  closed   INTEGER NOT NULL DEFAULT 0 CHECK (closed IN (0, 1)),
  opens    TEXT NOT NULL,
  closes   TEXT NOT NULL,
  capacity INTEGER NOT NULL CHECK (capacity BETWEEN 1 AND 30)
);

CREATE TABLE IF NOT EXISTS booking (
  id         INTEGER PRIMARY KEY,
  code       TEXT NOT NULL UNIQUE,
  day        TEXT NOT NULL,
  turn       INTEGER NOT NULL CHECK (turn > 0),
  name       TEXT,  -- name and phone are erased some time after the visit
  phone      TEXT,
  visit      TEXT NOT NULL CHECK (visit IN ('new', 'follow')),
  source     TEXT NOT NULL CHECK (source IN ('web', 'clinic')),
  status     TEXT NOT NULL CHECK (status IN ('waiting', 'in', 'done', 'absent', 'cancelled')),
  lang       TEXT NOT NULL CHECK (lang IN ('ar', 'en')),
  consent_at TEXT,
  request_id TEXT UNIQUE,
  ended_by   TEXT CHECK (ended_by IN ('patient', 'clinic')),
  created_at TEXT NOT NULL,
  changed_at TEXT NOT NULL
);

-- The rule that matters most: one turn, one person, however close together they press.
CREATE UNIQUE INDEX IF NOT EXISTS one_person_per_turn ON booking (day, turn) WHERE status <> 'cancelled';
-- And one person with the doctor at a time.
CREATE UNIQUE INDEX IF NOT EXISTS one_person_inside ON booking (day) WHERE status = 'in';
CREATE INDEX IF NOT EXISTS booking_by_phone ON booking (phone, day);

CREATE TABLE IF NOT EXISTS setting (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS clinic_session (
  token_hash TEXT PRIMARY KEY,
  expires_at TEXT NOT NULL
);
