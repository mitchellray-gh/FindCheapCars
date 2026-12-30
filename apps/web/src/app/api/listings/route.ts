import { NextRequest, NextResponse } from 'next/server';
import { initDatabase } from '@/lib/db/client';
import { getListings } from '@/lib/db/listing-service';

export async function GET(request: NextRequest) {
  await initDatabase();
  const q = request.nextUrl.searchParams;
  const text = (k: string) => q.get(k) || undefined;
  const int = (k: string) => {
    const n = parseInt(q.get(k) ?? '', 10);
    return Number.isFinite(n) ? n : undefined;
  };

  const result = await getListings({
    make: text('make'), model: text('model'), search: text('search'),
    yearMin: int('yearMin'), yearMax: int('yearMax'), priceMin: int('priceMin'), priceMax: int('priceMax'),
    // "maxMileage" was the old name in shared links.
    mileageMax: int('mileageMax') ?? int('maxMileage'),
    minScore: int('minScore'), tier: text('tier'), bodyStyle: text('bodyStyle'), titleStatus: text('titleStatus'),
    drivetrain: text('drivetrain'), hideSerious: q.get('hideSerious') === '1',
    ids: q.has('ids') ? q.get('ids')!.split(',').map(Number).filter(Number.isInteger).slice(0, 100) : undefined,
    sortBy: text('sortBy'), sortOrder: q.get('sortOrder') === 'asc' ? 'asc' : 'desc',
    page: int('page'), limit: int('limit'),
  });
  return NextResponse.json(result);
}
