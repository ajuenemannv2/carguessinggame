import { useRef } from 'react';

const audioCache: Record<string, HTMLAudioElement> = {};

export default function useSound(filename: string) {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  if (!audioCache[filename]) {
    audioCache[filename] = new Audio(`/sounds/${filename}`);
    audioCache[filename].preload = 'auto';
  }

  audioRef.current = audioCache[filename];

  function play() {
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.volume = 0.5;
      audioRef.current.play();
    }
  }

  return play;
} 