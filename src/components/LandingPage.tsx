import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { motion, useMotionValue, useTransform, animate } from "framer-motion";

interface LandingPageProps {
  onStartGame: () => void;
}

const LandingPage = ({ onStartGame }: LandingPageProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const x = useMotionValue(-200);
  // Add a pulsing opacity for the shine (breathing effect)
  const opacity = useMotionValue(0.7);
  const backgroundPosition = useTransform(x, (v) => `${v}% 50%`);

  // Animate the background position for the shine effect, slower and with a breathing pulse
  useEffect(() => {
    let controls: any;
    let pulseControls: any;
    const loop = () => {
      controls = animate(x, [ -200, 200 ], {
        duration: 3.2, // slower
        ease: "easeInOut",
        onComplete: () => {
          setTimeout(() => {
            x.set(-200);
            loop();
          }, 1200);
        }
      });
    };
    const pulse = () => {
      pulseControls = animate(opacity, [0.7, 1, 0.7], {
        duration: 3.2,
        ease: "easeInOut",
        repeat: Infinity
      });
    };
    loop();
    pulse();
    return () => {
      controls && controls.stop();
      pulseControls && pulseControls.stop();
    };
  }, [x, opacity]);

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
          className="text-6xl md:text-7xl font-extrabold font-orbitron tracking-widest relative overflow-visible bg-clip-text text-transparent"
          style={{
            backgroundImage:
              "linear-gradient(120deg, #00f0ff 10%, #fff 40%, #00f0ff 60%, #003344 100%)",
            backgroundSize: "200% 100%",
            backgroundPosition,
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            letterSpacing: '0.08em',
            filter: 'drop-shadow(0 0 16px #00f0ff88) drop-shadow(0 0 32px #00f0ff44)'
          }}
        >
          CARTEXTO
          {/* Breathing shine overlay for extra glow */}
          <motion.div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: 'linear-gradient(120deg, transparent 30%, #fff 50%, transparent 70%)',
              opacity,
              backgroundPosition,
              backgroundSize: '200% 100%',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              zIndex: 2,
            }}
          />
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
                <li className="flex items-center"><span className="w-3 h-3 rounded-full bg-green-400 inline-block mr-2"></span><span className="text-green-300">Correct value</span></li>
                <li className="flex items-center"><span className="w-3 h-3 rounded-full bg-yellow-300 inline-block mr-2"></span><span className="text-yellow-200">Close (within 5 years or 2 cylinders)</span></li>
                <li className="flex items-center"><span className="w-3 h-3 rounded-full bg-red-400 inline-block mr-2"></span><span className="text-red-300">Incorrect</span></li>
              </ul>
            </li>
            <li>
              Use the <span className="text-cyan-200 font-semibold">arrows</span> for year and engine to see if you need to guess higher or lower.
            </li>
            <li>
              Try to guess the car in as few attempts as possible!
            </li>
          </ul>
          <div className="mt-8 text-center text-cyan-300 font-orbitron text-lg md:text-xl tracking-wide">
            Can you guess the mystery car?
          </div>
          <div className="flex justify-center space-x-8 mt-6">
            <div className="flex flex-col items-center">
              <div className="w-8 h-8 rounded-full bg-red-700 flex items-center justify-center mb-1 neon-glow"></div>
              <span className="text-xs text-red-300 font-orbitron">Incorrect</span>
            </div>
            <div className="flex flex-col items-center">
              <div className="w-8 h-8 rounded-full bg-yellow-500 flex items-center justify-center mb-1 neon-glow"></div>
              <span className="text-xs text-yellow-200 font-orbitron">Close</span>
            </div>
            <div className="flex flex-col items-center">
              <div className="w-8 h-8 rounded-full bg-green-600 flex items-center justify-center mb-1 neon-glow"></div>
              <span className="text-xs text-green-200 font-orbitron">Correct</span>
            </div>
          </div>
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
          className="bg-[hsl(var(--neon-blue))] neon-glow neon-blue font-orbitron px-12 py-6 text-2xl shadow-lg text-white border-none"
        >
          {isLoading ? "Loading..." : "Start Game"}
        </Button>
      </motion.div>
    </div>
  );
};

export default LandingPage;
