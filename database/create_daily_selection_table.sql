-- Create the daily_selection table
-- This table stores the car selected for each day to ensure consistency across users
CREATE TABLE daily_selection (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    date DATE NOT NULL UNIQUE,
    car_id UUID NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
    brand TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create an index on the date column for efficient date-based queries
CREATE INDEX idx_daily_selection_date ON daily_selection(date);

-- Create an index on car_id for join performance
CREATE INDEX idx_daily_selection_car_id ON daily_selection(car_id);

-- Add RLS (Row Level Security) policy to allow read-only access
ALTER TABLE daily_selection ENABLE ROW LEVEL SECURITY;

-- Create policy to allow anyone to read the daily_selection table
CREATE POLICY "Allow public read-only access" 
ON daily_selection FOR SELECT 
TO public 
USING (true);

-- Create policy to allow service role to insert/update (for the daily car script)
-- Note: This requires service role key, not anon key
CREATE POLICY "Allow service role insert" 
ON daily_selection FOR INSERT 
TO service_role 
WITH CHECK (true);

