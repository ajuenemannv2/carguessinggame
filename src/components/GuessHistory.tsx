/**
 * GuessHistory Component
 * 
 * This component displays the history of guesses made by the player,
 * showing the feedback for each guess in a visually appealing way.
 * It uses color coding and directional indicators to provide
 * clear feedback about the accuracy of each guess.
 */

import { CarGuess } from "./GameBoard";
import { motion } from "framer-motion";
import { useEffect } from "react";
import useSound from "@/hooks/useSound";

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

/**
 * Component that renders the history of guesses
 * Shows each guess with color-coded feedback and hints
 */
const GuessHistory = ({ guesses }: GuessHistoryProps) => {
  const reversedGuesses = [...guesses].reverse();

  return (
    <div className="w-full min-h-[200px]">
      <div className="space-y-4">
        {reversedGuesses.map((guess) => (
          <motion.div
            key={guess.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
            className="relative rounded-2xl p-6 bg-[rgba(10,20,40,0.85)] shadow-[0_0_24px_0_#00f0ff33,0_0_48px_0_#00f0ff22] border-2 border-[rgba(0,240,255,0.3)] backdrop-blur-lg transition-all duration-200"
          >
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-orbitron text-cyan-200">
                  Guess #{guess.guessNumber}
                </h3>
                <span className="text-sm text-gray-400">
                  {guess.fullName} ({guess.year})
                </span>
              </div>
              
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <div className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full ${guess.feedback?.correctMake ? 'bg-green-400' : 'bg-red-400'}`} />
                  <span className="text-sm">Make: {guess.make}</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full ${guess.feedback?.correctModel ? 'bg-green-400' : 'bg-red-400'}`} />
                  <span className="text-sm">Model: {guess.model}</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full ${guess.feedback?.correctYear ? 'bg-green-400' : guess.feedback?.isYearClose ? 'bg-yellow-300' : 'bg-red-400'}`} />
                  <span className="text-sm">
                    Year: {guess.year}
                    {guess.feedback?.yearDirection && (
                      <span className="ml-1 text-xs">
                        ({guess.feedback.yearDirection === 'up' ? '↑' : '↓'})
                      </span>
                    )}
                  </span>
                </div>
                {guess.carClass && (
                  <div className="flex items-center gap-2">
                    <div className={`w-3 h-3 rounded-full ${guess.feedback?.correctClass ? 'bg-green-400' : 'bg-red-400'}`} />
                    <span className="text-sm">Class: {guess.carClass}</span>
                  </div>
                )}
                {guess.cylinders && (
                  <div className="flex items-center gap-2">
                    <div className={`w-3 h-3 rounded-full ${guess.feedback?.correctCylinders ? 'bg-green-400' : guess.feedback?.isCylindersClose ? 'bg-yellow-300' : 'bg-red-400'}`} />
                    <span className="text-sm">
                      Cylinders: {guess.cylinders}
                      {guess.feedback?.cylindersDirection && (
                        <span className="ml-1 text-xs">
                          ({guess.feedback.cylindersDirection === 'up' ? '↑' : '↓'})
                        </span>
                      )}
                    </span>
                  </div>
                )}
                {guess.country && (
                  <div className="flex items-center gap-2">
                    <div className={`w-3 h-3 rounded-full ${guess.feedback?.correctCountry ? 'bg-green-400' : 'bg-red-400'}`} />
                    <span className="text-sm">Country: {guess.country}</span>
                  </div>
                )}
                {guess.drivetrain && (
                  <div className="flex items-center gap-2">
                    <div className={`w-3 h-3 rounded-full ${guess.feedback?.correctDrivetrain ? 'bg-green-400' : 'bg-red-400'}`} />
                    <span className="text-sm">Drivetrain: {guess.drivetrain}</span>
                  </div>
                )}
              </div>
              
              <p className="text-sm text-gray-400 mt-2">
                {guess.feedback?.hint}
              </p>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default GuessHistory;

