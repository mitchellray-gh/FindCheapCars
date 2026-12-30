'use client';
import { useCallback, useEffect, useState } from 'react';

const KEY = 'autofind:saved';
const EVENT = 'autofind:saved-changed';

function read(): number[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v.filter(Number.isInteger) : [];
  } catch { return []; }
}

/** Saved cars live in this browser only. `ids` is null until the browser storage has been read. */
export function useSaved() {
  const [ids, setIds] = useState<number[] | null>(null);
  useEffect(() => {
    const sync = () => setIds(read());
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => { window.removeEventListener(EVENT, sync); window.removeEventListener('storage', sync); };
  }, []);
  const toggle = useCallback((id: number) => {
    const now = read();
    try { localStorage.setItem(KEY, JSON.stringify(now.includes(id) ? now.filter((x) => x !== id) : [...now, id])); } catch { /* storage blocked */ }
    window.dispatchEvent(new Event(EVENT));
  }, []);
  return { ids, toggle };
}
