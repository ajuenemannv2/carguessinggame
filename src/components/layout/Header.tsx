import { BarChart3, HelpCircle, Trophy, User } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import Wordmark from '@/components/logo/Wordmark';

interface Props {
  onStats: () => void;
  onHelp: () => void;
  onLeaderboard: () => void;
  onAuth: () => void;
}

export default function Header({ onStats, onHelp, onLeaderboard, onAuth }: Props) {
  const { session } = useAuth();
  const btn =
    'live p-2 rounded-md text-muted-foreground hover:text-foreground transition-colors';

  return (
    <header className="carbon-strip border-b border-border/70">
      <div className="max-w-lg mx-auto flex items-center justify-between px-3 py-2.5">
        <button onClick={onHelp} className={btn} aria-label="How to play">
          <HelpCircle className="w-5 h-5" />
        </button>

        <h1 className="idle-drift-slow text-base sm:text-lg">
          <Wordmark />
        </h1>

        <div className="flex items-center">
          <button onClick={onLeaderboard} className={btn} aria-label="Leaderboard">
            <Trophy className="w-5 h-5" />
          </button>
          <button onClick={onStats} className={btn} aria-label="Stats">
            <BarChart3 className="w-5 h-5" />
          </button>
          <button onClick={onAuth} className={btn} aria-label="Account">
            <User className={`w-5 h-5 ${session ? 'text-primary' : ''}`} />
          </button>
        </div>
      </div>
      {/* night-road horizon */}
      <div className="touge-line" aria-hidden="true" />
    </header>
  );
}
