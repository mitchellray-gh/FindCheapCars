import { NextResponse } from 'next/server';
import { SOURCE_DEFS, sourceStatus } from '@/lib/db/sources';

export const dynamic = 'force-dynamic';

export function GET() {
  return NextResponse.json(SOURCE_DEFS.map((d) => ({ name: d.name, label: d.label, ...sourceStatus(d) })));
}
