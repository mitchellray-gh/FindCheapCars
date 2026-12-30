'use client';
import { useEffect, useMemo, useState } from 'react';
import { buildSearchLinks } from '@/lib/search-links';

export default function MoreSites({ make, model, maxPrice }: { make?: string; model?: string; maxPrice?: number }) {
  const [zip, setZip] = useState('');
  const [city, setCity] = useState('');
  useEffect(() => {
    try { setZip(localStorage.getItem('autofind:zip') ?? ''); setCity(localStorage.getItem('autofind:craigslist') ?? ''); } catch { /* storage blocked */ }
  }, []);
  const save = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* storage blocked */ } };
  const links = useMemo(() => buildSearchLinks({ make, model, maxPrice, zip: /^\d{5}$/.test(zip) ? zip : undefined, craigslistCity: city }), [make, model, maxPrice, zip, city]);
  const what = [make, model].filter(Boolean).join(' ') || 'used cars';

  return (
    <section className="card p-5">
      <h2 className="text-lg font-semibold text-white">Search more sites</h2>
      <p className="text-sm text-slate-400 mt-1">Opens each site with a search for {what}{maxPrice ? ` under $${maxPrice.toLocaleString()}` : ''}, as far as the site allows. Found one you like? Run it through <a href="/check" className="text-blue-400 hover:text-blue-300">Check a car</a>.</p>
      <div className="grid grid-cols-2 gap-3 mt-4 max-w-md">
        <label className="text-sm text-slate-300">ZIP code
          <input className="input-field mt-1" inputMode="numeric" value={zip} onChange={(e) => { const z = e.target.value.replace(/\D/g, '').slice(0, 5); setZip(z); save('autofind:zip', z); }} />
        </label>
        <label className="text-sm text-slate-300">Craigslist city
          <input className="input-field mt-1" placeholder="chicago" value={city} onChange={(e) => { setCity(e.target.value); save('autofind:craigslist', e.target.value); }} />
        </label>
      </div>
      <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 mt-4">
        {links.map((l) => (
          <li key={l.name}>
            <a href={l.url} target="_blank" rel="noopener noreferrer" className="block rounded-lg border border-slate-700 px-4 py-3 hover:border-blue-500 transition-colors">
              <span className="block font-medium text-white">{l.name}</span>
              <span className="block text-xs text-slate-400">{l.note}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
