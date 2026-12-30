'use client';
import { useEffect, useState } from 'react';
import { fetchComplaints, fetchReliability } from '@/lib/api';
import type { NhtsaReport, ReliabilityReport as Report } from '@/lib/db/reliability-service';

interface Props { vin?: string | null; make?: string; model?: string; year?: number; engine?: string | null; transmission?: string | null; onLoaded?: (r: Report) => void }

const VERDICT = {
  serious: { box: 'border-red-500/50 bg-red-500/10', title: 'Serious known problem', text: 'This model, year and engine has a documented pattern of expensive failures. Only buy with proof it was fixed.' },
  moderate: { box: 'border-amber-500/50 bg-amber-500/10', title: 'Known problem to check', text: 'This car has a known weak spot. It can still be a good buy if it checks out.' },
  check: { box: 'border-amber-500/50 bg-amber-500/10', title: 'Depends on the engine or transmission', text: 'Some versions of this car have a known problem. Find out which one this is before you go see it.' },
  none: { box: 'border-slate-600 bg-slate-800/50', title: 'No known pattern on our list', text: 'We have no documented engine or transmission pattern for this one. Our list is not complete, so look at the owner complaints below.' },
};

export default function ReliabilityReport({ vin, make, model, year, engine, transmission, onLoaded }: Props) {
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** undefined = still loading, null = NHTSA could not be reached */
  const [nhtsa, setNhtsa] = useState<NhtsaReport | null | undefined>(undefined);

  useEffect(() => {
    let live = true;
    setReport(null); setError(null); setNhtsa(undefined);
    fetchReliability(vin ? { vin } : { make, model, year, engine, transmission })
      .then((r: Report) => {
        if (!live) return;
        setReport(r); onLoaded?.(r);
        fetchComplaints(r.vehicle).then((c) => { if (live) setNhtsa(c); }).catch(() => { if (live) setNhtsa(null); });
      })
      .catch((e) => { if (live) setError(e.message); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vin, make, model, year, engine, transmission]);

  if (error) return <div className="card p-5 text-amber-300" role="alert">{error}</div>;
  if (!report) return <div className="card p-5 text-slate-400" aria-live="polite">Looking up known problems…</div>;

  const verdict = VERDICT[report.level];
  const top = nhtsa?.byComponent.slice(0, 6) ?? [];
  const max = top[0]?.count ?? 1;

  return (
    <section className="card p-5 sm:p-6 space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-white">Engine and reliability</h2>
        <p className="text-sm text-slate-400 mt-1">
          {report.vehicle.year} {report.vehicle.make} {report.vehicle.model} · {report.vehicle.engine || 'engine not listed'} · {report.vehicle.transmission || 'transmission not listed'}
          {report.baseRating != null && <> · model rating {report.baseRating.toFixed(1)} / 5</>}
        </p>
      </div>

      <div className={`rounded-lg border p-4 ${verdict.box}`}>
        <p className="font-semibold text-white">{verdict.title}</p>
        <p className="text-sm text-slate-300 mt-1">{verdict.text}</p>
      </div>

      {report.issues.map((i) => (
        <article key={i.id} className="border-t border-slate-800 pt-5">
          <h3 className="font-semibold text-white">{i.title}</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {i.component} · {i.evidence === 'documented' ? 'Confirmed by a bulletin, recall or settlement' : 'Based on owner reports, not confirmed by the maker'}
            {i.certainty === 'possible' && ` · Only applies to ${[i.displacements && `the ${i.displacements.map((d) => `${d.toFixed(1)}L`).join(' or ')}${i.turboOnly ? ' turbo' : ''} engine`, i.automaticOnly && 'automatics'].filter(Boolean).join(' and ')}`}
          </p>
          <p className="text-sm text-slate-300 mt-2">{i.whatHappens}</p>
          <div className="grid sm:grid-cols-2 gap-4 mt-3 text-sm">
            <div><h4 className="text-slate-200 font-medium">Warning signs</h4><ul className="list-disc pl-5 mt-1 text-slate-300 space-y-0.5">{i.warningSigns.map((s) => <li key={s}>{s}</li>)}</ul></div>
            <div><h4 className="text-slate-200 font-medium">Before you buy</h4><p className="text-slate-300 mt-1">{i.beforeYouBuy}</p></div>
          </div>
          <a href={i.source.url} target="_blank" rel="noopener noreferrer" className="inline-block text-xs text-blue-400 hover:text-blue-300 mt-2">Source: {i.source.label}</a>
        </article>
      ))}

      <div className="border-t border-slate-800 pt-5">
        <h3 className="font-semibold text-white">What owners report to the government</h3>
        {nhtsa === undefined ? (
          <p className="text-sm text-slate-400 mt-2" aria-live="polite">Loading complaints and recalls…</p>
        ) : !nhtsa ? (
          <p className="text-sm text-amber-300 mt-2">NHTSA is not responding right now, so complaints and recalls are missing from this report.</p>
        ) : nhtsa.complaintCount === 0 ? (
          <p className="text-sm text-slate-300 mt-2">NHTSA returned no complaints under this exact model name. It may file this car under a different name, so check CarComplaints below too.</p>
        ) : (
          <>
            <p className="text-sm text-slate-300 mt-1">{nhtsa.complaintCount.toLocaleString()} complaints{nhtsa.fires > 0 && `, ${nhtsa.fires} mention a fire`}{nhtsa.crashes > 0 && `, ${nhtsa.crashes} mention a crash`}. Popular cars get more complaints, so look at which parts come up most.</p>
            <ul className="mt-3 space-y-2">
              {top.map((c) => (
                <li key={c.component} className="grid grid-cols-[8rem_1fr_3rem] items-center gap-3 text-sm">
                  <span className="text-slate-300">{c.component}</span>
                  <span className="h-2 rounded-full bg-slate-800"><span className="block h-full rounded-full bg-blue-500" style={{ width: `${Math.max(2, (c.count / max) * 100)}%` }} /></span>
                  <span className="text-right tabular-nums text-slate-200">{c.count}</span>
                </li>
              ))}
            </ul>
            {nhtsa.samples.length > 0 && (
              <details className="mt-4 text-sm"><summary className="cursor-pointer text-blue-400">Read engine and transmission complaints</summary>
                <ul className="mt-2 space-y-3">{nhtsa.samples.map((s, n) => <li key={n} className="text-slate-300 border-l-2 border-slate-700 pl-3"><span className="block text-xs text-slate-500">{s.component} · {s.date}</span>{s.summary}</li>)}</ul>
              </details>
            )}
          </>
        )}
        {!!nhtsa?.filedAs.length && <p className="text-xs text-slate-400 mt-3">NHTSA files this car as {nhtsa.filedAs.join(', ')}.</p>}
        {nhtsa && nhtsa.recalls.length === 0 && <p className="text-sm text-slate-300 mt-3">NHTSA returned no recalls for this model name. Check the VIN below to be sure.</p>}
        {nhtsa && nhtsa.recalls.length > 0 && (
          <details className="mt-4 text-sm"><summary className="cursor-pointer text-blue-400">{nhtsa.recalls.length} safety {nhtsa.recalls.length === 1 ? 'recall' : 'recalls'} (repairs are free at a dealer)</summary>
            <ul className="mt-2 space-y-3">{nhtsa.recalls.map((r) => <li key={r.id} className="text-slate-300 border-l-2 border-slate-700 pl-3"><span className="block text-xs text-slate-500">{r.id}</span>{r.summary}</li>)}</ul>
          </details>
        )}
        <p className="flex flex-wrap gap-x-5 gap-y-1 mt-4 text-sm">
          <a href={report.carComplaintsUrl} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:text-blue-300">See it on CarComplaints.com</a>
          <a href="https://www.nhtsa.gov/recalls" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:text-blue-300">Check this VIN for open recalls</a>
        </p>
      </div>
    </section>
  );
}
