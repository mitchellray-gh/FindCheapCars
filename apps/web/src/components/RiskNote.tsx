import type { IssueSummary } from '@/lib/types';

/** One-line summary of known problems, worded so "we don't know" never reads as "it's fine". */
export default function RiskNote({ issues }: { issues: IssueSummary[] }) {
  const top = issues[0];
  if (!top) return <p className="text-xs text-slate-400">No known pattern on our list</p>;
  const more = issues.length > 1 ? ` (+${issues.length - 1} more)` : '';
  if (top.certainty === 'possible') return <p className="text-xs text-amber-300">Check which {top.component === 'Transmission' ? 'transmission' : 'engine'} it has: {top.title}{more}</p>;
  return <p className={`text-xs font-medium ${top.severity === 'serious' ? 'text-red-400' : 'text-amber-300'}`}>{top.severity === 'serious' ? 'Serious known problem: ' : 'Known problem: '}{top.title}{more}</p>;
}
