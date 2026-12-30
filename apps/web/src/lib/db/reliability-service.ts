import { eq } from 'drizzle-orm';
import { getComplaints, getNhtsaModelNames, getRecalls, matchNhtsaNames } from '@auto-find/scraping';
import { getDb } from './client';
import { nhtsaCache } from './schema';
import { carComplaintsUrl, matchIssues, riskLevel, type VehicleQuery } from '../knowledge/match';
import { lookupBaseRating } from '../knowledge/ratings';

const CACHE_MS = 30 * 86400_000;

export interface NhtsaReport {
  complaintCount: number;
  crashes: number;
  fires: number;
  byComponent: Array<{ component: string; count: number }>;
  samples: Array<{ component: string; date: string; summary: string }>;
  recalls: Array<{ id: string; summary: string; remedy: string }>;
  /** NHTSA's own names for this car, when they differ from ours. */
  filedAs: string[];
}

const LABELS: Array<[RegExp, string]> = [
  [/^ENGINE/, 'Engine'], [/POWER TRAIN/, 'Transmission'], [/ELECTRICAL/, 'Electrical'], [/BRAKE/, 'Brakes'],
  [/STEERING/, 'Steering'], [/SUSPENSION/, 'Suspension'], [/AIR ?BAG/, 'Airbags'], [/FUEL/, 'Fuel system'],
  [/VISIBILITY|WINDOW|WIPER/, 'Windows and wipers'], [/LIGHT/, 'Lights'], [/STRUCTURE|BODY/, 'Body'], [/WHEEL|TIRE/, 'Wheels and tires'],
  [/SEAT/, 'Seats and belts'], [/SPEED CONTROL/, 'Speed control'],
];
export const componentLabel = (raw: string) => LABELS.find(([re]) => re.test(raw.toUpperCase()))?.[1] ?? 'Other';

const MAX_NAMES = 12;

/** Look the car up by name, then by NHTSA's own names for it if that finds nothing. */
async function lookUp(q: Pick<VehicleQuery, 'make' | 'model' | 'year'>) {
  const [complaints, recalls] = await Promise.all([getComplaints(q.make, q.model, q.year), getRecalls(q.make, q.model, q.year)]);
  if (complaints.length) return { complaints, recalls, filedAs: [] };

  const filedAs = matchNhtsaNames(q.make, q.model, await getNhtsaModelNames(q.make, q.year)).slice(0, MAX_NAMES);
  const found = await Promise.all(filedAs.map((name) => Promise.all([getComplaints(q.make, name, q.year), getRecalls(q.make, name, q.year)])));
  // The same report can be filed under several names.
  return {
    complaints: [...new Map(found.flatMap(([c]) => c).map((c) => [c.id, c])).values()],
    recalls: [...new Map([...recalls, ...found.flatMap(([, r]) => r)].map((r) => [r.NHTSACampaignNumber, r])).values()],
    filedAs,
  };
}

/** NHTSA complaints and recalls, cached for 30 days. Null means NHTSA could not be reached. */
export async function getNhtsaReport(q: Pick<VehicleQuery, 'make' | 'model' | 'year'>): Promise<NhtsaReport | null> {
  const db = getDb();
  const key = `${q.year}|${q.make}|${q.model}`.toLowerCase();
  const [cached] = await db.select().from(nhtsaCache).where(eq(nhtsaCache.key, key)).limit(1);
  if (cached && Date.now() - cached.fetchedAt < CACHE_MS) return JSON.parse(cached.data);

  try {
    const { complaints, recalls, filedAs } = await lookUp(q);
    const counts = new Map<string, number>();
    for (const c of complaints) {
      for (const label of new Set(c.components.map(componentLabel))) counts.set(label, (counts.get(label) ?? 0) + 1);
    }
    const byComponent = [...counts].map(([component, count]) => ({ component, count })).sort((a, b) => b.count - a.count);
    const powertrain = complaints.filter((c) => c.components.some((x) => ['Engine', 'Transmission'].includes(componentLabel(x))));
    const report: NhtsaReport = {
      complaintCount: complaints.length,
      crashes: complaints.filter((c) => c.crash).length,
      fires: complaints.filter((c) => c.fire).length,
      byComponent,
      samples: powertrain.slice(0, 5).map((c) => ({ component: componentLabel(c.components[0]), date: c.date, summary: c.summary.slice(0, 400) })),
      recalls: recalls.map((r) => ({ id: r.NHTSACampaignNumber, summary: r.Summary, remedy: r.Remedy })),
      filedAs,
    };
    const row = { data: JSON.stringify(report), fetchedAt: Date.now() };
    await db.insert(nhtsaCache).values({ key, ...row }).onConflictDoUpdate({ target: nhtsaCache.key, set: row });
    return report;
  } catch (err) {
    console.error('[nhtsa]', err);
    return cached ? JSON.parse(cached.data) : null;
  }
}

/** Known problems only. Instant, with no outside calls. */
export function getReliabilityReport(q: VehicleQuery) {
  const issues = matchIssues(q);
  return {
    vehicle: q,
    level: riskLevel(issues),
    issues,
    baseRating: lookupBaseRating(q.make, q.model, q.year),
    carComplaintsUrl: carComplaintsUrl(q.make, q.model, q.year),
  };
}
export type ReliabilityReport = ReturnType<typeof getReliabilityReport>;
