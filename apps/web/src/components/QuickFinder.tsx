'use client';
import { useState } from 'react';

const BUDGETS = [5000, 8000, 10000, 12000, 15000];
const NEEDS: Array<{ label: string; params: Record<string, string> }> = [
  { label: 'Anything reliable', params: {} },
  { label: 'Daily commuter', params: { bodyStyle: 'Sedan', mileageMax: '120000' } },
  { label: 'Family SUV', params: { bodyStyle: 'SUV' } },
  { label: 'Snow and bad roads', params: { drivetrain: 'AWD,4WD' } },
  { label: 'Truck', params: { bodyStyle: 'Truck' } },
  { label: 'Low miles', params: { mileageMax: '80000' } },
];

const chip = (on: boolean) => `min-h-11 px-4 rounded-full text-sm font-medium border transition-colors ${on ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'}`;

export default function QuickFinder({ onPick, budget: initial }: { onPick: (params: Record<string, string>) => void; budget?: string | null }) {
  const [budget, setBudget] = useState<number | null>(Number(initial) || null);
  const [need, setNeed] = useState<number | null>(null);
  const apply = (b: number | null, n: number) => onPick({ ...(b ? { priceMax: String(b) } : {}), hideSerious: '1', ...NEEDS[n].params });

  return (
    <section className="card p-5 sm:p-6 space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-white text-balance">Find a cheap car that won’t let you down</h1>
        <p className="text-slate-400 mt-1">Pick a budget and what you need. We’ll leave out cars with serious known problems.</p>
      </div>
      <fieldset>
        <legend className="text-sm text-slate-300 mb-2">Most you want to spend</legend>
        <div className="flex flex-wrap gap-2">
          {BUDGETS.map((b) => (
            <button key={b} type="button" aria-pressed={budget === b} className={chip(budget === b)} onClick={() => { setBudget(b); apply(b, need ?? 0); }}>${b.toLocaleString()}</button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="text-sm text-slate-300 mb-2">What you need it for</legend>
        <div className="flex flex-wrap gap-2">
          {NEEDS.map((n, i) => (
            <button key={n.label} type="button" aria-pressed={need === i} className={chip(need === i)} onClick={() => { setNeed(i); apply(budget, i); }}>{n.label}</button>
          ))}
        </div>
      </fieldset>
    </section>
  );
}
