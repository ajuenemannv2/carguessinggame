import { useRef, useCallback } from 'react';

const audioCache: Record<string, HTMLAudioElement> = {};
let hasUserInteracted = false;

// Function to handle user interaction
const handleUserInteraction = () => {
  hasUserInteracted = true;
  // Remove event listeners after first interaction
  document.removeEventListener('click', handleUserInteraction);
  document.removeEventListener('keydown', handleUserInteraction);
  document.removeEventListener('touchstart', handleUserInteraction);
};

// Add event listeners for user interaction
document.addEventListener('click', handleUserInteraction);
document.addEventListener('keydown', handleUserInteraction);
document.addEventListener('touchstart', handleUserInteraction);

export default function useSound(filename: string) {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  if (!audioCache[filename]) {
    audioCache[filename] = new Audio(`/sounds/${filename}`);
    audioCache[filename].preload = 'auto';
  }

  audioRef.current = audioCache[filename];

  const play = useCallback(() => {
    if (!audioRef.current) return;

    // Only play if user has interacted with the page
    if (!hasUserInteracted) {
      console.log('Sound playback prevented: waiting for user interaction');
      return;
    }

    try {
      audioRef.current.currentTime = 0;
      audioRef.current.volume = 0.5;
      audioRef.current.play().catch(error => {
        console.warn('Sound playback failed:', error);
      });
    } catch (error) {
      console.warn('Sound playback error:', error);
    }
  }, []);

  return play;
} 