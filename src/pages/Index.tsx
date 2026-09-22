import { useCallback, useState } from 'react';

const CRT_KEY = 'wof_crt';
import Header from '@/components/layout/Header';
import AdSlot from '@/components/layout/AdSlot';
import GameBoard from '@/components/game/GameBoard';
import StatsModal from '@/components/game/StatsModal';
import LeaderboardModal from '@/components/game/LeaderboardModal';
import AuthModal from '@/components/game/AuthModal';
import HowToPlay from '@/components/game/HowToPlay';
import { loadStats } from '@/services/stats';
import { isMuted, setMuted } from '@/services/feel';
import { Volume2, VolumeX } from 'lucide-react';

const HELP_SEEN_KEY = 'wof_help_seen';

export default function Index() {
  const [stats, setStats] = useState(loadStats);
  const [showStats, setShowStats] = useState(false);
  const [showBoard, setShowBoard] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [showHelp, setShowHelp] = useState(() => !localStorage.getItem(HELP_SEEN_KEY));
  const [muted, setMutedState] = useState(isMuted);
  const [crt, setCrt] = useState(() => localStorage.getItem(CRT_KEY) !== 'off');

  const toggleCrt = useCallback(() => {
    setCrt((v) => {
      localStorage.setItem(CRT_KEY, v ? 'off' : 'on');
      return !v;
    });
  }, []);

  const toggleSound = useCallback(() => {
    setMutedState((m) => {
      setMuted(!m);
      return !m;
    });
  }, []);

  const closeHelp = useCallback(() => {
    localStorage.setItem(HELP_SEEN_KEY, '1');
    setShowHelp(false);
  }, []);

  return (
    <div className={`min-h-dvh flex flex-col ${crt ? 'crt' : ''}`}>
      <Header
        onStats={() => setShowStats(true)}
        onHelp={() => setShowHelp(true)}
        onLeaderboard={() => setShowBoard(true)}
        onAuth={() => setShowAuth(true)}
      />

      <main className="flex-1 w-full max-w-lg mx-auto px-3 py-4 flex flex-col gap-4">
        <AdSlot variant="banner" slot={import.meta.env.VITE_AD_SLOT_TOP} />

        <GameBoard
          onStatsChanged={() => setStats(loadStats())}
          onShowStats={() => setShowStats(true)}
        />

        <AdSlot variant="rect" slot={import.meta.env.VITE_AD_SLOT_BOTTOM} className="mt-2" />
      </main>

      <footer className="py-4 flex items-center justify-center gap-3">
        <p className="text-[10px] uppercase tracking-widest text-muted-foreground/60">
          A new mystery car every day
        </p>
        <button
          onClick={toggleCrt}
          aria-pressed={crt}
          title="Toggle CRT filter"
          className={`live font-mono-dash text-[9px] uppercase tracking-widest border rounded px-1.5 py-0.5 transition-colors ${
            crt ? 'border-primary/50 text-primary/80' : 'border-border text-muted-foreground/50'
          }`}
        >
          CRT
        </button>
        <button
          onClick={toggleSound}
          aria-pressed={!muted}
          aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
          title={muted ? 'Sound off' : 'Sound on'}
          className={`live border rounded px-1.5 py-0.5 transition-colors ${
            muted ? 'border-border text-muted-foreground/50' : 'border-primary/50 text-primary/80'
          }`}
        >
          {muted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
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
