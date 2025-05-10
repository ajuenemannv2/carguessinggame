import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

interface LandingPageProps {
  onStartGame: () => void;
}

const LandingPage = ({ onStartGame }: LandingPageProps) => {
  const [isLoading, setIsLoading] = useState(false);
  
  const handleStart = () => {
    setIsLoading(true);
    setTimeout(() => {
      onStartGame();
    }, 800);
  };
  
  return (
    <div className="relative flex flex-col items-center justify-center p-8 py-16 text-center z-10 min-h-[600px]">
      {/* Logo container with fixed height */}
      <div className="mb-6 relative select-none min-h-[120px] flex items-center justify-center">
        <motion.h1
          className="text-6xl md:text-7xl font-extrabold text-white font-orbitron tracking-widest cursor-pointer hover:underline"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          onClick={onStartGame}
          title="Back to Home"
        >
          CARTEXTO
        </motion.h1>
      </div>
      {/* Clean, uniform instructions */}
      <motion.div
        initial={{ y: 10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.15, duration: 0.6 }}
        className="mb-8 max-w-xl w-full flex flex-col items-center min-h-[400px]"
      >
        <div className="w-full px-6 py-8 md:px-10">
          <div className="font-orbitron text-2xl text-cyan-200 mb-4 tracking-wide text-center">How to Play</div>
          <ul className="text-base md:text-lg text-blue-100 space-y-4 text-left mx-auto max-w-lg">
            <li>
              Guess the mystery car by entering its <span className="text-cyan-200 font-semibold">make</span>, <span className="text-cyan-200 font-semibold">model</span>, and <span className="text-cyan-200 font-semibold">year</span>.
            </li>
            <li>
              Each guess will give you feedback for each attribute:
              <ul className="ml-6 mt-2 space-y-1">
                <li><span className="text-green-300 font-semibold">Green</span>: Correct value</li>
                <li><span className="text-yellow-200 font-semibold">Yellow</span>: <b>Close</b> — For year, your guess is within <b>5 years</b> of the correct year. For engine, your guess is within <b>2 cylinders</b> of the correct engine configuration.</li>
                <li><span className="text-red-300 font-semibold">Red</span>: Incorrect</li>
              </ul>
            </li>
            <li>
              Use the <span className="text-cyan-200 font-semibold">arrows</span> for year and engine to see if you need to guess higher or lower.
            </li>
            <li>
              Try to guess the car in as few attempts as possible!
            </li>
          </ul>
        </div>
      </motion.div>
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.6, duration: 0.6 }}
        className="min-h-[80px] flex items-center"
      >
        <Button 
          onClick={handleStart} 
          disabled={isLoading}
          size="lg"
          className="bg-blue-600 hover:bg-blue-700 font-orbitron px-12 py-6 text-2xl shadow-lg text-white border-none transition-colors duration-200"
        >
          {isLoading ? "Loading..." : "Start Game"}
        </Button>
      </motion.div>
    </div>
  );
};

export default LandingPage;
