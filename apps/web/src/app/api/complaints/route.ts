import { NextRequest, NextResponse } from 'next/server';
import { initDatabase } from '@/lib/db/client';
import { getNhtsaReport } from '@/lib/db/reliability-service';

export const maxDuration = 60;

/** NHTSA owner complaints and recalls for ?make=&model=&year= */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const make = q.get('make')?.trim();
  const model = q.get('model')?.trim();
  const year = parseInt(q.get('year') ?? '', 10);
  if (!make || !model || !year) return NextResponse.json({ error: 'make, model and year are required' }, { status: 400 });
  await initDatabase();
  const report = await getNhtsaReport({ make, model, year });
  return report ? NextResponse.json(report) : NextResponse.json({ error: 'NHTSA is not responding' }, { status: 502 });
}
