import { NextResponse } from 'next/server';
import { getClient, withSave } from '@/lib/db/client';
import { rescoreAll } from '@/lib/db/score-service';

// Temporary: removes the cars saved by test searches before the first real search.
const BEFORE = '2026-12-30T19:30:00';

export async function POST() {
  const removed = await withSave(async () => {
    const db = getClient();
    await db.execute({ sql: 'DELETE FROM car_scores WHERE listing_id IN (SELECT id FROM car_listings WHERE scraped_at < ?)', args: [BEFORE] });
    const res = await db.execute({ sql: 'DELETE FROM car_listings WHERE scraped_at < ?', args: [BEFORE] });
    await rescoreAll();
    return res.rowsAffected;
  });
  return NextResponse.json({ removed });
}
