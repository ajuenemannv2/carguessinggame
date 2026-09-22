import { BarChart3, Flame, HelpCircle, Trophy, User } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import Wordmark from '@/components/logo/Wordmark';

interface Props {
  streak: number;
  onStats: () => void;
  onHelp: () => void;
  onLeaderboard: () => void;
  onAuth: () => void;
}

export default function Header({ streak, onStats, onHelp, onLeaderboard, onAuth }: Props) {
  const { session } = useAuth();
  const btn = 'p-1.5 sm:p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors';

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="max-w-lg mx-auto flex items-center justify-between gap-2 px-3 h-14">
        <h1 className="text-[15px] sm:text-lg whitespace-nowrap">
          <Wordmark />
        </h1>

        <div className="flex items-center shrink-0">
          <button onClick={onHelp} className={btn} aria-label="How to play">
            <HelpCircle className="w-5 h-5" />
          </button>
          <button onClick={onLeaderboard} className={btn} aria-label="Leaderboard">
            <Trophy className="w-5 h-5" />
          </button>
          {/* The streak doubles as the stats button once you have one */}
          {streak > 0 ? (
            <button
              onClick={onStats}
              className="mx-0.5 flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-1 text-sm font-bold text-primary"
              aria-label={`${streak}-day streak. Open stats`}
            >
              <Flame className="w-4 h-4" />
              <span className="font-mono-dash">{streak}</span>
            </button>
          ) : (
            <button onClick={onStats} className={btn} aria-label="Stats">
              <BarChart3 className="w-5 h-5" />
            </button>
          )}
          <button onClick={onAuth} className={btn} aria-label="Account">
            <User className={`w-5 h-5 ${session ? 'text-primary' : ''}`} />
          </button>
        </div>
      </div>
    </header>
  );
}
