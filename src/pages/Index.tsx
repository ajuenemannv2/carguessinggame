import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import LandingPage from "@/components/LandingPage";
import GameBoard from "@/components/GameBoard";
import { motion, AnimatePresence } from "framer-motion";

const Index = () => {
  const [gameStarted, setGameStarted] = useState(false);
  const [gameBoardLoaded, setGameBoardLoaded] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  
  // Preload GameBoard component
  useEffect(() => {
    const preloadGameBoard = async () => {
      try {
        // Start loading the gameboard data in the background
        const gameBoardModule = await import("@/components/GameBoard");
        setGameBoardLoaded(true);
      } catch (error) {
        console.error("Failed to preload GameBoard:", error);
      }
    };
    
    preloadGameBoard();
  }, []);
  
  const startGame = () => {
    setIsTransitioning(true);
    setTimeout(() => {
      setGameStarted(true);
      setIsTransitioning(false);
    }, 500); // Match this with the animation duration
  };
  
  const resetGame = () => {
    setIsTransitioning(true);
    setTimeout(() => {
      setGameStarted(false);
      setIsTransitioning(false);
    }, 500);
  };
  
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <div className="galaxy-bg">
        {Array.from({ length: 60 }).map((_, i) => (
          <div
            key={i}
            className="star"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              width: `${Math.random() * 2 + 1}px`,
              height: `${Math.random() * 2 + 1}px`,
              animationDelay: `${Math.random() * 3}s`,
            }}
          />
        ))}
      </div>
      <div className="infinite-grid" />
      
      {/* Main content container with fixed dimensions */}
      <div className="w-full max-w-3xl min-h-[600px] relative z-10">
        <Card className="w-full h-full bg-opacity-80 bg-transparent shadow-none rounded-lg overflow-visible border-none">
          <AnimatePresence mode="wait">
            {!gameStarted ? (
              <motion.div
                key="landing"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.5, ease: "easeInOut" }}
                className="w-full h-full"
              >
                <LandingPage onStartGame={startGame} />
              </motion.div>
            ) : (
              <motion.div
                key="gameboard"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.5, ease: "easeInOut" }}
                className="w-full h-full"
              >
                <GameBoard onResetGame={resetGame} />
              </motion.div>
            )}
          </AnimatePresence>
        </Card>
      </div>
      
      {/* Footer with fixed height */}
      <footer className="mt-6 text-center text-sm text-gray-500 z-10 relative min-h-[40px]">
        <p>CARTEXTO &copy; 2025</p>
      </footer>
    </div>
  );
};

export default Index;
