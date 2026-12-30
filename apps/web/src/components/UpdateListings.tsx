'use client';
import { useEffect, useState } from 'react';
import { fetchSources, triggerScrape } from '@/lib/api';

type Source = Awaited<ReturnType<typeof fetchSources>>[number];
interface Result { found: number; new: number; perSource: Array<{ source: string; label: string; found: number; error: string | null }> }

export default function UpdateListings({ onComplete }: { onComplete: () => void }) {
  const [open, setOpen] = useState(false);
  const [sources, setSources] = useState<Source[]>([]);
  const [source, setSource] = useState('all');
  const [zipCode, setZipCode] = useState('');
  const [maxPrice, setMaxPrice] = useState('15000');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    fetchSources().then(setSources).catch(() => setSources([]));
    try { setZipCode((z) => z || localStorage.getItem('autofind:zip') || ''); } catch { /* storage blocked */ }
  }, [open]);

  const run = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{5}$/.test(zipCode)) { setError('Enter a 5-digit ZIP code.'); return; }
    try { localStorage.setItem('autofind:zip', zipCode); } catch { /* storage blocked */ }
    setLoading(true); setError(null); setResult(null);
    try {
      setResult(await triggerScrape({ source, zipCode, maxPages: 3, maxPrice: Number(maxPrice) || 15000 }));
      onComplete();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    } finally { setLoading(false); }
  };

  const notReady = sources.filter((s) => !s.ready);
  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen((x) => !x)} aria-expanded={open} className="btn-secondary min-h-11">Get new listings</button>
      {open && (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setOpen(false)} />
          <form onSubmit={run} className="fixed inset-x-4 bottom-4 max-h-[85vh] overflow-y-auto sm:absolute sm:inset-x-auto sm:bottom-auto sm:right-0 sm:mt-2 sm:w-80 card p-4 z-30 space-y-3">
            <label className="block text-sm text-slate-300">ZIP code
              <input value={zipCode} inputMode="numeric" className="input-field mt-1" onChange={(e) => setZipCode(e.target.value.replace(/\D/g, '').slice(0, 5))} />
            </label>
            <label className="block text-sm text-slate-300">Most you want to spend
              <input value={maxPrice} inputMode="numeric" className="input-field mt-1" onChange={(e) => setMaxPrice(e.target.value.replace(/\D/g, ''))} />
            </label>
            <label className="block text-sm text-slate-300">Site
              <select value={source} onChange={(e) => setSource(e.target.value)} className="input-field mt-1">
                <option value="all">All available sites</option>
                {sources.filter((s) => s.ready).map((s) => <option key={s.name} value={s.name}>{s.label}</option>)}
              </select>
            </label>
            <button disabled={loading} className="btn-primary w-full min-h-11 disabled:opacity-60">{loading ? 'Searching sites…' : 'Search'}</button>
            <div aria-live="polite" className="space-y-1 text-sm">
              {loading && <p className="text-slate-400">This can take a minute or more.</p>}
              {error && <p className="text-red-400">{error}</p>}
              {result && result.perSource.every((s) => s.error) && <p className="text-red-400">No site could be searched. Try “Search more sites” on the main page.</p>}
              {result?.perSource.some((s) => !s.error) && <p className="text-emerald-300">Found {result.found} cars, {result.new} new.</p>}
              {result?.perSource.filter((s) => s.error).map((s) => <p key={s.source} className="text-amber-300">{s.error!.startsWith(s.label) ? s.error : `${s.label}: ${s.error}`}</p>)}
            </div>
            {notReady.length > 0 && (
              <details className="text-xs text-slate-400">
                <summary className="cursor-pointer">{notReady.length} more {notReady.length === 1 ? 'site' : 'sites'} can be turned on</summary>
                <ul className="mt-2 space-y-1">{notReady.map((s) => <li key={s.name}><span className="text-slate-300">{s.label}</span>: {s.reason}</li>)}</ul>
              </details>
            )}
          </form>
        </>
      )}
    </div>
  );
}
