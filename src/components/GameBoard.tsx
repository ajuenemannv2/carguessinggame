/**
 * GameBoard Component
 * 
 * This is the main game component that manages the game state, handles guesses,
 * and coordinates between different game elements.
 */

import { useState, useEffect } from "react";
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
  const [guesses, setGuesses] = useState<CarGuess[]>([]);  // History of player guesses
  const [loading, setLoading] = useState(false);           // Loading state for async operations
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const MAX_RETRIES = 3;
  const [gameWon, setGameWon] = useState(false);          // Whether the game has been won
  const [carData, setCarData] = useState<CarData | null>(null);  // The car to be guessed
  const { toast } = useToast();                           // Toast notification system
  const [showHelp, setShowHelp] = useState(false);
  
  /**
   * Fetches a random car from the database when the component mounts
   * Currently uses mock data but is structured for Supabase integration
   */
  useEffect(() => {
    const fetchRandomCar = async () => {
      setLoading(true);
      setError(null);
      try {
        const today = new Date();
        const dateString = today.toISOString().slice(0, 10); // "YYYY-MM-DD"

        // 1. Check if there's already a selection for today
        const { data: todaySelection, error: todayError } = await supabase
          .from('daily_selection')
          .select('*')
          .eq('date', dateString)
          .single();

        if (todaySelection && todaySelection.car_id) {
          // Use the car_id from today's selection
          const { data: rawData, error } = await supabase
            .from('cars')
            .select('id, brand, model, production_years, from_year, "Class", cylinders, "Country", "Drivetrain", body_style, image_urls')
            .eq('id', todaySelection.car_id)
            .single();
          if (error || !rawData) throw new Error('Failed to fetch today\'s car');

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
          };

          setCarData(selectedCar);
          setLoading(false);
          setRetryCount(0);
          return;
        }

        // 2. Get yesterday's brand
        const { data: lastSelection, error: lastError } = await supabase
          .from('daily_selection')
          .select('*')
          .order('date', { ascending: false })
          .limit(1)
          .single();
        const lastBrand = lastSelection ? lastSelection.brand : null;

        // 3. Fetch all cars, filter out lastBrand
        const { data: allCars, error: countError } = await supabase
          .from('cars')
          .select('id, brand, model, production_years, from_year, "Class", cylinders, "Country", "Drivetrain", body_style, image_urls');
        if (countError || !allCars?.length) throw new Error('No cars available in the database');

        let filteredCars = allCars;
        if (lastBrand) {
          filteredCars = allCars.filter(car => car.brand !== lastBrand);
        }

        // 4. Pick a random car from filtered list
        const randomIndex = Math.floor(Math.random() * filteredCars.length);
        const randomCar = filteredCars[randomIndex];

        // 5. Save today's selection in Supabase
        await supabase.from('daily_selection').insert([
          { date: dateString, car_id: randomCar.id, brand: randomCar.brand }
        ]);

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
        };

        setCarData(selectedCar);
        setLoading(false);
        setRetryCount(0);
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred';
        setError(errorMessage);
        // Implement retry logic
        if (retryCount < MAX_RETRIES) {
          setRetryCount(prev => prev + 1);
          setTimeout(() => {
            fetchRandomCar();
          }, Math.pow(2, retryCount) * 1000); // Exponential backoff
        } else {
          toast({
            title: 'Error',
            description: 'Failed to load car data after multiple attempts. Please try again later.',
            variant: 'destructive',
          });
          setLoading(false);
        }
      }
    };

    fetchRandomCar();
  }, [toast]);

  /**
   * Handles the submission of a new guess
   * Compares the guess with the actual car data and provides feedback
   */
  const handleSubmitGuess = async (guess: Omit<CarGuess, "id" | "feedback">) => {
    if (!carData) return;
    
    setLoading(true);
    
    // Create a unique ID for the guess
    const guessWithId = {
      ...guess,
      id: Date.now().toString(),
      guessNumber: guesses.length + 1
    };
    
    // Simulate API delay and process the guess
    setTimeout(() => {
      // Extract numeric part from cylinders (e.g., 'V8' -> 8, 'L4' -> 4)
      const parseCylinders = (cyl: any) => {
        if (typeof cyl === 'number') return cyl;
        if (typeof cyl === 'string') {
          const match = cyl.match(/(\d+)/);
          return match ? parseInt(match[1], 10) : undefined;
        }
        return undefined;
      };
      const guessCylNum = parseCylinders(guess.cylinders);
      const actualCylNum = parseCylinders(carData.cylinders);

      // Require exact string match for correctCylinders (case-insensitive, trimmed)
      const guessCylStr = (guess.cylinders || '').toString().trim().toLowerCase();
      const actualCylStr = (carData.cylinders || '').toString().trim().toLowerCase();
      const correctCylinders = guessCylStr === actualCylStr;
      
      // Compare each attribute of the guess with the actual car
      console.log('Comparing guess vs actual:', {
        make: {
          guess: guess.make,
          actual: carData.make,
        },
        model: {
          guess: guess.model,
          actual: carData.model,
        },
        year: {
          guess: guess.year,
          actual: carData.year,
        },
        class: {
          guess: guess.carClass,
          actual: carData.carClass,
        },
        cylinders: {
          guess: guess.cylinders,
          actual: carData.cylinders,
        },
        country: {
          guess: guess.country,
          actual: carData.country,
        },
        drivetrain: {
          guess: guess.drivetrain,
          actual: carData.drivetrain,
        }
      });

      // Clean up model names by removing brand prefix and extra spaces
      const cleanModel = (model: string, brand: string) => 
        model.replace(new RegExp(`^${brand}\\s+`, 'i'), '').trim();
      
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
      
      console.log('Comparison results:', {
        correctMake,
        correctModel,
        correctYear,
        correctClass,
        correctCylinders,
        correctCountry,
        correctDrivetrain,
        isYearClose,
        isCylindersClose,
        cleanedModels: {
          guess: guessModel,
          actual: actualModel
        }
      });
      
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
    }, 800);
  };
  
  /**
   * Resets the game state
   */
  const handlePlayAgain = () => {
    onResetGame();
  };
  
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
    <div className="p-0 md:p-0 bg-transparent rounded-none shadow-none border-none max-w-2xl mx-auto transition-all duration-300 min-h-[600px] w-full">
      {gameWon ? (
        <WinScreen 
          carData={carData} 
          onPlayAgain={handlePlayAgain}
          guessCount={guesses.length}
        />
      ) : (
        <>
          {/* Header with fixed height */}
          <div className="mb-8 text-center min-h-[120px] flex flex-col justify-center">
            <h1
              className="text-6xl md:text-7xl font-extrabold neon-text drop-shadow-lg font-orbitron tracking-widest cursor-pointer hover:underline mb-2"
              onClick={onResetGame}
              title="Back to Home"
            >
              CARTEXTO
            </h1>
            <p className="text-gray-400 mt-2 text-lg font-orbitron tracking-wide">
              GUESSES: {guesses.length}
            </p>
          </div>

          {/* Main content area with fixed height */}
          <div className="flex flex-col gap-6 items-center w-full min-h-[400px]">
            <div className="w-full">
              <GuessForm onSubmitGuess={handleSubmitGuess} isLoading={loading} />
            </div>
            <div className="w-full min-h-[200px]">
              {guesses.length > 0 && (
                <GuessHistory guesses={guesses} />
              )}
            </div>
          </div>

          {/* Help section with fixed height */}
          <div className="mt-10 text-center min-h-[120px]">
            <Button
              onClick={() => setShowHelp((v) => !v)}
              className="bg-[hsl(var(--neon-blue))] neon-glow neon-blue text-white font-orbitron border-none px-8 py-3 rounded-xl text-lg shadow-lg hover:bg-cyan-400/90 hover:text-black transition-colors duration-200"
            >
              Help
            </Button>
            <div className="min-h-[200px]">
              {showHelp && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="mt-4 mx-auto max-w-lg bg-slate-800/80 rounded-lg p-6 text-left shadow-lg border border-[rgba(255,255,255,0.08)] backdrop-blur-md"
                >
                  <h2 className="text-xl font-semibold mb-2 neon-blue font-orbitron">How to Play</h2>
                  <ul className="text-gray-300 text-base list-disc list-inside space-y-1">
                    <li>Guess the mystery car by entering its make, model, and year.</li>
                    <li>Each guess will give you feedback for each attribute:</li>
                    <ul className="ml-6">
                      <li><span className="text-green-400 font-semibold">Green</span>: Correct value</li>
                      <li><span className="text-yellow-300 font-semibold">Yellow</span>: Close (within 5 years or 2 cylinders)</li>
                      <li><span className="text-red-400 font-semibold">Red</span>: Incorrect</li>
                    </ul>
                    <li>Use the arrows for year and engine to see if you need to guess higher or lower.</li>
                    <li>Try to guess the car in as few attempts as possible!</li>
                  </ul>
                </motion.div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

// Debug function to check table structure
const debugTableStructure = async () => {
  try {
    // @ts-ignore: bypass Supabase strict table type checking
    const { data, error } = await (supabase as any)
      .from('cars')
      .select('*')
      .limit(1);
    
    if (error) {
      console.error('Supabase error:', error);
      return;
    }
    
    if (data && data.length > 0) {
      console.log('Table columns:', Object.keys(data[0]));
      console.log('Sample row:', data[0]);
    } else {
      console.log('No data found in table');
    }
  } catch (err) {
    console.error('Debug error:', err);
  }
};

// Call debug function
debugTableStructure();

export default GameBoard;
