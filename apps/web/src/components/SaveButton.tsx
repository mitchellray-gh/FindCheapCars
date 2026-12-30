'use client';
import { useSaved } from '@/lib/saved';

export default function SaveButton({ id, label = false }: { id: number; label?: boolean }) {
  const { ids, toggle } = useSaved();
  const saved = ids?.includes(id) ?? false;
  return (
    <button type="button" onClick={() => toggle(id)} aria-pressed={saved} aria-label={saved ? 'Remove from saved cars' : 'Save this car'}
      className={`inline-flex items-center justify-center gap-2 rounded-lg min-h-11 min-w-11 text-sm transition-colors hover:bg-slate-800 ${label ? 'px-3 border border-slate-700' : ''} ${saved ? 'text-rose-400' : 'text-slate-400 hover:text-white'}`}>
      <svg className="w-5 h-5" viewBox="0 0 24 24" fill={saved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1.75} aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
      </svg>
      {label && (saved ? 'Saved' : 'Save')}
    </button>
  );
}
