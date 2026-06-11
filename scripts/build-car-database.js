/**
 * Parses datasets/cars.csv + datasets/cars_supplement.json and outputs:
 *   - datasets/cars_clean.json   (full parsed records)
 *   - database/seed_cars.sql     (INSERT statements for Supabase)
 *
 * Run: node scripts/build-car-database.js
 */

import { readFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');

// ---------------------------------------------------------------------------
// ENTHUSIAST FILTER
// Only keep cars that belong in an enthusiast guessing game.
// ---------------------------------------------------------------------------
const KEEP_CLASSES = new Set([
  'Supercar', 'Hypercar', 'Sports', 'Coupe', 'Hot Hatch', 'Rally',
  'Sports Sedan', 'Exotic', 'GT', 'Muscle', 'Classic', 'Roadster',
  'Luxury',  // keep — many are performance GT cars (Bentley, etc.)
]);

// Manually allow specific models that fall into boring classes but are iconic
const MANUAL_ALLOW = [
  'corvette', 'viper', 'gt-r', 'skyline', 'lancer evolution', 'impreza wrx',
  'civic type r', 'focus rs', 'megane rs', 'golf gti', 'golf r',
  '4c', 'mx-5', 'miata', 'rx-7', 'rx7', 'supra', 'mr2',
  'caterham', 'ktm xbow', 'ariel atom', 'clio v6', 'holden special vehicles',
  'mustang', 'camaro', 'challenger', 'charger', 'ats-v', 'cts-v', 'ct5-v',
  'alpine a110', 'lancia delta hf', 'lancia stratos',
  'urus', 'purosangue', 'x5 m', 'x6 m', 'cayenne turbo',
  'trackhawk', 'macan turbo', 'sq5', 'sq7', 'sq8', 'rs q8',
  'ford bronco', // iconic
];

// Explicitly reject models/classes even if they pass class filter
const MANUAL_REJECT = [
  'cygnet',        // Aston Martin Cygnet = rebadged Toyota iQ
  'astro',         // Chevrolet Astro van
  'tourneo',       // Ford Tourneo van
  'grand cmax',    // Ford Grand C-MAX
  'smax',          // Ford S-MAX
  'mondeo',        // family sedan
  'fiesta',        // economy hatch
  'escort',        // economy hatch
  'insight',       // Honda Insight hybrid economy
  'panda',         // Fiat Panda
  'atos',          // Hyundai Atos city car
  'i10', 'i20', 'i30', 'ioniq', 'bayon', // Hyundai economy
  'venga', 'rondo', 'stonic', 'xceed',    // Kia economy
  'a1', 'a2',      // Audi economy
  'captiva',       // Chevrolet/Holden Captiva crossover
  'envoy',         // GMC Envoy SUV
  'aspen',         // Chrysler Aspen SUV
  'commander',     // Jeep Commander
  'renegade',      // Jeep Renegade
  'freelander',    // Land Rover Freelander
  'discovery',     // Land Rover Discovery (base)
  'pt cruiser',    // Chrysler PT Cruiser
  'avenger',       // Dodge Avenger
  'journey',       // Dodge Journey
  '300c touring',  // Chrysler 300C Touring wagon
];

function isEnthusiast(car) {
  const model = car.model.toLowerCase();
  const carClass = (car.car_class || '').toLowerCase();
  const bodyStyle = (car.body_style || '').toLowerCase();

  // Hard reject (check before anything else)
  if (MANUAL_REJECT.some(r => model.includes(r))) return false;
  if (bodyStyle.includes('van') || bodyStyle.includes('truck') || bodyStyle.includes('pickup')) return false;
  // Reject non-iconic SUVs even if they hit MANUAL_ALLOW below
  const isSuv = bodyStyle.includes('suv') || bodyStyle.includes('utility');
  const isIconicSuv = ['urus', 'purosangue', 'trackhawk'].some(s => model.includes(s));
  if (isSuv && !isIconicSuv) return false;

  // Hard allow
  if (MANUAL_ALLOW.some(a => model.includes(a))) return true;

  // Class-based filter
  if (KEEP_CLASSES.has(car.car_class)) return true;

  // Reject plain SUVs and economy
  if (['Medium SUV','Large SUV','Small','Medium','Large'].includes(car.car_class)) return false;

  // "Other" — keep only if it looks sporty (coupe, roadster, convertible body style)
  // But reject SUVs that slipped through as "Other"
  if (car.car_class === 'Other') {
    if (bodyStyle.includes('suv') || bodyStyle.includes('utility')) return false;
    if (bodyStyle.includes('coupe') || bodyStyle.includes('roadster') ||
        bodyStyle.includes('convertible') || bodyStyle.includes('spider') ||
        bodyStyle.includes('targa')) return true;
    return false;
  }

  return true;
}

// ---------------------------------------------------------------------------
// GENERATION lookup — model_fragment (lowercase) -> generation code
// Used to tag cars with their generation identifier
// ---------------------------------------------------------------------------
const GENERATION_MAP = [
  // Chevrolet Corvette
  { brand: 'chevrolet', fragment: 'corvette c1',   gen: 'C1', from: 1953, to: 1962 },
  { brand: 'chevrolet', fragment: 'corvette c2',   gen: 'C2', from: 1963, to: 1967 },
  { brand: 'chevrolet', fragment: 'corvette c3',   gen: 'C3', from: 1968, to: 1982 },
  { brand: 'chevrolet', fragment: 'corvette c4',   gen: 'C4', from: 1984, to: 1996 },
  { brand: 'chevrolet', fragment: 'corvette c5',   gen: 'C5', from: 1997, to: 2004 },
  { brand: 'chevrolet', fragment: 'corvette c6',   gen: 'C6', from: 2005, to: 2013 },
  { brand: 'chevrolet', fragment: 'corvette c7',   gen: 'C7', from: 2014, to: 2019 },
  { brand: 'chevrolet', fragment: 'corvette c8',   gen: 'C8', from: 2020, to: null },
  { brand: 'chevrolet', fragment: 'corvette stingray c7', gen: 'C7', from: 2014, to: 2019 },
  { brand: 'chevrolet', fragment: 'corvette zr1',  gen: 'C4/C7', from: 1990, to: 2019 },

  // Porsche 911 by internal code
  { brand: 'porsche', fragment: '911 carrera', gen: '992', from: 2019, to: null },
  { brand: 'porsche', fragment: '911 gt3',     gen: '992', from: 1999, to: null },
  { brand: 'porsche', fragment: '918',         gen: '918', from: 2013, to: 2015 },
  { brand: 'porsche', fragment: 'cayman gt4',  gen: '982', from: 2015, to: null },

  // BMW M3
  { brand: 'bmw', fragment: 'm3 coupe e30', gen: 'E30', from: 1986, to: 1991 },
  { brand: 'bmw', fragment: 'm3 csl e46',   gen: 'E46', from: 2003, to: 2006 },
  { brand: 'bmw', fragment: 'm3 coupe e92', gen: 'E92', from: 2007, to: 2013 },
  { brand: 'bmw', fragment: 'm3 gts e92',   gen: 'E92', from: 2010, to: 2013 },
  { brand: 'bmw', fragment: 'm3 e46',       gen: 'E46', from: 2000, to: 2006 },
  { brand: 'bmw', fragment: 'm5 e39',       gen: 'E39', from: 1998, to: 2003 },
  { brand: 'bmw', fragment: 'm5 touring e61', gen: 'E61', from: 2007, to: 2010 },

  // Ferrari generations
  { brand: 'ferrari', fragment: '250 gto',    gen: '250 GTO', from: 1962, to: 1964 },
  { brand: 'ferrari', fragment: '308',        gen: '308',     from: 1975, to: 1985 },
  { brand: 'ferrari', fragment: '328',        gen: '328',     from: 1985, to: 1989 },
  { brand: 'ferrari', fragment: '348',        gen: '348',     from: 1989, to: 1995 },
  { brand: 'ferrari', fragment: 'f355',       gen: 'F355',    from: 1994, to: 1999 },
  { brand: 'ferrari', fragment: '360',        gen: '360',     from: 1999, to: 2005 },
  { brand: 'ferrari', fragment: 'f430',       gen: 'F430',    from: 2004, to: 2009 },
  { brand: 'ferrari', fragment: '458',        gen: '458',     from: 2009, to: 2015 },
  { brand: 'ferrari', fragment: '488',        gen: '488',     from: 2015, to: 2019 },
  { brand: 'ferrari', fragment: 'f8',         gen: 'F8',      from: 2019, to: 2024 },
  { brand: 'ferrari', fragment: 'f40',        gen: 'F40',     from: 1987, to: 1992 },
  { brand: 'ferrari', fragment: 'f50',        gen: 'F50',     from: 1995, to: 1997 },
  { brand: 'ferrari', fragment: 'enzo',       gen: 'Enzo',    from: 2002, to: 2004 },
  { brand: 'ferrari', fragment: 'laferrari',  gen: 'LaFerrari', from: 2013, to: 2016 },
  { brand: 'ferrari', fragment: '550',        gen: '550',     from: 1996, to: 2001 },
  { brand: 'ferrari', fragment: '575',        gen: '575M',    from: 2002, to: 2006 },
  { brand: 'ferrari', fragment: '599',        gen: '599',     from: 2006, to: 2012 },
  { brand: 'ferrari', fragment: 'testarossa', gen: 'Testarossa', from: 1984, to: 1991 },
  { brand: 'ferrari', fragment: '512',        gen: '512 TR',  from: 1991, to: 1994 },

  // Lamborghini
  { brand: 'lamborghini', fragment: 'gallardo', gen: 'Gallardo', from: 2003, to: 2013 },
  { brand: 'lamborghini', fragment: 'huracan',  gen: 'Huracán', from: 2014, to: null },
  { brand: 'lamborghini', fragment: 'murcielago', gen: 'Murciélago', from: 2001, to: 2010 },
  { brand: 'lamborghini', fragment: 'aventador', gen: 'Aventador', from: 2011, to: 2022 },
  { brand: 'lamborghini', fragment: 'countach',  gen: 'Countach', from: 1974, to: 1990 },
  { brand: 'lamborghini', fragment: 'diablo',    gen: 'Diablo',   from: 1990, to: 2001 },

  // Porsche 911 (CSV entries likely don't exist but keeping for supplement)
  // Acura NSX
  { brand: 'acura', fragment: 'nsx', gen: 'NA1/NC1', from: 1991, to: null },

  // Ford Mustang
  { brand: 'ford', fragment: 'mustang gt 350 shelby', gen: 'S197', from: 1964, to: 1970 },
  { brand: 'ford', fragment: 'mustang shelby gt350',  gen: 'S550', from: 2015, to: 2020 },
  { brand: 'ford', fragment: 'mustang shelby gt500',  gen: 'S197', from: 1967, to: null },

  // Audi RS cars
  { brand: 'audi', fragment: 'rs4 avant b8', gen: 'B8',  from: 2007, to: 2012 },
  { brand: 'audi', fragment: 'rs4 avant b9', gen: 'B9',  from: 2017, to: null },
  { brand: 'audi', fragment: '80 avant rs2',  gen: 'B4',  from: 1994, to: 1995 },

  // Dodge Viper generations
  { brand: 'dodge', fragment: 'viper', gen: 'Gen V', from: 2013, to: 2017 },

  // Toyota Supra
  { brand: 'toyota', fragment: 'supra', gen: 'A90', from: 2019, to: null },

  // Nissan GT-R
  { brand: 'nissan', fragment: 'gt-r',            gen: 'R35',   from: 2007, to: null },
  { brand: 'nissan', fragment: 'skyline gt-r r34', gen: 'R34',   from: 1999, to: 2002 },
];

function lookupGeneration(brand, model) {
  const b = brand.toLowerCase();
  const m = model.toLowerCase();
  // Most specific match first (longest fragment)
  const sorted = [...GENERATION_MAP].sort((a, b) => b.fragment.length - a.fragment.length);
  for (const entry of sorted) {
    if (b.includes(entry.brand) && m.includes(entry.fragment)) {
      return { generation: entry.gen, from_year: entry.from, to_year: entry.to };
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// YEAR CORRECTIONS — fix the CSV's wrong to_year values
// Key: "brand|model_fragment" -> correct { from_year, to_year }
// ---------------------------------------------------------------------------
const YEAR_FIXES = {
  'chevrolet|corvette c1 roadster':    { from_year: 1953, to_year: 1962 },
  'chevrolet|corvette c1 roadster v8': { from_year: 1955, to_year: 1962 },
  'chevrolet|corvette c5 convertible': { from_year: 1998, to_year: 2004 },
  'chevrolet|corvette c5 coupe':       { from_year: 1997, to_year: 2004 },
  'chevrolet|corvette c5 z06':         { from_year: 2001, to_year: 2004 },
  'chevrolet|corvette stingray c7':    { from_year: 2014, to_year: 2019 },
  'chevrolet|corvette convertible':    { from_year: 1963, to_year: 1967 },
  'chevrolet|corvette coupe':          { from_year: 1963, to_year: 1967 },
  'chevrolet|corvette z06':            { from_year: 2006, to_year: 2013 },
  'chevrolet|corvette zr1':            { from_year: 2008, to_year: 2013 },
  'ferrari|f40':                       { from_year: 1987, to_year: 1992 },
  'ferrari|f50':                       { from_year: 1995, to_year: 1997 },
  'ferrari|enzo':                      { from_year: 2002, to_year: 2004 },
  'ferrari|laferrari':                 { from_year: 2013, to_year: 2016 },
  'ferrari|testarossa':                { from_year: 1984, to_year: 1991 },
  'ferrari|348 tb':                    { from_year: 1989, to_year: 1994 },
  'ferrari|348 spider':                { from_year: 1993, to_year: 1995 },
  'ferrari|f355':                      { from_year: 1994, to_year: 1999 },
  'ferrari|360 modena':                { from_year: 1999, to_year: 2005 },
  'ferrari|458 italia':                { from_year: 2009, to_year: 2015 },
  'ferrari|458 speciale':              { from_year: 2013, to_year: 2015 },
  'ferrari|488 gtb':                   { from_year: 2015, to_year: 2019 },
  'ferrari|550 maranello':             { from_year: 1996, to_year: 2001 },
  'ferrari|512 tr':                    { from_year: 1991, to_year: 1994 },
  'ferrari|fxx':                       { from_year: 2005, to_year: 2007 },
  'lamborghini|countach':              { from_year: 1974, to_year: 1990 },
  'lamborghini|diablo':                { from_year: 1990, to_year: 2001 },
  'lamborghini|murcielago lp 640':     { from_year: 2006, to_year: 2010 },
  'audi|rs4 avant b8':                 { from_year: 2007, to_year: 2012 },
  'audi|80 avant rs2':                 { from_year: 1994, to_year: 1995 },
  'bmw|m3 coupe e30':                  { from_year: 1986, to_year: 1991 },
  'bmw|m3 csl e46':                    { from_year: 2003, to_year: 2006 },
  'bmw|m3 coupe e92':                  { from_year: 2007, to_year: 2013 },
  'bmw|m5 touring e61':                { from_year: 2007, to_year: 2010 },
  'acura|nsxt':                        { from_year: 2001, to_year: 2005 },
};

function fixYears(brand, model, from_year, to_year) {
  const key = `${brand.toLowerCase().replace(/[^a-z0-9]/g,'')}|${model.toLowerCase()}`;
  for (const [k, v] of Object.entries(YEAR_FIXES)) {
    const [kb, km] = k.split('|');
    if (brand.toLowerCase().replace(/[^a-z0-9]/g,'').includes(kb.replace(/[^a-z0-9]/g,'')) &&
        model.toLowerCase().includes(km)) {
      return v;
    }
  }
  // If to_year is current year (2024/2025) and car is discontinued, trust from_year
  return { from_year, to_year };
}

// ---------------------------------------------------------------------------
// Engine-position + drivetrain overrides
// ---------------------------------------------------------------------------
const ENGINE_OVERRIDES = {
  'acura|nsx':            { engine_position: 'Mid',   drivetrain: 'AWD'  },
  'alfa romeo|4c':        { engine_position: 'Mid',   drivetrain: 'MR'   },
  'audi|r8':              { engine_position: 'Mid',   drivetrain: 'AWD'  },
  'bugatti|veyron':       { engine_position: 'Mid',   drivetrain: 'AWD'  },
  'bugatti|chiron':       { engine_position: 'Mid',   drivetrain: 'AWD'  },
  'bugatti|eb110':        { engine_position: 'Mid',   drivetrain: 'AWD'  },
  'ferrari|458':          { engine_position: 'Mid',   drivetrain: 'MR'   },
  'ferrari|488':          { engine_position: 'Mid',   drivetrain: 'MR'   },
  'ferrari|f8':           { engine_position: 'Mid',   drivetrain: 'MR'   },
  'ferrari|f40':          { engine_position: 'Mid',   drivetrain: 'MR'   },
  'ferrari|f50':          { engine_position: 'Mid',   drivetrain: 'MR'   },
  'ferrari|enzo':         { engine_position: 'Mid',   drivetrain: 'MR'   },
  'ferrari|laferrari':    { engine_position: 'Mid',   drivetrain: 'MR'   },
  'ferrari|360':          { engine_position: 'Mid',   drivetrain: 'MR'   },
  'ferrari|f430':         { engine_position: 'Mid',   drivetrain: 'MR'   },
  'ferrari|348':          { engine_position: 'Mid',   drivetrain: 'MR'   },
  'ferrari|355':          { engine_position: 'Mid',   drivetrain: 'MR'   },
  'ferrari|328':          { engine_position: 'Mid',   drivetrain: 'MR'   },
  'ferrari|308':          { engine_position: 'Mid',   drivetrain: 'MR'   },
  'ferrari|308':          { engine_position: 'Mid',   drivetrain: 'MR'   },
  'ferrari|512':          { engine_position: 'Mid',   drivetrain: 'MR'   },
  'ferrari|testarossa':   { engine_position: 'Mid',   drivetrain: 'MR'   },
  'ferrari|dino':         { engine_position: 'Mid',   drivetrain: 'MR'   },
  'ferrari|sf90':         { engine_position: 'Mid',   drivetrain: 'AWD'  },
  'ferrari|550':          { engine_position: 'Front', drivetrain: 'FR'   },
  'ferrari|575':          { engine_position: 'Front', drivetrain: 'FR'   },
  'ferrari|599':          { engine_position: 'Front', drivetrain: 'FR'   },
  'ferrari|612':          { engine_position: 'Front', drivetrain: 'FR'   },
  'ferrari|812':          { engine_position: 'Front', drivetrain: 'FR'   },
  'ferrari|f12':          { engine_position: 'Front', drivetrain: 'FR'   },
  'ferrari|ff':           { engine_position: 'Front', drivetrain: 'AWD'  },
  'ferrari|gtc4lusso':    { engine_position: 'Front', drivetrain: 'AWD'  },
  'ferrari|250':          { engine_position: 'Front', drivetrain: 'FR'   },
  'ferrari|275':          { engine_position: 'Front', drivetrain: 'FR'   },
  'ferrari|365':          { engine_position: 'Front', drivetrain: 'FR'   },
  'ferrari|456':          { engine_position: 'Front', drivetrain: 'FR'   },
  'ford|gt':              { engine_position: 'Mid',   drivetrain: 'MR'   },
  'ford|gt40':            { engine_position: 'Mid',   drivetrain: 'MR'   },
  'honda|nsx':            { engine_position: 'Mid',   drivetrain: 'MR'   },
  'koenigsegg|agera':     { engine_position: 'Mid',   drivetrain: 'MR'   },
  'koenigsegg|jesko':     { engine_position: 'Mid',   drivetrain: 'MR'   },
  'lamborghini|gallardo': { engine_position: 'Mid',   drivetrain: 'AWD'  },
  'lamborghini|huracan':  { engine_position: 'Mid',   drivetrain: 'AWD'  },
  'lamborghini|murcielago':{ engine_position: 'Mid',  drivetrain: 'AWD'  },
  'lamborghini|aventador':{ engine_position: 'Mid',   drivetrain: 'AWD'  },
  'lamborghini|countach': { engine_position: 'Mid',   drivetrain: 'MR'   },
  'lamborghini|diablo':   { engine_position: 'Mid',   drivetrain: 'MR'   },
  'lamborghini|miura':    { engine_position: 'Mid',   drivetrain: 'MR'   },
  'lotus|elise':          { engine_position: 'Mid',   drivetrain: 'MR'   },
  'lotus|exige':          { engine_position: 'Mid',   drivetrain: 'MR'   },
  'lotus|esprit':         { engine_position: 'Mid',   drivetrain: 'MR'   },
  'lotus|evora':          { engine_position: 'Mid',   drivetrain: 'MR'   },
  'mclaren|f1':           { engine_position: 'Mid',   drivetrain: 'MR'   },
  'mclaren|p1':           { engine_position: 'Mid',   drivetrain: 'MR'   },
  'mclaren|650s':         { engine_position: 'Mid',   drivetrain: 'MR'   },
  'mclaren|720s':         { engine_position: 'Mid',   drivetrain: 'MR'   },
  'mclaren|senna':        { engine_position: 'Mid',   drivetrain: 'MR'   },
  'mclaren|mp4':          { engine_position: 'Mid',   drivetrain: 'MR'   },
  'mclaren|12c':          { engine_position: 'Mid',   drivetrain: 'MR'   },
  'mclaren|570':          { engine_position: 'Mid',   drivetrain: 'MR'   },
  'mclaren|600':          { engine_position: 'Mid',   drivetrain: 'MR'   },
  'pagani|zonda':         { engine_position: 'Mid',   drivetrain: 'MR'   },
  'pagani|huayra':        { engine_position: 'Mid',   drivetrain: 'MR'   },
  'porsche|911':          { engine_position: 'Rear',  drivetrain: 'RR'   },
  'porsche|cayman':       { engine_position: 'Mid',   drivetrain: 'MR'   },
  'porsche|boxster':      { engine_position: 'Mid',   drivetrain: 'MR'   },
  'porsche|918':          { engine_position: 'Mid',   drivetrain: 'AWD'  },
  'toyota|mr2':           { engine_position: 'Mid',   drivetrain: 'MR'   },
  'toyota|supra':         { engine_position: 'Front', drivetrain: 'FR'   },
  'nissan|gt-r':          { engine_position: 'Front', drivetrain: 'AWD'  },
  'nissan|skyline':       { engine_position: 'Front', drivetrain: 'AWD'  },
  'mazda|rx-7':           { engine_position: 'Front', drivetrain: 'FR'   },
  'mazda|rx7':            { engine_position: 'Front', drivetrain: 'FR'   },
  'rimac|nevera':         { engine_position: 'Mid',   drivetrain: 'AWD'  },
  'volkswagen|beetle':    { engine_position: 'Rear',  drivetrain: 'RR'   },
  'smart|fortwo':         { engine_position: 'Rear',  drivetrain: 'RR'   },
};

function lookupOverride(brand, model) {
  const b = brand.toLowerCase().replace(/[^a-z0-9]/g, ' ').trim();
  const m = model.toLowerCase().replace(/[^a-z0-9]/g, ' ').trim();
  for (const [key, val] of Object.entries(ENGINE_OVERRIDES)) {
    const [kb, km] = key.split('|');
    if (b.includes(kb) && m.includes(km)) return val;
  }
  return null;
}

function deriveDrivetrain(driveType, brand, model) {
  const override = lookupOverride(brand, model);
  if (override) return override;
  const d = (driveType || '').toLowerCase();
  if (d.includes('all wheel') || d.includes('awd') || d.includes('four wheel') || d.includes('4wd')) {
    return { engine_position: 'Front', drivetrain: 'AWD' };
  }
  if (d.includes('front wheel') || d.includes('fwd')) {
    return { engine_position: 'Front', drivetrain: 'FF' };
  }
  if (d.includes('rear wheel') || d.includes('rwd')) {
    return { engine_position: 'Front', drivetrain: 'FR' };
  }
  return null;
}

function simplifyDrivetrain(dt) {
  if (!dt) return null;
  if (dt === 'AWD') return 'AWD';
  if (dt === 'FF') return 'FWD';
  if (['FR', 'MR', 'RR'].includes(dt)) return 'RWD';
  return dt;
}

// ---------------------------------------------------------------------------
// CAR CLASS normalization for the 6-indicator system
// ---------------------------------------------------------------------------
function normalizeClass(raw, brand, model) {
  const m = model.toLowerCase();
  const c = (raw || '').toLowerCase();
  if (c.includes('hypercar') || m.includes('laferrari') || m.includes('chiron') ||
      m.includes('veyron') || m.includes('p1') || m.includes('918') ||
      m.includes('nevera') || m.includes('jesko')) return 'Hypercar';
  if (c.includes('supercar') || c.includes('exotic')) return 'Supercar';
  if (m.includes('gti') || m.includes('golf r') || m.includes('type r') ||
      m.includes('focus rs') || m.includes('megane rs') || m.includes('clio v6') ||
      m.includes('a45') || m.includes('rs3')) return 'Hot Hatch';
  if (m.includes('evolution') || m.includes('wrx') || m.includes('rally')) return 'Rally';
  if (m.includes('mustang') || m.includes('camaro') || m.includes('challenger') ||
      m.includes('charger') || m.includes('firebird') || m.includes('trans am')) return 'Muscle';
  if (c === 'luxury') return 'GT';
  if (c === 'coupe') return 'Sports';
  // Reclassify "Other" coupes/roadsters/convertibles properly
  if (c === 'other' || !raw) {
    const bs = (brand + ' ' + model).toLowerCase();
    if (bs.includes('z1') || bs.includes('z3') || bs.includes('z4') || bs.includes('z8') ||
        bs.includes('507') || bs.includes('m4') || bs.includes('1 series coupe') ||
        bs.includes('4 series') || bs.includes('6 series') || bs.includes('8 series')) return 'GT';
    if (bs.includes('cadillac') || bs.includes('fiat 124') || bs.includes('ktm') ||
        bs.includes('lexus lc') || bs.includes('lexus sc') || bs.includes('caterham')) return 'Sports';
    return 'GT';
  }
  return raw || 'Sports';
}

// ---------------------------------------------------------------------------
// Parsers
// ---------------------------------------------------------------------------
function parseCylinders(raw) {
  if (!raw) return null;
  if (raw.toLowerCase().includes('rotary') || raw.toLowerCase().includes('wankel')) return 'Rotary';
  if (raw.toLowerCase().startsWith('e')) return 0; // electric
  const match = raw.match(/(\d+)/);
  return match ? parseInt(match[1], 10) : null;
}

function parseZeroToSixty(raw) {
  if (!raw) return null;
  const match = raw.match(/([\d.]+)\s*s/i);
  return match ? parseFloat(match[1]) : null;
}

function parseFirstImage(raw) {
  if (!raw) return null;
  return raw.split(',').map(u => u.trim()).find(u => u.startsWith('http')) || null;
}

function cleanBrand(raw) {
  const map = {
    'alfaromeo': 'Alfa Romeo', 'astonmartin': 'Aston Martin',
    'landrover': 'Land Rover', 'rollsroyce': 'Rolls-Royce',
    'mercedesbenz': 'Mercedes-Benz',
  };
  const key = raw.toLowerCase().replace(/[^a-z]/g, '');
  return map[key] || raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
}

function cleanModel(brand, model) {
  const b = brand.toUpperCase();
  let m = model.toUpperCase();
  if (m.startsWith(b + ' ')) m = m.slice(b.length + 1);
  const brandClean = b.replace(/[^A-Z0-9]/g, '');
  if (m.startsWith(brandClean + ' ')) m = m.slice(brandClean.length + 1);
  return m.split(' ').map(w => w.charAt(0) + w.slice(1).toLowerCase()).join(' ');
}

// ---------------------------------------------------------------------------
// Minimal CSV parser
// ---------------------------------------------------------------------------
function parseCSV(text) {
  const lines = text.split('\n');
  const headers = splitCSVLine(lines[0]);
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const values = splitCSVLine(line);
    if (values.length < headers.length - 5) continue;
    const row = {};
    headers.forEach((h, idx) => { row[h.trim()] = (values[idx] || '').trim(); });
    rows.push(row);
  }
  return rows;
}

function splitCSVLine(line) {
  const result = [];
  let inQuote = false, cur = '';
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuote && line[i + 1] === '"') { cur += '"'; i++; }
      else inQuote = !inQuote;
    } else if (ch === ',' && !inQuote) { result.push(cur); cur = ''; }
    else cur += ch;
  }
  result.push(cur);
  return result;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
console.log('Reading CSV...');
const csvText = readFileSync(join(ROOT, 'datasets', 'cars.csv'), 'utf-8');
const rawRows = parseCSV(csvText);
console.log(`Parsed ${rawRows.length} raw rows`);

const cleaned = [];
const seen = new Set();
let filteredOut = 0;

for (const row of rawRows) {
  const brand = cleanBrand(row['brand'] || '');
  const model = cleanModel(brand, row['model'] || '');
  const country = (row['Country'] || '').trim();
  const cylinders = parseCylinders(row['cylinders']);
  const zero_to_sixty = parseZeroToSixty(row['acceleration']);
  const image_url = parseFirstImage(row['image_urls']);
  const description = (row['description'] || '').replace(/"/g, "'").trim();
  const body_style = (row['body_style'] || '').trim();
  const drive_type = row['drive_type'] || row['Drivetrain'] || '';
  const raw_class = (row['Class'] || '').trim();

  let { from_year, to_year } = fixYears(brand, model,
    parseInt(row['from_year'], 10) || null,
    parseInt(row['to_year'], 10) || null
  );

  // Get generation
  const genData = lookupGeneration(brand, model);
  const generation = genData ? genData.gen : null;
  // Use generation years if more accurate
  if (genData) {
    from_year = genData.from_year || from_year;
    to_year = genData.to_year !== undefined ? genData.to_year : to_year;
  }

  const car_class = normalizeClass(raw_class, brand, model);

  const testCar = { model, car_class, body_style: body_style.toLowerCase() };
  if (!isEnthusiast(testCar)) { filteredOut++; continue; }

  if (!brand || !model || !country || !cylinders || !zero_to_sixty || !image_url) continue;

  const dt = deriveDrivetrain(drive_type, brand, model);
  if (!dt) continue;

  const key = `${brand}|${model}|${from_year}`;
  if (seen.has(key)) continue;
  seen.add(key);

  cleaned.push({
    brand, model, country, generation,
    cylinders, engine_position: dt.engine_position,
    drivetrain: dt.drivetrain, drivetrain_simple: simplifyDrivetrain(dt.drivetrain),
    zero_to_sixty, body_style, car_class,
    from_year, to_year,
    image_url, description,
  });
}

console.log(`Filtered out (non-enthusiast): ${filteredOut}`);

// ---------------------------------------------------------------------------
// Merge supplement
// ---------------------------------------------------------------------------
const supplement = [
  ...JSON.parse(readFileSync(join(ROOT, 'datasets', 'cars_supplement.json'), 'utf-8')),
  ...JSON.parse(readFileSync(join(ROOT, 'datasets', 'cars_supplement2.json'), 'utf-8')),
];
let supplementAdded = 0;
for (const car of supplement) {
  // Apply generation lookup to supplement cars too
  const genData = lookupGeneration(car.brand, car.model);
  if (genData && !car.generation) car.generation = genData.gen;

  // Apply year fixes
  const { from_year, to_year } = fixYears(car.brand, car.model, car.from_year, car.to_year);
  car.from_year = from_year;
  car.to_year = to_year;

  // Normalize class
  car.car_class = normalizeClass(car.car_class, car.brand, car.model);

  const key = `${car.brand}|${car.model}|${car.from_year}`;
  if (!seen.has(key)) {
    seen.add(key);
    cleaned.push(car);
    supplementAdded++;
  }
}
console.log(`Supplement added: ${supplementAdded} cars`);
console.log(`Total clean cars: ${cleaned.length}`);

// ---------------------------------------------------------------------------
// Write JSON
// ---------------------------------------------------------------------------
writeFileSync(join(ROOT, 'datasets', 'cars_clean.json'), JSON.stringify(cleaned, null, 2), 'utf-8');
console.log('Written: datasets/cars_clean.json');

// ---------------------------------------------------------------------------
// Write SQL
// ---------------------------------------------------------------------------
function sqlStr(val) {
  if (val === null || val === undefined) return 'NULL';
  // Normalize unicode smart quotes/apostrophes to ASCII, then escape
  const normalized = String(val)
    .replace(/[‘’‚‛′ʼ]/g, "'")
    .replace(/[“”„‟]/g, '"');
  return `'${normalized.replace(/'/g, "''")}'`;
}

const COLS = 'brand,model,country,generation,cylinders,engine_position,drivetrain,drivetrain_simple,zero_to_sixty,body_style,car_class,from_year,to_year,image_url,description';

const sqlRows = cleaned.map(c => {
  const vals = [
    sqlStr(c.brand), sqlStr(c.model), sqlStr(c.country), sqlStr(c.generation),
    c.cylinders !== null && c.cylinders !== undefined ? sqlStr(String(c.cylinders)) : 'NULL',
    sqlStr(c.engine_position), sqlStr(c.drivetrain), sqlStr(c.drivetrain_simple),
    c.zero_to_sixty ?? 'NULL',
    sqlStr(c.body_style), sqlStr(c.car_class),
    c.from_year ?? 'NULL', c.to_year ?? 'NULL',
    sqlStr(c.image_url), sqlStr(c.description)
  ];
  return `INSERT INTO cars (${COLS}) VALUES (${vals.join(',')}) ON CONFLICT DO NOTHING;`;
});

const sql = `-- Auto-generated by scripts/build-car-database.js
-- ${cleaned.length} enthusiast cars
${sqlRows.join('\n')}
`;

writeFileSync(join(ROOT, 'database', 'seed_cars.sql'), sql, 'utf-8');
console.log('Written: database/seed_cars.sql');
console.log('\nBreakdown:');
const byClass = {};
cleaned.forEach(c => { byClass[c.car_class] = (byClass[c.car_class]||0)+1; });
Object.entries(byClass).sort((a,b)=>b[1]-a[1]).forEach(([k,v]) => console.log(' ', k.padEnd(16), v));
