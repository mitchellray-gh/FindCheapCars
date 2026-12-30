'use client';
import { useState } from 'react';
import BuyerChecklist from '@/components/BuyerChecklist';
import ReliabilityReport from '@/components/ReliabilityReport';
import type { ReliabilityReport as Report } from '@/lib/db/reliability-service';

const EMPTY = { vin: '', make: '', model: '', year: '', engine: '', transmission: '' };
type Query = { vin?: string; make?: string; model?: string; year?: number; engine?: string; transmission?: string };

export default function CheckPage() {
  const [mode, setMode] = useState<'vin' | 'car'>('car');
  const [f, setF] = useState(EMPTY);
  const [query, setQuery] = useState<Query | null>(null);
  const [report, setReport] = useState<Report | null>(null);

  const input = (k: keyof typeof EMPTY, label: string, placeholder: string, required = false) => (
    <label className="text-sm text-slate-300">{label}
      <input className="input-field mt-1" required={required} placeholder={placeholder} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
    </label>
  );
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setReport(null);
    setQuery(mode === 'vin' ? { vin: f.vin.trim() } : { make: f.make.trim(), model: f.model.trim(), year: Number(f.year), engine: f.engine.trim(), transmission: f.transmission });
  };
  const tab = (on: boolean) => `min-h-11 px-4 text-sm font-medium border-b-2 ${on ? 'border-blue-500 text-white' : 'border-transparent text-slate-400 hover:text-white'}`;

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-white">Check a car</h1>
        <p className="text-slate-400 mt-1">Found one on Facebook, Craigslist or a dealer lot? See its known problems, owner complaints and recalls.</p>
      </div>
      <form onSubmit={submit} className="card p-5 space-y-4">
        <div className="flex border-b border-slate-800">
          <button type="button" aria-pressed={mode === 'car'} className={tab(mode === 'car')} onClick={() => setMode('car')}>Make and model</button>
          <button type="button" aria-pressed={mode === 'vin'} className={tab(mode === 'vin')} onClick={() => setMode('vin')}>VIN</button>
        </div>
        {mode === 'vin' ? input('vin', 'VIN (17 characters, on the dash or door)', '1HGCP2F3XAA000000', true) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {input('year', 'Year', '2014', true)}{input('make', 'Make', 'Honda', true)}{input('model', 'Model', 'Accord', true)}
            {input('engine', 'Engine (if you know it)', '2.4L')}
            <label className="text-sm text-slate-300">Transmission
              <select className="input-field mt-1" value={f.transmission} onChange={(e) => setF({ ...f, transmission: e.target.value })}>
                <option value="">Not sure</option><option>Automatic</option><option>Manual</option>
              </select>
            </label>
          </div>
        )}
        <button className="btn-primary min-h-11">Check it</button>
      </form>
      {query && <ReliabilityReport {...query} onLoaded={setReport} />}
      {report && <BuyerChecklist extra={report.issues.map((i) => i.beforeYouBuy)} />}
    </div>
  );
}
