import { and, eq, lt } from 'drizzle-orm';
import { getDb } from './client';
import { carfaxReports, carListings, carScores } from './schema';
import { computeCompositeScore, computeReliabilityScore, computeValueScore } from '../scoring';
import { issuePenalty, matchIssues, normalizeMake, riskLevel } from '../knowledge/match';
import { lookupBaseRating } from '../knowledge/ratings';

const STALE_DAYS = 30;
/** Fewer comparable cars than this is not a market price. */
const MIN_COMPARABLES = 3;
const WRITE_BATCH = 100;

type Listing = typeof carListings.$inferSelect;

const mileageBucket = (m: number) => Math.min(6, Math.floor(m / 25000));
export const marketKey = (l: Pick<Listing, 'make' | 'model' | 'modelYear' | 'mileage'>) =>
  l.mileage == null ? null : `${normalizeMake(l.make)}|${l.model.toLowerCase()}|${l.modelYear}|${mileageBucket(l.mileage)}`;

/** History rows created before real history data existed say "0 accidents" with nothing behind it. */
export function realHistory(h: typeof carfaxReports.$inferSelect | null | undefined) {
  if (!h) return null;
  const empty = h.numOwners == null && !h.serviceRecordsCount && !h.accidentCount;
  return empty ? null : h;
}

export function marketAverages(listings: Listing[]): Map<string, { avg: number; count: number }> {
  const groups = new Map<string, Map<string, number>>();
  for (const l of listings) {
    const key = marketKey(l);
    if (!key) continue;
    // Count a car once even when several sites list it.
    const cars = groups.get(key) ?? new Map<string, number>();
    cars.set(l.vin ?? `id:${l.id}`, l.price);
    groups.set(key, cars);
  }
  const out = new Map<string, { avg: number; count: number }>();
  for (const [key, cars] of groups) {
    const prices = [...cars.values()];
    if (prices.length >= MIN_COMPARABLES) out.set(key, { avg: Math.round(prices.reduce((a, b) => a + b, 0) / prices.length), count: prices.length });
  }
  return out;
}

/** Retire listings no site has shown lately, then rescore everything against current prices. */
export async function rescoreAll(): Promise<number> {
  const db = getDb();
  const cutoff = new Date(Date.now() - STALE_DAYS * 86400_000).toISOString();
  await db.update(carListings).set({ isActive: false }).where(and(eq(carListings.isActive, true), lt(carListings.scrapedAt, cutoff)));

  const rows = await db.select({ listing: carListings, history: carfaxReports }).from(carListings)
    .leftJoin(carfaxReports, eq(carListings.vin, carfaxReports.vin))
    .where(eq(carListings.isActive, true));
  const market = marketAverages(rows.map((r) => r.listing));

  const writes = rows.map(({ listing: l, history }) => {
    const issues = matchIssues({ make: l.make, model: l.model, year: l.modelYear, engine: l.engine, transmission: l.transmission });
    const h = realHistory(history);
    const base = lookupBaseRating(l.make, l.model, l.modelYear);
    const reliability = computeReliabilityScore({
      make: l.make, model: l.model, modelYear: l.modelYear, mileage: l.mileage, titleStatus: l.titleStatus,
      numOwners: h?.numOwners ?? null, accidentCount: h?.accidentCount ?? null,
      baseReliabilityScore: base === null ? 0.5 : base / 5, issuePenalty: issuePenalty(issues),
    });
    const value = computeValueScore({
      price: l.price, reliabilityScore: reliability.score, marketAvgPrice: market.get(marketKey(l) ?? '')?.avg ?? null,
      serviceRecordsCount: h?.serviceRecordsCount ?? null, daysOnMarket: l.daysOnMarket,
    });
    const { composite, tier } = computeCompositeScore(reliability.score, value.score);
    const level = riskLevel(issues);
    const values = {
      reliabilityScore: reliability.score, valueScore: value.score, compositeScore: composite,
      // A car with a serious known problem is never a "top pick", however cheap it is.
      tier: level === 'serious' && (tier === 'top_pick' || tier === 'great_value') ? 'worth_considering' : tier,
      issueLevel: level,
      scoreBreakdown: JSON.stringify({ reliability: reliability.breakdown, value: value.breakdown }),
      scoredAt: new Date().toISOString(),
    };
    return db.insert(carScores).values({ listingId: l.id, ...values }).onConflictDoUpdate({ target: carScores.listingId, set: values });
  });

  for (let i = 0; i < writes.length; i += WRITE_BATCH) {
    await db.batch(writes.slice(i, i + WRITE_BATCH) as any);
  }
  return writes.length;
}
