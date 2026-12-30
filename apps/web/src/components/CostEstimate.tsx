'use client';
import { useState } from 'react';
import { money } from '@/lib/types';

export default function CostEstimate({ price, mpgCity, mpgHighway }: { price: number; mpgCity: number | null; mpgHighway: number | null }) {
  const listedMpg = mpgCity && mpgHighway ? Math.round(1 / (0.55 / mpgCity + 0.45 / mpgHighway)) : null;
  const [v, setV] = useState({ tax: '7', fees: '300', miles: '12000', gas: '3.25', mpg: String(listedMpg ?? 25), insurance: '1500', repairs: '1000', years: '3' });
  const n = (k: keyof typeof v) => Number(v[k]) || 0;
  const upfront = price * (1 + n('tax') / 100) + n('fees');
  const yearly = (n('mpg') ? (n('miles') / n('mpg')) * n('gas') : 0) + n('insurance') + n('repairs');
  const years = Math.max(1, n('years'));
  const total = upfront + yearly * years;

  const field = (k: keyof typeof v, label: string) => (
    <label className="text-xs text-slate-400">{label}
      <input className="input-field mt-1" inputMode="decimal" value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value.replace(/[^\d.]/g, '') })} />
    </label>
  );
  return (
    <section className="card p-5">
      <h2 className="font-semibold text-white">What it really costs</h2>
      <p className="text-2xl font-bold text-white mt-2 tabular-nums">{money(total / (years * 12))}<span className="text-sm font-normal text-slate-400"> a month over {years} {years === 1 ? 'year' : 'years'}</span></p>
      <p className="text-sm text-slate-400 mt-1">{money(upfront)} to buy it, then about {money(yearly)} a year. Not counting what you get back when you sell.</p>
      <details className="mt-3"><summary className="cursor-pointer text-sm text-blue-400">Change the numbers</summary>
        <div className="grid grid-cols-2 gap-3 mt-3">
          {field('tax', 'Sales tax %')}{field('fees', 'Title and fees $')}{field('miles', 'Miles a year')}{field('mpg', listedMpg ? 'MPG (from listing)' : 'MPG (a guess)')}
          {field('gas', 'Gas $ a gallon')}{field('insurance', 'Insurance $ a year')}{field('repairs', 'Repairs $ a year')}{field('years', 'Years you’ll keep it')}
        </div>
        <p className="text-xs text-slate-500 mt-2">These start as rough placeholders. Put in your own quotes.</p>
      </details>
    </section>
  );
}
