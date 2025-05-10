/**
 * GuessForm Component
 * 
 * This component handles the car selection and guess submission process.
 * It provides a searchable dropdown interface for selecting cars and
 * manages the form submission to the game board.
 */

import { useState, useEffect, useMemo, useCallback } from "react";
import { CarGuess } from "@/components/GameBoard";
import { Button } from "@/components/ui/button";
import { 
  Command, 
  CommandEmpty, 
  CommandGroup, 
  CommandInput, 
  CommandItem,
  CommandList 
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Check, ChevronDown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import LoadingSpinner from "@/components/LoadingSpinner";
import { FixedSizeList as List } from 'react-window';
import debounce from 'lodash.debounce';

/**
 * Props interface for the GuessForm component
 */
interface GuessFormProps {
  onSubmitGuess: (guess: Omit<CarGuess, "id" | "feedback">) => void;  // Callback for submitting a guess
  isLoading: boolean;  // Loading state from parent component
}

// Add DbCarRow interface after imports
interface DbCarRow {
  id: string;
  brand: string;
  model: string;
  production_years: string;
  from_year: number;
  Class: string;
  cylinders: number;
  Country: string;
  Drivetrain: string;
}

// Utility functions moved outside component to avoid recreation on render
const formatBrand = (brand: string = '') => 
  brand.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/\s+/g, ' ').trim();

const formatModel = (model: string = '', brand: string = '') => 
  model.replace(new RegExp(`^${brand}\\s+`, 'i'), '').replace(/\s+/g, ' ').trim();

// Create a search index for faster searches
const createSearchableText = (car: DbCarRow) => {
  const brand = formatBrand(car.brand);
  const model = formatModel(car.model, car.brand);
  const year = car.from_year.toString();
  return {
    fullText: `${brand} ${model} ${year}`.toLowerCase(),
    brand: brand.toLowerCase(),
    model: model.toLowerCase(),
    year: year
  };
};

/**
 * Form component for submitting car guesses
 * Implements a searchable dropdown interface for car selection
 */
const GuessForm = ({ onSubmitGuess, isLoading }: GuessFormProps) => {
  // State management
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [selectedCar, setSelectedCar] = useState<DbCarRow | null>(null);  // Currently selected car
  const [open, setOpen] = useState(false);  // Dropdown open state
  const [carList, setCarList] = useState<DbCarRow[]>([]);
  const [loadingCars, setLoadingCars] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Fetch cars from Supabase on mount
  useEffect(() => {
    let isMounted = true;
    
    const fetchCars = async () => {
      setLoadingCars(true);
      setError(null);
      try {
        // @ts-ignore: bypass Supabase strict table type checking
        const result: any = await (supabase as any)
          .from('cars')
          .select(
            'id, brand, model, production_years, from_year, "Class", cylinders, "Country", "Drivetrain"'
          );
        const { data: rawData, error } = result;
        if (error) {
          throw new Error(`Failed to load cars: ${error.message}`);
        }

        if (!rawData || rawData.length === 0) {
          throw new Error('No cars available');
        }

        // Only update state if the component is still mounted
        if (isMounted) {
          setCarList(rawData as DbCarRow[]);
          setLoadingCars(false);
        }
      } catch (err) {
        if (isMounted) {
          const message = err instanceof Error ? err.message : 'Failed to load car data';
          setError(message);
          setLoadingCars(false);
        }
      }
    };
    
    fetchCars();
    
    // Cleanup function to handle component unmounting
    return () => {
      isMounted = false;
    };
  }, []);
  
  // Debounce the search input
  useEffect(() => {
    const handler = debounce((q) => setDebouncedQuery(q), 250);
    handler(searchQuery);
    return () => handler.cancel();
  }, [searchQuery]);
  
  /**
   * Handles form submission
   * Creates a guess object and passes it to the parent component
   */
  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedCar) return;
    
    // Create and submit the guess
    const displayModel = formatModel(selectedCar.model, selectedCar.brand);
    
    onSubmitGuess({
      make: selectedCar.brand,
      model: displayModel,
      year: selectedCar.from_year.toString(),
      carClass: selectedCar.Class,
      cylinders: selectedCar.cylinders,
      country: selectedCar.Country,
      drivetrain: selectedCar.Drivetrain,
      fullName: `${selectedCar.brand} ${displayModel}`
    });
    
    // Reset form state
    setSelectedCar(null);
    setSearchQuery("");
  }, [selectedCar, onSubmitGuess]);
  
  // Toggle dropdown open state
  const handleOpenChange = useCallback((open: boolean) => {
    setOpen(open);
  }, []);
  
  // Handle search input change
  const handleSearchChange = useCallback((value: string) => {
    setSearchQuery(value);
  }, []);
  
  // Reset error and reload
  const handleRetry = useCallback(() => {
    window.location.reload();
  }, []);
  
  // Memoize the filtered cars list to prevent recalculation on every render
  const filteredCars = useMemo(() => {
    const searchTerms = debouncedQuery.toLowerCase().split(/\s+/).filter(Boolean);
    if (!searchTerms.length) return carList;
    
    return carList.filter(car => {
      try {
        const searchable = createSearchableText(car);
        
        // Check if all search terms match any part of the car's information
        return searchTerms.every(term => {
          // Check if term is a year
          if (/^\d{4}$/.test(term)) {
            return searchable.year === term;
          }
          
          // Check if term matches brand, model, or full text
          return (
            searchable.brand.includes(term) ||
            searchable.model.includes(term) ||
            searchable.fullText.includes(term)
          );
        });
      } catch (error) {
        return false;
      }
    });
  }, [carList, debouncedQuery]);

  // Memoize the car selection handler for better performance
  const handleCarSelect = useCallback((car: DbCarRow) => {
    setSelectedCar(car);
    setOpen(false);
  }, []);

  // Get display text for the selected car
  const selectedCarDisplay = useMemo(() => {
    if (!selectedCar) return null;
    const brand = formatBrand(selectedCar.brand);
    const model = formatModel(selectedCar.model, selectedCar.brand);
    return `${brand} ${model} ${selectedCar.from_year}`;
  }, [selectedCar]);

  // Render the form with searchable dropdown
  return (
    <form onSubmit={handleSubmit} className="space-y-4 min-h-[200px]">
      <div className="relative min-h-[44px]">
        <Popover open={open} onOpenChange={handleOpenChange}>
          <PopoverTrigger asChild>
            <Button
              className="w-full justify-between bg-gray-800 border-gray-700 text-white hover:bg-gray-700"
              role="combobox"
              aria-expanded={open}
              disabled={loadingCars || !!error}
            >
              {selectedCarDisplay
                ? selectedCarDisplay
                : loadingCars 
                  ? "Loading cars..."
                  : error
                  ? "Error loading cars"
                  : "Type a car model..."}
              <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent 
            className="w-[var(--radix-popover-trigger-width)] p-0 bg-gray-800 border-gray-700 max-h-[300px] overflow-hidden"
            sideOffset={5}
            align="start"
          >
            <Command className="bg-gray-800 text-white h-full">
              <CommandInput 
                placeholder={loadingCars ? "Loading..." : error ? "Error loading cars" : "Search for a car..."}
                value={searchQuery}
                onValueChange={handleSearchChange}
                className="text-white border-b border-gray-700"
                disabled={loadingCars || !!error}
              />
              <CommandList className="max-h-[250px] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-600 scrollbar-track-gray-800">
                {error ? (
                  <div className="p-4 text-center text-red-400 min-h-[100px] flex flex-col justify-center">
                    <p>{error}</p>
                    <Button
                      onClick={handleRetry}
                      className="mt-2 bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      Retry
                    </Button>
                  </div>
                ) : loadingCars ? (
                  <div className="p-4 text-center text-gray-400 min-h-[100px] flex flex-col justify-center">
                    <LoadingSpinner />
                    <p className="mt-2">Loading cars...</p>
                  </div>
                ) : filteredCars.length === 0 ? (
                  <CommandEmpty className="p-4 text-center text-gray-400 min-h-[100px] flex flex-col justify-center">
                    No cars found.
                  </CommandEmpty>
                ) : (
                  <CommandGroup className="overflow-y-auto">
                    {filteredCars.map((car) => {
                      const brand = formatBrand(car.brand);
                      const model = formatModel(car.model, car.brand);
                      const displayText = `${brand} ${model} ${car.from_year}`;
                      
                      return (
                        <CommandItem
                          key={car.id}
                          value={displayText}
                          onSelect={() => handleCarSelect(car)}
                          className="cursor-pointer hover:bg-gray-700 data-[selected=true]:bg-gray-700"
                        >
                          <Check
                            className={`mr-2 h-4 w-4 ${
                              selectedCar?.id === car.id ? "opacity-100" : "opacity-0"
                            }`}
                          />
                          {displayText}
                        </CommandItem>
                      );
                    })}
                  </CommandGroup>
                )}
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </div>

      <Button 
        type="submit" 
        disabled={isLoading || !selectedCar || loadingCars || !!error}
        className="w-full py-6 bg-[hsl(var(--neon-blue))] neon-glow neon-blue text-white font-orbitron text-lg shadow-lg border-none hover:bg-cyan-400/90 hover:text-black transition-colors duration-200"
      >
        {isLoading ? "Checking..." : "Guess"}
      </Button>
    </form>
  );
};

export default GuessForm;
