import { useCallback, useState } from 'react';
import Header from '@/components/layout/Header';
import AdSlot from '@/components/layout/AdSlot';
import GameBoard from '@/components/game/GameBoard';
import StatsModal from '@/components/game/StatsModal';
import LeaderboardModal from '@/components/game/LeaderboardModal';
import AuthModal from '@/components/game/AuthModal';
import HowToPlay from '@/components/game/HowToPlay';
import { liveStreak, loadStats } from '@/services/stats';
import { todayKey } from '@/services/game';
import { isMuted, setMuted } from '@/services/feel';
import { Volume2, VolumeX } from 'lucide-react';

export default function Index() {
  const [stats, setStats] = useState(loadStats);
  const [showStats, setShowStats] = useState(false);
  const [showBoard, setShowBoard] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [muted, setMutedState] = useState(isMuted);

  const toggleSound = useCallback(() => {
    setMutedState((m) => {
      setMuted(!m);
      return !m;
    });
  }, []);

  const closeHelp = useCallback(() => setShowHelp(false), []);

  return (
    <div className="min-h-dvh flex flex-col">
      <Header
        streak={liveStreak(stats, todayKey())}
        onStats={() => setShowStats(true)}
        onHelp={() => setShowHelp(true)}
        onLeaderboard={() => setShowBoard(true)}
        onAuth={() => setShowAuth(true)}
      />

      <main className="flex-1 w-full max-w-lg mx-auto px-3 py-3 flex flex-col gap-4">
        <GameBoard
          onStatsChanged={() => setStats(loadStats())}
          onShowStats={() => setShowStats(true)}
        />

        {/* Ads live below the game so the puzzle is always the first thing you see */}
        <AdSlot variant="banner" slot={import.meta.env.VITE_AD_SLOT_TOP} className="mt-2" />
        <AdSlot variant="rect" slot={import.meta.env.VITE_AD_SLOT_BOTTOM} />
      </main>

      <footer className="py-5 flex items-center justify-center gap-3 text-xs text-muted-foreground">
        <span>New car every day at midnight</span>
        <span aria-hidden="true">·</span>
        <button
          onClick={toggleSound}
          aria-pressed={!muted}
          className="flex items-center gap-1 hover:text-foreground transition-colors"
        >
          {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          {muted ? 'Sound off' : 'Sound on'}
        </button>
      </footer>

      <StatsModal open={showStats} stats={stats} onClose={() => setShowStats(false)} />
      <LeaderboardModal
        open={showBoard}
        onClose={() => setShowBoard(false)}
        onNeedAuth={() => {
          setShowBoard(false);
          setShowAuth(true);
        }}
      />
      <AuthModal open={showAuth} onClose={() => setShowAuth(false)} />
      <HowToPlay open={showHelp} onClose={closeHelp} />
    </div>
  );
}
