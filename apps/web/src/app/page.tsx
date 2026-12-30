'use client';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import FilterPanel from '@/components/FilterPanel';
import ListingCard from '@/components/ListingCard';
import MoreSites from '@/components/MoreSites';
import QuickFinder from '@/components/QuickFinder';
import UpdateListings from '@/components/UpdateListings';
import { fetchListings } from '@/lib/api';
import type { Listing } from '@/lib/types';

const LIMIT = 20;
const SORTS: Array<[string, string]> = [['composite_score:desc', 'Best overall'], ['price:asc', 'Lowest price'], ['reliability_score:desc', 'Most reliable'], ['mileage:asc', 'Fewest miles'], ['model_year:desc', 'Newest']];
const NOT_FILTERS = ['page', 'sortBy', 'sortOrder'];

function Home() {
  const router = useRouter();
  const params = useSearchParams();
  const qs = params.toString();
  const [state, setState] = useState<{ cars: Listing[]; total: number; status: 'loading' | 'ready' | 'error' }>({ cars: [], total: 0, status: 'loading' });
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const page = Math.max(1, Number(params.get('page')) || 1);

  useEffect(() => {
    let live = true;
    setState((s) => ({ ...s, status: 'loading' }));
    fetchListings({ ...Object.fromEntries(new URLSearchParams(qs)), limit: LIMIT })
      .then((r) => { if (live) setState({ cars: r.data, total: r.total, status: 'ready' }); })
      .catch(() => { if (live) setState({ cars: [], total: 0, status: 'error' }); });
    return () => { live = false; };
  }, [qs, refresh]);

  // The address bar holds every filter, so searches can be bookmarked and shared.
  const go = useCallback((next: URLSearchParams) => router.push(next.size ? `/?${next}` : '/', { scroll: false }), [router]);
  const change = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(qs);
    if (!('page' in changes)) next.delete('page');
    for (const [k, val] of Object.entries(changes)) val === null ? next.delete(k) : next.set(k, val);
    go(next);
  };

  const filterCount = [...params.keys()].filter((k) => !NOT_FILTERS.includes(k)).length;
  const pages = Math.ceil(state.total / LIMIT);
  const sort = `${params.get('sortBy') ?? 'composite_score'}:${params.get('sortOrder') ?? 'desc'}`;

  return (
    <div className="space-y-6">
      <QuickFinder budget={params.get('priceMax')} onPick={(p) => go(new URLSearchParams(p))} />

      <div className="flex gap-6 items-start">
        <FilterPanel values={params} onChange={change} onClear={() => go(new URLSearchParams())} open={filtersOpen} onClose={() => setFiltersOpen(false)} />
        <div className="flex-1 min-w-0 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-slate-300 mr-auto" aria-live="polite">{state.status === 'loading' ? 'Loading…' : `${state.total.toLocaleString()} ${state.total === 1 ? 'car' : 'cars'}`}</p>
            <button type="button" onClick={() => setFiltersOpen(true)} className="btn-secondary min-h-11 lg:hidden">Filters{filterCount > 0 && ` (${filterCount})`}</button>
            <select aria-label="Sort by" value={sort} className="input-field !w-auto !pr-10 min-h-11" onChange={(e) => { const [sortBy, sortOrder] = e.target.value.split(':'); change({ sortBy, sortOrder }); }}>
              {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            <UpdateListings onComplete={() => setRefresh((n) => n + 1)} />
          </div>

          {state.status === 'error' ? (
            <p className="card p-8 text-center text-amber-300">The car list could not be loaded. If you just deployed, check that the database settings are in place.</p>
          ) : state.status === 'ready' && !state.cars.length ? (
            <div className="card p-8 text-center">
              <p className="text-white font-medium">{filterCount ? 'No cars match those filters' : 'No cars yet'}</p>
              <p className="text-slate-400 text-sm mt-1">{filterCount ? 'Try a higher budget or fewer filters, or search the sites below.' : 'Use “Get new listings” to search near you.'}</p>
            </div>
          ) : (
            <ul className={`space-y-3 transition-opacity ${state.status === 'loading' ? 'opacity-50' : ''}`}>{state.cars.map((c) => <ListingCard key={c.id} car={c} />)}</ul>
          )}

          {pages > 1 && (
            <nav className="flex items-center justify-between" aria-label="Pages">
              <button type="button" disabled={page <= 1} onClick={() => change({ page: String(page - 1) })} className="btn-secondary min-h-11 disabled:opacity-40">Previous</button>
              <span className="text-sm text-slate-400">Page {page} of {pages}</span>
              <button type="button" disabled={page >= pages} onClick={() => change({ page: String(page + 1) })} className="btn-secondary min-h-11 disabled:opacity-40">Next</button>
            </nav>
          )}
        </div>
      </div>

      <MoreSites make={params.get('make') ?? undefined} model={params.get('model') ?? undefined} maxPrice={Number(params.get('priceMax')) || undefined} />
      <section id="how-it-works" className="card p-5 text-sm text-slate-300 scroll-mt-24">
        <h2 className="text-lg font-semibold text-white">How cars are scored</h2>
        <p className="mt-2 max-w-prose">Each car gets a score out of 100. Reliability is 60% of it: the model’s rating, miles for its age, title, owners and accidents, minus points for known engine and transmission problems. Value is the other 40%: price against similar cars, and how long it has been listed.</p>
        <p className="mt-2 max-w-prose">A car with a serious known problem can never be a “Top pick” or “Great value”, however cheap it is. The score is a starting point, so always get an inspection.</p>
      </section>
    </div>
  );
}

export default function Page() {
  return <Suspense fallback={<p className="text-slate-400">Loading…</p>}><Home /></Suspense>;
}
