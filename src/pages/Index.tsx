import { useState, useEffect, useMemo, lazy, Suspense } from "react";
import { Card } from "@/components/ui/card";
import LandingPage from "@/components/LandingPage";
import { motion, AnimatePresence } from "framer-motion";
import LoadingSpinner from "@/components/LoadingSpinner";
import { ErrorBoundary } from "@/components/ErrorBoundary";

// Lazy load the GameBoard component to improve initial page load
const GameBoard = lazy(() => import("@/components/GameBoard"));

const Index = () => {
  const [gameStarted, setGameStarted] = useState(false);
  const [gameBoardLoaded, setGameBoardLoaded] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  
  // Generate stars once and reuse - avoids recreating them on every render
  const starElements = useMemo(() => {
    return Array.from({ length: 60 }).map((_, i) => ({
      key: i,
      left: `${Math.random() * 100}%`,
      top: `${Math.random() * 100}%`,
      width: `${Math.random() * 2 + 1}px`,
      height: `${Math.random() * 2 + 1}px`,
      animationDelay: `${Math.random() * 3}s`,
    }));
  }, []);
  
  // Preload GameBoard component
  useEffect(() => {
    let isMounted = true;
    
    const preloadGameBoard = async () => {
      try {
        // Start loading the gameboard data in the background
        await import("@/components/GameBoard");
        if (isMounted) setGameBoardLoaded(true);
      } catch (error) {
        console.error("Failed to preload GameBoard:", error);
      }
    };
    
    preloadGameBoard();
    
    return () => {
      isMounted = false;
    };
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
        {starElements.map((star) => (
          <div
            key={star.key}
            className="star"
            style={{
              left: star.left,
              top: star.top,
              width: star.width,
              height: star.height,
              animationDelay: star.animationDelay,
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
                <ErrorBoundary fallback={<div className="p-8 text-center text-red-400">Something went wrong in the game. Please refresh the page.</div>}>
                  <Suspense fallback={
                    <div className="flex items-center justify-center h-[600px]">
                      <div className="text-center">
                        <LoadingSpinner size="large" />
                        <p className="mt-4 text-cyan-200 font-orbitron">Loading game...</p>
                      </div>
                    </div>
                  }>
                    <GameBoard onResetGame={resetGame} />
                  </Suspense>
                </ErrorBoundary>
              </motion.div>
            )}
          </AnimatePresence>
        </Card>
      </div>
      
      {/* Footer with fixed height */}
      <footer className="mt-6 text-center text-sm text-gray-500 z-10 relative min-h-[40px]">
        <p>CARTEXTO &copy; {new Date().getFullYear()}</p>
      </footer>
    </div>
  );
};

export default Index;
