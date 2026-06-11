import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { X, Mail } from 'lucide-react';

export default function AuthModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { session, username, signInWithEmail, signOut } = useAuth();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const submit = async () => {
    if (!email.includes('@') || busy) return;
    setBusy(true);
    setError(null);
    const err = await signInWithEmail(email);
    setBusy(false);
    if (err) setError(err);
    else setSent(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4" onClick={onClose}>
      <div
        className="w-full sm:max-w-sm bg-card border border-border rounded-t-2xl sm:rounded-2xl p-5 safe-bottom"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg">{session ? 'Your account' : 'Sign in'}</h2>
          <button onClick={onClose} aria-label="Close" className="text-muted-foreground p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        {session ? (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Signed in as <span className="text-foreground font-display">{username ?? session.user.email}</span>
            </p>
            <p className="text-xs text-muted-foreground">
              Share your username so friends can add you to their leaderboard.
            </p>
            <button
              onClick={async () => {
                await signOut();
                onClose();
              }}
              className="w-full rounded-lg bg-secondary text-foreground font-display py-3 text-sm"
            >
              Sign out
            </button>
          </div>
        ) : sent ? (
          <div className="text-center py-6 space-y-2">
            <Mail className="w-8 h-8 text-primary mx-auto" />
            <p className="text-sm">Magic link sent to <span className="font-display">{email}</span></p>
            <p className="text-xs text-muted-foreground">Check your inbox and tap the link to sign in.</p>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">
              No password needed — we email you a sign-in link. Your streaks and results sync across devices and you
              join the leaderboards.
            </p>
            <input
              type="email"
              inputMode="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && submit()}
              placeholder="you@example.com"
              className="w-full rounded-lg bg-secondary border border-border px-3 py-3 text-sm outline-none focus:border-primary/70"
            />
            {error && <p className="text-xs text-destructive">{error}</p>}
            <button
              onClick={submit}
              disabled={busy}
              className="w-full rounded-lg bg-primary text-primary-foreground font-display py-3 text-sm disabled:opacity-60"
            >
              {busy ? 'Sending…' : 'Send magic link'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
