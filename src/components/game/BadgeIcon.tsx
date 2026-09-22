import { Crown, Flame, Gauge, RotateCcw, Star, Target, Timer, Trophy, Zap } from 'lucide-react';
import type { Badge } from '@/services/achievements';

const ICONS = {
  target: Target,
  zap: Zap,
  flame: Flame,
  crown: Crown,
  gauge: Gauge,
  timer: Timer,
  rotate: RotateCcw,
  trophy: Trophy,
  star: Star,
};

export default function BadgeIcon({ icon, className }: { icon: Badge['icon']; className?: string }) {
  const Icon = ICONS[icon];
  return <Icon className={className} />;
}
