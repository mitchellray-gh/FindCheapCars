import { NextRequest, NextResponse } from 'next/server';
import { initDatabase } from '@/lib/db/client';
import { getModelsByMake } from '@/lib/db/listing-service';

export async function GET(request: NextRequest) {
  await initDatabase();
  const make = new URL(request.url).searchParams.get('make');
  if (!make) return NextResponse.json([]);
  const models = await getModelsByMake(make);
  return NextResponse.json(models);
}
