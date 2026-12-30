import { NextRequest, NextResponse } from 'next/server';
import { initDatabase } from '@/lib/db/client';
import { getListingById } from '@/lib/db/listing-service';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  await initDatabase();
  const { id } = await params;
  const listing = await getListingById(parseInt(id));
  if (!listing) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(listing);
}
