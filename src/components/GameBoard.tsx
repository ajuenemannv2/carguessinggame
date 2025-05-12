/**
 * GameBoard Component
 * 
 * This is the main game component that manages the game state, handles guesses,
 * and coordinates between different game elements.
 */

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import GuessForm from "@/components/GuessForm";
import GuessHistory from "@/components/GuessHistory";
import WinScreen from "@/components/WinScreen";
import { Button } from "@/components/ui/button";
import LoadingSpinner from "@/components/LoadingSpinner";
import { useToast } from "@/components/ui/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { motion } from "framer-motion";

/**
 * Type definition for a car guess made by the player
 * Includes all possible attributes that can be guessed and feedback for each
 */
export type CarGuess = {
  make: string;          // Car manufacturer
  model: string;         // Car model name
  year: string;          // Manufacturing year
  id: string;            // Unique identifier for the guess
  guessNumber?: number;  // Sequential number of the guess
  fullName?: string;     // Combined make and model
  carClass?: string;     // Vehicle class (e.g., Compact, SUV)
  cylinders?: number;    // Number of engine cylinders
  country?: string;      // Country of origin
  drivetrain?: string;   // Type of drivetrain
  feedback?: {           // Feedback for each guessed attribute
    correctMake: boolean;
    correctModel: boolean;
    correctYear: boolean;
    correctClass?: boolean;
    correctCylinders?: boolean;
    correctCountry?: boolean;
    correctDrivetrain?: boolean;
    yearDirection?: 'up' | 'down';      // Hint for year (higher/lower)
    cylindersDirection?: 'up' | 'down'; // Hint for cylinders (higher/lower)
    hint: string;                       // Textual hint for the guess
    completed: boolean;                 // Whether all main attributes are correct
    isYearClose: boolean;
    isCylindersClose: boolean;
  };
};

/**
 * Type definition for the actual car data being guessed
 * Contains all possible attributes of a car in the game
 */
export type CarData = {
  id: string;
  make: string;
  model: string;
  year: string;
  carClass?: string;
  cylinders?: number;
  country?: string;
  drivetrain?: string;
  bodyStyle?: string;
  imageUrl?: string;
  description?: string;
};

/**
 * Props interface for the GameBoard component
 */
interface GameBoardProps {
  onResetGame: () => void;  // Callback to reset the game
}

/**
 * Main game component that manages the game state and logic
 */
const GameBoard = ({ onResetGame }: GameBoardProps) => {
  // State management
  const [guesses, setGuesses] = useState<CarGuess[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const MAX_RETRIES = 3;
  const [gameWon, setGameWon] = useState(false);
  const [carData, setCarData] = useState<CarData | null>(null);
  const { toast } = useToast();
  const [showHelp, setShowHelp] = useState(false);
  
  // Add request tracking
  const requestCountRef = useRef(0);
  const lastRequestTimeRef = useRef<number>(0);
  const REQUEST_COOLDOWN = 5000; // 5 seconds between requests

  // Helper function to check if we should make a request
  const shouldMakeRequest = useCallback(() => {
    const now = Date.now();
    if (now - lastRequestTimeRef.current < REQUEST_COOLDOWN) {
      console.warn('Request throttled: Too many requests');
      return false;
    }
    lastRequestTimeRef.current = now;
    requestCountRef.current++;
    console.log(`Request #${requestCountRef.current} made at ${new Date().toISOString()}`);
    return true;
  }, []);

  // Helper function to parse cylinders - memoized for performance
  const parseCylinders = useCallback((cyl: any) => {
    if (typeof cyl === 'number') return cyl;
    if (typeof cyl === 'string') {
      const match = cyl.match(/(\d+)/);
      return match ? parseInt(match[1], 10) : undefined;
    }
    return undefined;
  }, []);

  // Clean up model names by removing brand prefix and extra spaces - memoized for performance
  const cleanModel = useCallback((model: string, brand: string) => 
    model.replace(new RegExp(`^${brand}\\s+`, 'i'), '').trim(), 
  []);
  
  /**
   * Fetches a random car from the database when the component mounts
   * Currently uses mock data but is structured for Supabase integration
   */
  useEffect(() => {
    let isMounted = true;
    let retryTimer: NodeJS.Timeout;
    
    const fetchRandomCar = async () => {
      if (!isMounted) return;
      
      // Check if we should make this request
      if (!shouldMakeRequest()) {
        return;
      }

      setLoading(true);
      setError(null);
      try {
        // Get today's date in local timezone
        const today = new Date();
        const dateString = today.toLocaleDateString('en-CA'); // This gives YYYY-MM-DD in local timezone
        console.log('Fetching car for date:', dateString);

        // First, try to get today's selection
        const { data: todayData, error: todayError } = await supabase
          .from('daily_selection')
          .select('date, car_id, brand')
          .eq('date', dateString)
          .single();

        if (todayError && todayError.code !== 'PGRST116') {
          console.error('Today selection error:', todayError);
          throw new Error('Failed to fetch today\'s selection. Please try again.');
        }

        // If we have today's selection, use it
        if (todayData?.car_id) {
          console.log('Found today\'s selection:', todayData);
          const { data: rawData, error } = await supabase
            .from('cars')
            .select('id, brand, model, production_years, from_year, "Class", cylinders, "Country", "Drivetrain", body_style, image_urls, description')
            .eq('id', todayData.car_id)
            .single();

          if (error) {
            console.error('Car fetch error:', error);
            throw new Error('Failed to fetch today\'s car. Please try again.');
          }

          if (!rawData) {
            throw new Error('No car data found. Please try again.');
          }

          if (!isMounted) return;

          const year = rawData.from_year?.toString() || rawData.production_years?.split(',')[0]?.trim();
          const imageUrl = rawData.image_urls
            ? rawData.image_urls.split(',')[0].trim()
            : undefined;

          const selectedCar = {
            id: rawData.id.toString(),
            make: rawData.brand,
            model: rawData.model,
            year,
            carClass: rawData.Class,
            cylinders: rawData.cylinders,
            country: rawData.Country,
            drivetrain: rawData.Drivetrain,
            bodyStyle: rawData.body_style,
            imageUrl,
            description: rawData.description,
          };

          console.log('Setting car data from today\'s selection:', selectedCar);
          setCarData(selectedCar);
          setLoading(false);
          setRetryCount(0);
          return;
        }

        // If we get here, we need to create today's selection
        console.log('No selection found for today, creating new selection');

        // Get yesterday's brand to avoid repeats
        const { data: lastSelection, error: lastError } = await supabase
          .from('daily_selection')
          .select('brand')
          .order('date', { ascending: false })
          .limit(1)
          .single();

        if (lastError && lastError.code !== 'PGRST116') {
          console.error('Last selection error:', lastError);
          throw new Error('Failed to fetch last selection. Please try again.');
        }

        const lastBrand = lastSelection?.brand;
        console.log('Last brand:', lastBrand);

        // Get a random car, excluding last brand
        const { data: allCars, error: countError } = await supabase
          .from('cars')
          .select('id, brand, model, production_years, from_year, "Class", cylinders, "Country", "Drivetrain", body_style, image_urls, description')
          .neq('brand', lastBrand || '');

        if (countError) {
          console.error('Cars fetch error:', countError);
          throw new Error('Failed to fetch cars. Please try again.');
        }

        if (!allCars?.length) {
          throw new Error('No cars available in the database.');
        }

        // Pick a random car
        const randomIndex = Math.floor(Math.random() * allCars.length);
        const randomCar = allCars[randomIndex];
        console.log('Selected random car:', randomCar);

        // Save today's selection
        const { error: insertError } = await supabase
          .from('daily_selection')
          .insert([
            { 
              date: dateString, 
              car_id: randomCar.id, 
              brand: randomCar.brand 
            }
          ]);

        if (insertError) {
          console.error('Insert error:', insertError);
          throw new Error('Failed to save today\'s selection. Please try again.');
        }

        if (!isMounted) return;

        const year = randomCar.from_year?.toString() || randomCar.production_years?.split(',')[0]?.trim();
        const imageUrl = randomCar.image_urls
          ? randomCar.image_urls.split(',')[0].trim()
          : undefined;

        const selectedCar = {
          id: randomCar.id.toString(),
          make: randomCar.brand,
          model: randomCar.model,
          year,
          carClass: randomCar.Class,
          cylinders: randomCar.cylinders,
          country: randomCar.Country,
          drivetrain: randomCar.Drivetrain,
          bodyStyle: randomCar.body_style,
          imageUrl,
          description: randomCar.description,
        };

        console.log('Setting car data from new selection:', selectedCar);
        setCarData(selectedCar);
        setLoading(false);
        setRetryCount(0);
      } catch (err) {
        if (!isMounted) return;
        
        const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred';
        console.error('GameBoard error:', err);
        setError(errorMessage);
        
        // Implement retry logic with exponential backoff and request tracking
        if (retryCount < MAX_RETRIES && shouldMakeRequest()) {
          setRetryCount(prev => prev + 1);
          const backoffTime = Math.min(1000 * Math.pow(2, retryCount), 10000);
          retryTimer = setTimeout(() => {
            fetchRandomCar();
          }, backoffTime);
        } else {
          toast({
            title: 'Error',
            description: 'Failed to load car data after multiple attempts. Please refresh the page.',
            variant: 'destructive',
          });
          setLoading(false);
        }
      }
    };

    fetchRandomCar();
    
    return () => {
      isMounted = false;
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, [toast, retryCount, MAX_RETRIES, shouldMakeRequest]);

  /**
   * Handles the submission of a new guess
   * Compares the guess with the actual car data and provides feedback
   */
  const handleSubmitGuess = useCallback(async (guess: Omit<CarGuess, "id" | "feedback">) => {
    if (!carData) return;
    
    setLoading(true);
    
    // Create a unique ID for the guess
    const guessWithId = {
      ...guess,
      id: Date.now().toString(),
      guessNumber: guesses.length + 1
    };
    
    // Process the guess immediately
      const guessCylNum = parseCylinders(guess.cylinders);
      const actualCylNum = parseCylinders(carData.cylinders);

      // Require exact string match for correctCylinders (case-insensitive, trimmed)
      const guessCylStr = (guess.cylinders || '').toString().trim().toLowerCase();
      const actualCylStr = (carData.cylinders || '').toString().trim().toLowerCase();
      const correctCylinders = guessCylStr === actualCylStr;
      
      const guessModel = cleanModel(guess.model, guess.make);
      const actualModel = cleanModel(carData.model, carData.make);

      const correctMake = guess.make.toLowerCase() === carData.make.toLowerCase();
      const correctModel = guessModel.toLowerCase() === actualModel.toLowerCase();
      const correctYear = guess.year === carData.year;
      const correctClass = guess.carClass === carData.carClass;
      const correctCountry = guess.country?.toLowerCase() === carData.country?.toLowerCase();
      const correctDrivetrain = guess.drivetrain === carData.drivetrain;
      
      // Add logic for close guesses
      const isYearClose = !correctYear && Math.abs(Number(guess.year) - Number(carData.year)) <= 5;
      const isCylindersClose = !correctCylinders && guessCylNum !== undefined && actualCylNum !== undefined && Math.abs(guessCylNum - actualCylNum) <= 2;
      
      // Check if all main attributes are correct
      const completed = correctMake && correctModel && correctYear;
      
      // Determine direction hints for numeric values
      const yearDirection = !correctYear 
        ? Number(guess.year) < Number(carData.year) 
          ? 'up' 
          : 'down'
        : undefined;
        
      // Only show arrow if numbers are different and not an exact string match
      const cylindersDirection = !correctCylinders && guessCylNum !== undefined && actualCylNum !== undefined && guessCylNum !== actualCylNum
        ? guessCylNum < actualCylNum 
          ? 'up' 
          : 'down'
        : undefined;
      
      // Generate appropriate hint message based on guess accuracy
      let hint = "";
      if (completed) {
        hint = "Perfect match! You got it!";
      } else if (correctMake && !correctModel && !correctYear) {
        hint = "Right manufacturer, but wrong model and year.";
      } else if (correctMake && correctModel && !correctYear) {
        hint = "Right make and model, but wrong year.";
      } else if (correctMake && !correctModel && correctYear) {
        hint = "Right make and year, but wrong model.";
      } else if (!correctMake && correctModel && !correctYear) {
        hint = "Right model name, but wrong make and year.";
      } else if (!correctMake && !correctModel && correctYear) {
        hint = "Only the year is correct.";
      } else if (!correctMake && correctModel && correctYear) {
        hint = "Right model and year, but wrong make.";
      } else {
        hint = "All main guesses are incorrect.";
      }
      
      // Create the complete guess object with feedback
      const guessWithFeedback: CarGuess = {
        ...guessWithId,
        feedback: {
          correctMake,
          correctModel,
          correctYear,
          correctClass,
          correctCylinders,
          correctCountry,
          correctDrivetrain,
          yearDirection,
          cylindersDirection,
          hint,
          completed,
          isYearClose,
          isCylindersClose
        },
      };
    
    // Small artificial delay for better UX (reduce to 400ms for better responsiveness)
    await new Promise(resolve => setTimeout(resolve, 400));
      
      // Update guesses history
      setGuesses((prev) => [...prev, guessWithFeedback]);
      setLoading(false);
      
      // Check for win condition
      if (completed) {
        setGameWon(true);
        toast({
          title: "Congratulations!",
          description: "You've correctly guessed the car!",
          duration: 5000,
        });
      }
  }, [carData, guesses.length, toast, parseCylinders, cleanModel]);
  
  /**
   * Resets the game state
   */
  const handlePlayAgain = useCallback(() => {
    onResetGame();
  }, [onResetGame]);
  
  // Toggle help visibility
  const toggleHelp = useCallback(() => {
    setShowHelp(prev => !prev);
  }, []);
  
  // Loading state UI with retry button
  if (!carData) {
    return (
      <div className="flex flex-col items-center justify-center p-8 py-16 min-h-[600px] w-full">
        <div className="w-full max-w-2xl mx-auto">
        {loading ? (
            <div className="flex flex-col items-center justify-center min-h-[400px]">
            <LoadingSpinner />
            <p className="mt-4 text-gray-600">Loading car data...</p>
            {retryCount > 0 && (
              <p className="mt-2 text-sm text-gray-500">
                Retry attempt {retryCount} of {MAX_RETRIES}...
              </p>
            )}
            </div>
        ) : error ? (
            <div className="text-center min-h-[400px] flex flex-col justify-center">
            <p className="text-red-500 mb-4">{error}</p>
            <Button 
              onClick={() => {
                setRetryCount(0);
                setError(null);
                setLoading(true);
              }}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              Try Again
            </Button>
          </div>
        ) : null}
        </div>
      </div>
    );
  }
  
  // Main game UI
  return (
    <div className="p-4 sm:p-8 py-8 sm:py-16 bg-transparent rounded-none shadow-none border-none max-w-2xl mx-auto min-h-[60vh] sm:min-h-[600px] w-full">
      {gameWon ? (
        <WinScreen 
          carData={carData} 
          onPlayAgain={handlePlayAgain}
          guessCount={guesses.length}
        />
      ) : (
        <>
          {/* Header with fixed height */}
          <div className="mb-8 text-center min-h-[80px] sm:min-h-[120px] flex flex-col justify-center">
            <h1
              className="text-3xl xs:text-4xl sm:text-5xl md:text-6xl font-extrabold text-white font-orbitron tracking-widest cursor-pointer hover:underline mb-2 transition-all duration-200"
              onClick={onResetGame}
              title="Back to Home"
              style={{lineHeight: 1.1}}
            >
              CARTEXTO
            </h1>
            <p className="text-gray-400 mt-2 text-base sm:text-lg font-orbitron tracking-wide">
              GUESSES: {guesses.length}
            </p>
          </div>
          {/* Main content area with fixed height */}
          <div className="flex flex-col gap-6 items-center w-full min-h-[40vh] sm:min-h-[400px]">
            <div className="w-full">
              <GuessForm onSubmit={handleSubmitGuess} isLoading={loading} />
            </div>
            <div className="w-full min-h-[120px] sm:min-h-[200px]">
              {guesses.length > 0 && (
                <GuessHistory guesses={guesses} />
              )}
            </div>
          </div>
          {/* Help section with fixed height */}
          <div className="mt-10 text-center min-h-[80px] sm:min-h-[120px]">
            <Button
              onClick={toggleHelp}
              className="bg-blue-600 hover:bg-blue-700 text-white font-orbitron border-none px-6 sm:px-8 py-3 rounded-xl text-base sm:text-lg shadow-lg transition-colors duration-200"
            >
              Help
            </Button>
            <div className="min-h-[120px] sm:min-h-[200px]">
              {showHelp && (
                <div
                  className="mt-4 mx-auto max-w-lg bg-slate-800/80 rounded-lg p-4 sm:p-6 text-left shadow-lg border border-[rgba(255,255,255,0.08)]"
                >
                  <h2 className="text-lg sm:text-xl font-semibold mb-2 text-blue-400 font-orbitron">How to Play</h2>
                  <ul className="text-gray-300 text-sm sm:text-base list-disc list-inside space-y-1">
                    <li>Guess the mystery car by entering its make, model, and year.</li>
                    <li>Each guess will give you feedback for each attribute:</li>
                    <ul className="ml-6">
                      <li><span className="text-green-400 font-semibold">Green</span>: Correct value</li>
                      <li><span className="text-yellow-300 font-semibold">Yellow</span>: <b>Close</b> — For year, your guess is within <b>5 years</b> of the correct year. For engine, your guess is within <b>2 cylinders</b> of the correct engine configuration.</li>
                      <li><span className="text-red-400 font-semibold">Red</span>: Incorrect</li>
                    </ul>
                    <li>Use the arrows for year and engine to see if you need to guess higher or lower.</li>
                    <li>Try to guess the car in as few attempts as possible!</li>
                  </ul>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default GameBoard;
