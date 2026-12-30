import { ratings } from '../db/bootstrap';
import { modelMatches, normalizeMake } from './match';

/** Base rating (0–5) for this model and year, or null when we have none within 3 years. */
export function lookupBaseRating(make: string, model: string, year: number): number | null {
  let best: { gap: number; score: number } | null = null;
  for (const r of ratings) {
    if (normalizeMake(r.make) !== normalizeMake(make) || !modelMatches(model, r.model, make)) continue;
    const gap = year < r.yearStart ? r.yearStart - year : year > r.yearEnd ? year - r.yearEnd : 0;
    if (gap <= 3 && (!best || gap < best.gap)) best = { gap, score: r.baseScore };
  }
  return best?.score ?? null;
}
