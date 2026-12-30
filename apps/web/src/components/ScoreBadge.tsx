import { TIER_LABELS } from '@/lib/types';

const COLORS: Record<string, string> = {
  top_pick: 'bg-emerald-500/15 text-emerald-300', great_value: 'bg-blue-500/15 text-blue-300',
  worth_considering: 'bg-amber-500/15 text-amber-300', proceed_with_caution: 'bg-slate-500/20 text-slate-300',
};

export default function ScoreBadge({ score, tier, size = 'sm' }: { score: number; tier: string; size?: 'sm' | 'lg' }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full whitespace-nowrap ${COLORS[tier] ?? COLORS.proceed_with_caution} ${size === 'lg' ? 'px-4 py-1.5 text-base' : 'px-2.5 py-0.5 text-xs'}`}>
      <strong className={size === 'lg' ? 'text-2xl' : 'text-sm'}>{Math.round(score)}</strong>
      {TIER_LABELS[tier] ?? 'Be careful'}
    </span>
  );
}
