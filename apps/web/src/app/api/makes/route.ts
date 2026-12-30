import { NextResponse } from 'next/server';
import { initDatabase } from '@/lib/db/client';
import { getDistinctMakes } from '@/lib/db/listing-service';

export async function GET() {
  await initDatabase();
  const makes = await getDistinctMakes();
  return NextResponse.json(makes);
}
