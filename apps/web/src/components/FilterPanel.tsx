'use client';
import { useEffect, useState } from 'react';
import { fetchMakes, fetchModels } from '@/lib/api';
import { TIER_LABELS } from '@/lib/types';

interface Props {
  values: URLSearchParams;
  /** Pass null to clear a filter. */
  onChange: (changes: Record<string, string | null>) => void;
  onClear: () => void;
  open: boolean;
  onClose: () => void;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="block text-sm text-slate-300 mb-1">{label}</span>{children}</label>;
}

/** Number box that applies when you leave it or press Enter, so results don't jump while typing. */
function NumberBox({ value, placeholder, onCommit }: { value: string; placeholder: string; onCommit: (v: string | null) => void }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  const commit = () => { if (text !== value) onCommit(text || null); };
  return (
    <input inputMode="numeric" className="input-field" placeholder={placeholder} aria-label={placeholder} value={text}
      onChange={(e) => setText(e.target.value.replace(/\D/g, ''))} onBlur={commit} onKeyDown={(e) => { if (e.key === 'Enter') commit(); }} />
  );
}

export default function FilterPanel({ values, onChange, onClear, open, onClose }: Props) {
  const [makes, setMakes] = useState<string[]>([]);
  const [models, setModels] = useState<string[]>([]);
  const get = (k: string) => values.get(k) ?? '';
  const make = get('make');

  useEffect(() => { fetchMakes().then((d) => setMakes(d.map((m: any) => m.make).sort())).catch(() => setMakes([])); }, []);
  useEffect(() => {
    if (!make) { setModels([]); return; }
    let live = true;
    fetchModels(make).then((d) => { if (live) setModels(d.map((m: any) => m.model).sort()); }).catch(() => { if (live) setModels([]); });
    return () => { live = false; };
  }, [make]);

  const select = (key: string, options: Array<[string, string]>, any: string, extra: Record<string, null> = {}, disabled = false) => (
    <select className="input-field disabled:opacity-50" disabled={disabled} value={get(key)} onChange={(e) => onChange({ [key]: e.target.value || null, ...extra })}>
      <option value="">{any}</option>
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );
  const same = (list: string[]) => list.map((x) => [x, x] as [string, string]);

  const panel = (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-white">Filters</h2>
        <button type="button" onClick={onClear} className="text-sm text-blue-400 hover:text-blue-300 min-h-11 px-2">Clear all</button>
      </div>
      <label className="flex items-start gap-3 text-sm text-slate-200 cursor-pointer">
        <input type="checkbox" className="mt-0.5 rounded bg-slate-800 border-slate-600 text-blue-600" checked={get('hideSerious') === '1'} onChange={(e) => onChange({ hideSerious: e.target.checked ? '1' : null })} />
        Hide cars with serious known problems
      </label>
      <div>
        <span className="block text-sm text-slate-300 mb-1">Price</span>
        <div className="grid grid-cols-2 gap-2">
          <NumberBox value={get('priceMin')} placeholder="Min $" onCommit={(v) => onChange({ priceMin: v })} />
          <NumberBox value={get('priceMax')} placeholder="Max $" onCommit={(v) => onChange({ priceMax: v })} />
        </div>
      </div>
      <div>
        <span className="block text-sm text-slate-300 mb-1">Year</span>
        <div className="grid grid-cols-2 gap-2">
          <NumberBox value={get('yearMin')} placeholder="From" onCommit={(v) => onChange({ yearMin: v })} />
          <NumberBox value={get('yearMax')} placeholder="To" onCommit={(v) => onChange({ yearMax: v })} />
        </div>
      </div>
      <Field label="Miles">{select('mileageMax', [60000, 80000, 100000, 120000, 150000].map((m) => [String(m), `Under ${m.toLocaleString()}`]), 'Any')}</Field>
      <Field label="Make">{select('make', same(makes), 'Any make', { model: null })}</Field>
      <Field label="Model">{select('model', same(models), make ? 'Any model' : 'Pick a make first', {}, !make)}</Field>
      <Field label="Type">{select('bodyStyle', same(['Sedan', 'SUV', 'Truck', 'Hatchback', 'Coupe', 'Van', 'Wagon']), 'Any type')}</Field>
      <Field label="Drive">{select('drivetrain', [['FWD', 'Front-wheel'], ['AWD,4WD', 'All-wheel or 4x4'], ['RWD', 'Rear-wheel']], 'Any')}</Field>
      <Field label="Rating">{select('tier', Object.entries(TIER_LABELS), 'Any rating')}</Field>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 flex-shrink-0"><div className="card p-5 sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto">{panel}</div></aside>
      {open && (
        <div className="lg:hidden fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Filters">
          <div className="absolute inset-0 bg-black/60" onClick={onClose} />
          <div className="absolute left-0 inset-y-0 w-80 max-w-[85vw] bg-slate-900 border-r border-slate-700 overflow-y-auto p-5 space-y-4">
            {panel}
            <button type="button" onClick={onClose} className="btn-primary w-full min-h-11">Show results</button>
          </div>
        </div>
      )}
    </>
  );
}
