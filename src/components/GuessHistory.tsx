/**
 * GuessHistory Component
 * 
 * This component displays the history of guesses made by the player,
 * showing the feedback for each guess in a visually appealing way.
 * It uses color coding and directional indicators to provide
 * clear feedback about the accuracy of each guess.
 */

import React, { memo, useMemo } from 'react';
import { CarGuess } from "./GameBoard";
import { motion } from "framer-motion";

/**
 * Props interface for the GuessHistory component
 */
interface GuessHistoryProps {
  guesses: CarGuess[];  // Array of previous guesses with their feedback
}

const tronBlue = "#00f0ff";
const tronBlueShadow = "0 0 24px 0 #00f0ff66, 0 0 48px 0 #00f0ff33";
const glassBg = "bg-[rgba(10,20,40,0.85)]";
const correctBg = "bg-green-500/90 text-white border border-green-400/60 shadow-[0_0_16px_0_#00ffb3]";
const closeBg = "bg-amber-400/90 text-white border border-amber-300/60 shadow-[0_0_16px_0_#ffe066]";
const wrongBg = "bg-red-600/90 text-white border border-red-400/60 shadow-[0_0_16px_0_#ff0066]";
const tronGlass = "bg-[rgba(0,240,255,0.12)] text-white border border-[rgba(0,240,255,0.18)]";

// Animation variants for different feedback states
const cardVariants = {
  correct: {
    initial: { y: -20, opacity: 0, scale: 0.95 },
    animate: { 
      y: 0, 
      opacity: 1, 
      scale: 1,
      transition: {
        type: "spring",
        bounce: 0.4,
        duration: 0.6
      }
    },
    hover: {}
  },
  close: {
    initial: { y: -20, opacity: 0, scale: 0.98 },
    animate: { 
      y: 0, 
      opacity: 1, 
      scale: 1,
      transition: {
        type: "spring",
        bounce: 0.2,
        duration: 0.5
      }
    },
    hover: {}
  },
  wrong: {
    initial: { y: -20, opacity: 0, scale: 0.97 },
    animate: { 
      y: 0, 
      opacity: 1, 
      scale: 1,
      transition: {
        type: "spring",
        bounce: 0.1,
        duration: 0.4
      }
    },
    hover: {}
  }
};

// Memoized individual guess card for optimal performance
const GuessCard = memo(({ guess }: { guess: CarGuess }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
      className="relative rounded-2xl p-8 bg-[rgba(10,20,40,0.85)] shadow-[0_0_24px_0_#00f0ff33,0_0_48px_0_#00f0ff22] border-2 border-[rgba(0,240,255,0.3)] backdrop-blur-lg transition-all duration-200"
      style={{ 
        willChange: 'opacity, transform',
        contain: 'content'
      }}
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-2xl font-orbitron text-cyan-200 font-bold">
          #{guess.guessNumber} {guess.make} {guess.model}
        </h3>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-2">
        <div>
          <div className="text-xs text-blue-200 mb-1 font-orbitron">Brand</div>
          <div className={`py-2 px-3 rounded text-center font-bold ${guess.feedback?.correctMake ? correctBg : wrongBg}`}>{guess.make}</div>
        </div>
        <div>
          <div className="text-xs text-blue-200 mb-1 font-orbitron">Release Year</div>
          <div className={`py-2 px-3 rounded text-center font-bold ${guess.feedback?.correctYear ? correctBg : guess.feedback?.isYearClose ? closeBg : wrongBg}`}>{guess.year}{guess.feedback?.yearDirection === "up" && <span className="ml-2">↑</span>}{guess.feedback?.yearDirection === "down" && <span className="ml-2">↓</span>}</div>
        </div>
        <div>
          <div className="text-xs text-blue-200 mb-1 font-orbitron">Class</div>
          <div className={`py-2 px-3 rounded text-center font-bold ${guess.feedback?.correctClass ? correctBg : wrongBg}`}>{guess.carClass || "Unknown"}</div>
        </div>
        <div>
          <div className="text-xs text-blue-200 mb-1 font-orbitron">Engine</div>
          <div className={`py-2 px-3 rounded text-center font-bold ${guess.feedback?.correctCylinders ? correctBg : guess.feedback?.isCylindersClose ? closeBg : wrongBg}`}>{guess.cylinders || "?"}{guess.feedback?.cylindersDirection === "up" && <span className="ml-2">↑</span>}{guess.feedback?.cylindersDirection === "down" && <span className="ml-2">↓</span>}</div>
        </div>
        <div>
          <div className="text-xs text-blue-200 mb-1 font-orbitron">Country</div>
          <div className={`py-2 px-3 rounded text-center font-bold ${guess.feedback?.correctCountry ? correctBg : wrongBg}`}>{guess.country || "?"}</div>
        </div>
        <div>
          <div className="text-xs text-blue-200 mb-1 font-orbitron">Drivetrain</div>
          <div className={`py-2 px-3 rounded text-center font-bold ${guess.feedback?.correctDrivetrain ? correctBg : wrongBg}`}>{guess.drivetrain || "Unknown"}</div>
        </div>
      </div>
      {guess.feedback?.hint && (
        <div className="mt-3 pt-2 text-sm border-t border-blue-900/60 text-blue-100 font-orbitron">
          {guess.feedback.hint}
        </div>
      )}
    </motion.div>
  );
});

GuessCard.displayName = 'GuessCard';

/**
 * Component that renders the history of guesses
 * Shows each guess with color-coded feedback and hints
 */
const GuessHistory: React.FC<GuessHistoryProps> = ({ guesses }) => {
  // Memoize the reversed guesses array to prevent recreation on each render
  const reversedGuesses = useMemo(() => [...guesses].reverse(), [guesses]);

  // For all guesses, render without virtualization for now
  return (
    <div className="w-full min-h-[200px]">
      <div className="space-y-8">
        {reversedGuesses.map((guess) => (
          <GuessCard key={guess.id} guess={guess} />
        ))}
      </div>
    </div>
  );
};

export default memo(GuessHistory);

