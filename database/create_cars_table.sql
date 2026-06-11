-- Cars table for Wheels of Fortune guessing game
-- Run this first, then run database/seed_cars.sql

DROP TABLE IF EXISTS daily_selection;
DROP TABLE IF EXISTS cars;

CREATE TABLE cars (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand             TEXT NOT NULL,
  model             TEXT NOT NULL,
  country           TEXT NOT NULL,
  generation        TEXT,              -- C1, C2, E30, 992, Mk1 etc. (shown on win screen)
  cylinders         TEXT,              -- 4, 6, 8, 10, 12, Rotary, 0 (electric)
  engine_position   TEXT,              -- Front | Mid | Rear
  drivetrain        TEXT,              -- FF | FR | MR | RR | AWD  (enthusiast)
  drivetrain_simple TEXT,              -- FWD | RWD | AWD            (simplified)
  zero_to_sixty     NUMERIC(4,1),      -- 0-60 mph in seconds
  body_style        TEXT,
  car_class         TEXT,
  from_year         INTEGER,
  to_year           INTEGER,
  image_url         TEXT,
  description       TEXT,
  created_at        TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_cars_brand   ON cars (brand);
CREATE INDEX idx_cars_country ON cars (country);

-- Daily selection: one car per day
CREATE TABLE daily_selection (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date       DATE UNIQUE NOT NULL,
  car_id     UUID NOT NULL REFERENCES cars (id),
  brand      TEXT,        -- cached for "no same brand two days in a row" check
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_daily_date ON daily_selection (date);

-- Row Level Security: public read-only
ALTER TABLE cars ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read cars" ON cars FOR SELECT USING (true);

ALTER TABLE daily_selection ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read daily" ON daily_selection FOR SELECT USING (true);
