import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SERVICE_ROLE_KEY;

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

async function setDailyCar() {
  const today = new Date();
  const dateString = today.toISOString().slice(0, 10); // "YYYY-MM-DD"

  // 1. Check if today's car is already set
  const { data: todaySelection } = await supabase
    .from('daily_selection')
    .select('*')
    .eq('date', dateString)
    .single();

  if (todaySelection) {
    console.log('Car already set for today.');
    return;
  }

  // 2. Get yesterday's brand
  const { data: lastSelection } = await supabase
    .from('daily_selection')
    .select('*')
    .order('date', { ascending: false })
    .limit(1)
    .single();
  const lastBrand = lastSelection ? lastSelection.brand : null;

  // 3. Fetch all cars, filter out lastBrand
  const { data: allCars, error: carsError } = await supabase
    .from('cars')
    .select('id, brand, model');
  if (carsError || !allCars || allCars.length === 0) {
    console.error('Could not load cars:', carsError);
    process.exit(1);
  }
  let filteredCars = allCars;
  if (lastBrand) {
    filteredCars = allCars.filter(car => car.brand !== lastBrand);
  }

  // 4. Pick a random car from filtered list
  const randomIndex = Math.floor(Math.random() * filteredCars.length);
  const randomCar = filteredCars[randomIndex];

  // 5. Save today's selection in Supabase
  const { data: insertData, error: insertError } = await supabase.from('daily_selection').insert([
    { date: dateString, car_id: randomCar.id, brand: randomCar.brand }
  ]);

  if (insertError) {
    console.error('Supabase insert error:', insertError);
    process.exit(1);
  } else {
    console.log('Supabase insert result:', insertData);
    console.log(`Set car of the day: ${randomCar.brand} ${randomCar.model}`);
  }
}

setDailyCar(); 