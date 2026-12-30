'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import RiskNote from '@/components/RiskNote';
import SaveButton from '@/components/SaveButton';
import ScoreBadge from '@/components/ScoreBadge';
import { fetchListings } from '@/lib/api';
import { classifyDrivetrain } from '@/lib/scoring/drivetrain';
import { useSaved } from '@/lib/saved';
import { carTitle, money, type Listing } from '@/lib/types';

const ROWS: Array<[string, (l: Listing) => React.ReactNode]> = [
  ['Price', (l) => <strong className="text-white">{money(l.price)}</strong>],
  ['Overall', (l) => l.score ? <ScoreBadge score={l.score.compositeScore} tier={l.score.tier} /> : 'Not scored'],
  ['Known problems', (l) => <RiskNote issues={l.issues ?? []} />],
  ['Reliability', (l) => l.score ? `${Math.round(l.score.reliabilityScore)} / 100` : '–'],
  ['Value', (l) => l.score ? `${Math.round(l.score.valueScore)} / 100` : '–'],
  ['Miles', (l) => l.mileage?.toLocaleString() ?? 'Not listed'],
  ['Engine', (l) => l.engine ?? 'Not listed'],
  ['Transmission', (l) => l.transmission ?? 'Not listed'],
  ['Drive', (l) => { const t = classifyDrivetrain(l.drivetrain); return t === 'unknown' ? 'Not listed' : t; }],
  ['Where', (l) => [l.dealerCity, l.dealerState].filter(Boolean).join(', ') || 'Not listed'],
  ['Still for sale', (l) => l.isActive ? 'Yes, when last checked' : 'Probably sold'],
];

export default function SavedPage() {
  const { ids } = useSaved();
  const [cars, setCars] = useState<Listing[] | null>(null);
  const [failed, setFailed] = useState(false);
  const key = ids?.join(',');

  useEffect(() => {
    if (key === undefined) return;
    if (!key) { setCars([]); return; }
    fetchListings({ ids: key, limit: 100 }).then((r) => { setCars(r.data); setFailed(false); }).catch(() => setFailed(true));
  }, [key]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Saved cars</h1>
        <p className="text-slate-400 mt-1">Compare them side by side. Saved in this browser only.</p>
      </div>
      {failed ? <p className="card p-5 text-amber-300">Your saved cars could not be loaded. Refresh to try again.</p>
        : !cars ? <p className="text-slate-400">Loading…</p>
        : !cars.length ? <p className="card p-8 text-center text-slate-300">Nothing saved yet. Tap the heart on any car in <Link href="/" className="text-blue-400">the list</Link> to compare it here.</p>
        : (
          <div className="card overflow-x-auto">
            <table className="text-sm">
              <thead><tr><td className="w-32" />{cars.map((c) => (
                <th key={c.id} scope="col" className="p-4 text-left align-top min-w-56">
                  <Link href={`/listing/${c.id}`} className="text-white hover:text-blue-300">{carTitle(c)}</Link>
                  <div className="-ml-3"><SaveButton id={c.id} /></div>
                </th>))}</tr></thead>
              <tbody>{ROWS.map(([label, cell]) => (
                <tr key={label} className="border-t border-slate-800"><th scope="row" className="p-4 text-left font-normal text-slate-400 align-top">{label}</th>
                  {cars.map((c) => <td key={c.id} className="p-4 text-slate-200 align-top">{cell(c)}</td>)}</tr>))}</tbody>
            </table>
          </div>
        )}
    </div>
  );
}
