import { getDb } from './client';
import { sources, scrapeLogs } from './schema';
import { eq } from 'drizzle-orm';
import { decodeVin, buildEngineFromVin, buildTransmissionFromVin } from '@auto-find/scraping';
import { upsertListing } from './listing-service';
import { SOURCE_DEFS, sourceStatus } from './sources';

const DECODE_BATCH = 8;

/** Fill in engine, transmission, drivetrain and fuel from the VIN when the listing omits them. */
async function enrichFromVin(listings: any[]): Promise<void> {
  const need = listings.filter((l) => l.vin?.length === 17 && (!l.engine || !l.transmission || !l.drivetrain || !l.fuelType));
  for (let i = 0; i < need.length; i += DECODE_BATCH) {
    const results = await Promise.all(need.slice(i, i + DECODE_BATCH).map(async (l) => {
      try {
        const d = await decodeVin(l.vin);
        l.engine ||= buildEngineFromVin(d);
        l.transmission ||= buildTransmissionFromVin(d);
        l.drivetrain ||= d.driveType || null;
        l.fuelType ||= d.fuelTypePrimary || null;
        return true;
      } catch {
        return false;
      }
    }));
    // If a whole batch fails NHTSA is down, so stop instead of waiting on every timeout.
    if (results.every((ok) => !ok)) return;
  }
}

/** Fetch and save listings from one source. Call rescoreAll() once after all sources finish. */
export async function runScrapeJob(config: {
  source: string; zipCode: string; radius?: number; maxPages?: number; maxPrice?: number;
}): Promise<{ found: number; new: number; updated: number }> {
  const db = getDb();
  const def = SOURCE_DEFS.find((s) => s.name === config.source);
  if (!def) throw new Error(`Unknown source: ${config.source}`);
  const status = sourceStatus(def);
  if (!status.ready) throw new Error(status.reason ?? 'Source not available');

  await db.insert(sources).values({ name: def.name, baseUrl: def.baseUrl, scrapeMethod: def.method, isActive: true }).onConflictDoNothing();
  const [source] = await db.select().from(sources).where(eq(sources.name, def.name)).limit(1);

  const startTime = Date.now();
  const [log] = await db.insert(scrapeLogs).values({
    sourceId: source.id, region: config.zipCode, status: 'running', startedAt: new Date().toISOString(),
  }).returning();
  const finish = (values: Partial<typeof scrapeLogs.$inferInsert>) =>
    db.update(scrapeLogs).set({ ...values, durationMs: Date.now() - startTime, completedAt: new Date().toISOString() }).where(eq(scrapeLogs.id, log.id));

  try {
    const maxPrice = config.maxPrice ?? 15000;
    const found = await def.create().scrape({
      zipCode: config.zipCode, maxPrice, maxPages: config.maxPages ?? 5, radius: config.radius,
    });
    const listings = found.filter((l) => l.make && l.model && l.price + (l.estimatedFees || 0) <= maxPrice);
    await enrichFromVin(listings);

    let created = 0;
    for (const l of listings) if ((await upsertListing(l, source.id)).created) created++;

    await finish({ status: 'completed', listingsFound: listings.length, listingsNew: created, listingsUpdated: listings.length - created });
    return { found: listings.length, new: created, updated: listings.length - created };
  } catch (error: unknown) {
    let msg = error instanceof Error ? error.message : String(error);
    // Sites without an official API often turn servers away.
    if (!def.requires.length && /returned (401|403|406|429)|bot check/.test(msg)) msg = `${def.label} is blocking automatic searches. Use “Search more sites” instead.`;
    else if (/fetch failed|timeout|aborted/i.test(msg)) msg = `${def.label} could not be reached.`;
    else if (/Executable doesn't exist/.test(msg)) msg = 'Needs a browser. Run: npx playwright install chromium';
    else msg = msg.split('\n')[0];
    console.error(`[scrape:${config.source}]`, error);
    await finish({ status: 'failed', errorMessage: msg });
    throw new Error(msg);
  }
}
