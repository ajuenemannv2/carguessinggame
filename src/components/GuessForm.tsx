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
  onSubmit: (guess: Omit<CarGuess, "id" | "feedback">) => void;  // Callback for submitting a guess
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
const GuessForm = ({ onSubmit, isLoading }: GuessFormProps) => {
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
    
    onSubmit({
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
  }, [selectedCar, onSubmit]);
  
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
            <Command className="bg-gray-800 border-gray-700">
              <CommandInput 
                placeholder="Search cars..." 
                value={searchQuery}
                onValueChange={handleSearchChange}
                className="border-gray-700"
              />
              <CommandList className="max-h-[300px]">
                <CommandEmpty>No cars found.</CommandEmpty>
                <CommandGroup>
                  {filteredCars.map((car) => (
                    <CommandItem
                      key={car.id}
                      value={`${car.model} ${car.from_year}`}
                      onSelect={() => handleCarSelect(car)}
                      className="flex items-center justify-between py-2 px-4 hover:bg-gray-700 cursor-pointer"
                    >
                      <span className="flex-1">
                        {car.model} {car.from_year}
                      </span>
                      {selectedCar?.id === car.id && (
                        <Check className="h-4 w-4 text-blue-400" />
                      )}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </div>
      <Button
        type="submit"
        disabled={!selectedCar || isLoading}
        className="w-full bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isLoading ? "Submitting..." : "Submit Guess"}
      </Button>
    </form>
  );
};

export default GuessForm;
