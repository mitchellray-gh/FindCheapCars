import { NextRequest, NextResponse } from 'next/server';
import { initDatabase, getDb, withSave } from '@/lib/db/client';
import { scrapeLogs } from '@/lib/db/schema';
import { desc } from 'drizzle-orm';
import { runScrapeJob } from '@/lib/db/scrape-service';
import { rescoreAll } from '@/lib/db/score-service';
import { SOURCE_DEFS, sourceStatus } from '@/lib/db/sources';

export const runtime = 'nodejs';
export const maxDuration = 300;

const clamp = (n: unknown, min: number, max: number, fallback: number) => {
  const v = Number(n);
  return Number.isFinite(v) && v > 0 ? Math.min(max, Math.max(min, Math.round(v))) : fallback;
};

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const { source, zipCode } = body;
  if (!/^\d{5}$/.test(String(zipCode ?? ''))) return NextResponse.json({ error: 'Enter a 5-digit ZIP code' }, { status: 400 });

  const chosen = source === 'all' ? SOURCE_DEFS.filter((d) => sourceStatus(d).ready) : SOURCE_DEFS.filter((d) => d.name === source);
  if (!chosen.length) return NextResponse.json({ error: `Unknown source. Use: all, ${SOURCE_DEFS.map((d) => d.name).join(', ')}` }, { status: 400 });

  const opts = {
    zipCode: String(zipCode), maxPages: clamp(body.maxPages, 1, 10, 3),
    maxPrice: clamp(body.maxPrice, 500, 100000, 15000), radius: clamp(body.radius, 10, 500, 100),
  };

  const totals = { found: 0, new: 0, updated: 0 };
  const { perSource, scored } = await withSave(async () => {
    const perSource = await Promise.all(chosen.map(async (d) => {
      try {
        const r = await runScrapeJob({ source: d.name, ...opts });
        totals.found += r.found; totals.new += r.new; totals.updated += r.updated;
        return { source: d.name, label: d.label, ...r, error: null };
      } catch (e) {
        return { source: d.name, label: d.label, found: 0, new: 0, updated: 0, error: e instanceof Error ? e.message : 'Failed' };
      }
    }));

    return { perSource, scored: await rescoreAll() };
  });
  const allFailed = perSource.every((s) => s.error);
  return NextResponse.json(
    { ...totals, scored, perSource, ...(allFailed ? { error: perSource.length === 1 ? perSource[0].error : 'None of the sites could be searched from here.' } : {}) },
    { status: allFailed ? 502 : 200 },
  );
}

export async function GET() {
  await initDatabase();
  return NextResponse.json(await getDb().select().from(scrapeLogs).orderBy(desc(scrapeLogs.id)).limit(20));
}
