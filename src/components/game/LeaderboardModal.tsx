import { useEffect, useState } from 'react';
import { fetchLeaderboard, addFriendByUsername, type LeaderboardRow } from '@/services/stats';
import { useAuth } from '@/context/AuthContext';
import { X, UserPlus, Trophy } from 'lucide-react';

export default function LeaderboardModal({
  open,
  onClose,
  onNeedAuth,
}: {
  open: boolean;
  onClose: () => void;
  onNeedAuth: () => void;
}) {
  const { session, username } = useAuth();
  const [tab, setTab] = useState<'friends' | 'global'>('friends');
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [friendName, setFriendName] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    fetchLeaderboard(tab === 'friends')
      .then(setRows)
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, [open, tab, session]);

  if (!open) return null;

  const addFriend = async () => {
    if (!friendName.trim()) return;
    const err = await addFriendByUsername(friendName);
    setMsg(err ?? 'Added!');
    if (!err) {
      setFriendName('');
      fetchLeaderboard(true).then(setRows);
    }
    setTimeout(() => setMsg(null), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4" onClick={onClose}>
      <div
        className="w-full sm:max-w-md bg-card border border-border rounded-t-2xl sm:rounded-2xl p-5 safe-bottom max-h-[85dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg flex items-center gap-2">
            <Trophy className="w-4 h-4 text-primary" /> Leaderboard
          </h2>
          <button onClick={onClose} aria-label="Close" className="text-muted-foreground p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex rounded-lg bg-secondary p-1 mb-4">
          {(['friends', 'global'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 rounded-md py-2 text-xs font-display uppercase tracking-wider transition-colors ${
                tab === t ? 'bg-card text-foreground' : 'text-muted-foreground'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {!session && tab === 'friends' ? (
          <div className="text-center py-8 space-y-3">
            <p className="text-sm text-muted-foreground">Sign in to compare with friends.</p>
            <button
              onClick={onNeedAuth}
              className="rounded-lg bg-primary text-primary-foreground font-display px-6 py-2.5 text-sm"
            >
              Sign in
            </button>
          </div>
        ) : (
          <>
            {tab === 'friends' && session && (
              <div className="flex gap-2 mb-3">
                <input
                  value={friendName}
                  onChange={(e) => setFriendName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addFriend()}
                  placeholder="Add by username"
                  className="flex-1 rounded-lg bg-secondary border border-border px-3 py-2 text-sm outline-none focus:border-primary/70"
                />
                <button
                  onClick={addFriend}
                  aria-label="Add friend"
                  className="rounded-lg bg-secondary border border-border px-3 text-muted-foreground"
                >
                  <UserPlus className="w-4 h-4" />
                </button>
              </div>
            )}
            {msg && <p className="text-xs text-primary mb-2">{msg}</p>}

            <div className="overflow-y-auto scrollbar-none -mx-1 px-1">
              {loading ? (
                <p className="text-center text-sm text-muted-foreground py-8">Loading…</p>
              ) : rows.length === 0 ? (
                <p className="text-center text-sm text-muted-foreground py-8">No results yet.</p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-[10px] uppercase tracking-widest text-muted-foreground">
                      <th className="text-left font-normal pb-2">Player</th>
                      <th className="text-right font-normal pb-2">Wins</th>
                      <th className="text-right font-normal pb-2">Avg</th>
                      <th className="text-right font-normal pb-2">Streak</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r, i) => (
                      <tr key={r.user_id} className="border-t border-border/60">
                        <td className="py-2.5">
                          <span className="font-mono-dash text-xs text-muted-foreground mr-2">{i + 1}</span>
                          <span className={`font-display ${r.username === username ? 'text-primary' : ''}`}>
                            {r.display_name || r.username}
                          </span>
                        </td>
                        <td className="text-right font-mono-dash">{r.wins}</td>
                        <td className="text-right font-mono-dash text-muted-foreground">{r.avg_guesses ?? '—'}</td>
                        <td className="text-right font-mono-dash">{r.current_streak}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
