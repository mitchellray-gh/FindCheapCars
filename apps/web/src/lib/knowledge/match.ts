import { KNOWN_ISSUES, type KnownIssue } from './issues';

export interface VehicleQuery {
  make: string;
  model: string;
  year: number;
  engine?: string | null;
  transmission?: string | null;
}

/** 'likely' = this car's engine/transmission matches. 'possible' = we could not confirm which one it has. */
export type Certainty = 'likely' | 'possible';
export type MatchedIssue = KnownIssue & { certainty: Certainty };
export type RiskLevel = 'serious' | 'moderate' | 'check' | 'none';

const norm = (s: string) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]/g, '');

const MAKE_ALIASES: Record<string, string> = { chevy: 'chevrolet', vw: 'volkswagen', mercedes: 'mercedesbenz' };
export function normalizeMake(make: string): string {
  const n = norm(make);
  return MAKE_ALIASES[n] ?? n;
}

/**
 * Model names vary by site ("Silverado 1500", "Mazda3", "Sorento LX"), so allow a
 * trailing trim or number, but never match a different model that merely starts the
 * same way when it is a separate word in the name ("Santa Fe" vs "Santa Cruz").
 */
export function modelMatches(listingModel: string, target: string, make = ''): boolean {
  const words = (s: string) => s.toLowerCase().replace(/&/g, 'and').split(/[^a-z0-9]+/).filter(Boolean);
  const listing = words(listingModel);
  const wanted = norm(target);
  const makeNorm = normalizeMake(make);
  let joined = '';
  for (const w of listing) {
    joined += w;
    if (joined === wanted || joined === makeNorm + wanted) return true;
  }
  return false;
}

export function parseDisplacement(engine?: string | null): number | null {
  const m = (engine ?? '').match(/(\d\.\d)\s*-?\s*(?:l\b|liter|litre|t\b)/i) ?? (engine ?? '').match(/\b(\d\.\d)\b/);
  return m ? parseFloat(m[1]) : null;
}

const isTurbo = (engine: string) => /turbo|ecoboost|\btsi\b|\btfsi\b|\bt-?gdi\b|\d\.\dt\b/i.test(engine);

export function matchIssues(q: VehicleQuery): MatchedIssue[] {
  const make = normalizeMake(q.make);
  const engine = q.engine ?? '';
  const displacement = parseDisplacement(engine);
  const transmission = q.transmission ?? '';
  const manual = /manual/i.test(transmission) && !/auto/i.test(transmission);

  const out: MatchedIssue[] = [];
  for (const issue of KNOWN_ISSUES) {
    const fits = issue.vehicles.some(
      (r) => normalizeMake(r.make) === make && q.year >= r.from && q.year <= r.to
        && r.models.some((m) => modelMatches(q.model, m, q.make)),
    );
    if (!fits) continue;
    if (issue.automaticOnly && manual) continue;

    let certainty: Certainty = 'likely';
    if (issue.displacements) {
      if (displacement === null) certainty = 'possible';
      else if (!issue.displacements.includes(displacement)) continue;
    }
    if (issue.turboOnly && !isTurbo(engine)) certainty = 'possible';
    if (issue.nonTurboOnly && isTurbo(engine)) continue;
    if (issue.automaticOnly && !transmission) certainty = 'possible';
    out.push({ ...issue, certainty });
  }
  const rank = (i: MatchedIssue) => (i.severity === 'serious' ? 0 : 2) + (i.certainty === 'likely' ? 0 : 1);
  return out.sort((a, b) => rank(a) - rank(b));
}

export function riskLevel(issues: MatchedIssue[]): RiskLevel {
  if (issues.some((i) => i.severity === 'serious' && i.certainty === 'likely')) return 'serious';
  if (issues.some((i) => i.certainty === 'likely')) return 'moderate';
  return issues.length ? 'check' : 'none';
}

/** Points removed from the 0–100 reliability score. */
export function issuePenalty(issues: MatchedIssue[]): number {
  const total = issues.reduce((sum, i) => {
    const full = i.severity === 'serious' ? 18 : 8;
    return sum + (i.certainty === 'likely' ? full : full / 2);
  }, 0);
  return Math.min(30, total);
}

/** VIN decoding returns makes in capitals: "HYUNDAI" becomes "Hyundai", while "BMW" stays as it is. */
export function displayMake(make: string): string {
  if (make !== make.toUpperCase() || ['BMW', 'GMC', 'MINI'].includes(make)) return make;
  return make.toLowerCase().replace(/(^|[\s-])[a-z]/g, (c) => c.toUpperCase());
}

export function carComplaintsUrl(make: string, model: string, year?: number): string {
  const part = (s: string) => encodeURIComponent(s.trim().replace(/\s+/g, '_'));
  // The site is case sensitive, and lists BMWs by number ("328") rather than by series.
  make = displayMake(make);
  if (/^\d[\s-]*series$/i.test(model.trim())) return `https://www.carcomplaints.com/${part(make)}/`;
  return `https://www.carcomplaints.com/${part(make)}/${part(model)}/${year ? `${year}/` : ''}`;
}
