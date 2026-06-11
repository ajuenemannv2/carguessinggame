/** Car-related TypeScript type definitions (new schema) */

export interface CarRow {
  id: string;
  brand: string;
  model: string;
  country: string;
  generation: string | null;
  cylinders: string | null;
  engine_position: string | null;
  drivetrain: string | null;        // FF / FR / MR / RR / AWD
  drivetrain_simple: string | null; // FWD / RWD / AWD
  zero_to_sixty: number | null;
  body_style: string | null;
  car_class: string | null;
  from_year: number | null;
  to_year: number | null;
  image_url: string | null;
  description: string | null;
}

export type TileState = 'correct' | 'close' | 'wrong';

export interface IndicatorFeedback {
  state: TileState;
  direction?: 'up' | 'down'; // for year and cylinders
}

export interface GuessFeedback {
  brand: IndicatorFeedback;
  country: IndicatorFeedback;
  year: IndicatorFeedback;
  drivetrain: IndicatorFeedback;
  cylinders: IndicatorFeedback;
  carClass: IndicatorFeedback;
  isWin: boolean;
}

export interface CarGuess {
  car: CarRow;
  feedback: GuessFeedback;
}

export interface DailyGameState {
  date: string;       // YYYY-MM-DD
  guessIds: string[]; // car ids guessed, in order
  won: boolean;
  finished: boolean;
}

export interface PlayerStats {
  played: number;
  wins: number;
  currentStreak: number;
  maxStreak: number;
  lastPlayed: string | null; // YYYY-MM-DD of last finished game
  guessDistribution: number[]; // index 0 = won in 1 guess
}
