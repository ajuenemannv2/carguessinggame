/**
 * Seeds the Supabase database with all cars from datasets/cars_clean.json
 * Uses the service role key for bulk inserts (bypasses RLS)
 * Run: node scripts/seed-database.js
 */

import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');

const SUPABASE_URL = 'https://pcufgvomvaxkafbslafm.supabase.co';
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SERVICE_ROLE_KEY) {
  console.error('ERROR: Set SUPABASE_SERVICE_ROLE_KEY environment variable');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { persistSession: false }
});

const cars = JSON.parse(readFileSync(join(ROOT, 'datasets', 'cars_clean.json'), 'utf-8'));
console.log(`Seeding ${cars.length} cars...`);

// Insert in batches of 50
const BATCH = 50;
let inserted = 0;
let errors = 0;

for (let i = 0; i < cars.length; i += BATCH) {
  const batch = cars.slice(i, i + BATCH);
  const { error } = await supabase.from('cars').upsert(batch, { onConflict: 'id' });
  if (error) {
    console.error(`Batch ${Math.floor(i/BATCH)+1} error:`, error.message);
    errors++;
  } else {
    inserted += batch.length;
    console.log(`Batch ${Math.floor(i/BATCH)+1}: inserted ${batch.length} cars (total: ${inserted})`);
  }
}

console.log(`\nDone. ${inserted} inserted, ${errors} batch errors.`);
