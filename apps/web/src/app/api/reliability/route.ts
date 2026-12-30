import { NextRequest, NextResponse } from 'next/server';
import { buildEngineFromVin, buildTransmissionFromVin, decodeVin } from '@auto-find/scraping';
import { getReliabilityReport } from '@/lib/db/reliability-service';
import { displayMake } from '@/lib/knowledge/match';

export const maxDuration = 60;

/** Reliability report by ?vin= or by ?make=&model=&year=[&engine=][&transmission=] */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  let make = q.get('make')?.trim() ?? '';
  let model = q.get('model')?.trim() ?? '';
  let year = parseInt(q.get('year') ?? '', 10);
  let engine = q.get('engine')?.trim() || null;
  let transmission = q.get('transmission')?.trim() || null;

  const vin = q.get('vin')?.trim().toUpperCase();
  if (vin) {
    if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(vin)) return NextResponse.json({ error: 'A VIN has 17 letters and numbers (never I, O or Q).' }, { status: 400 });
    try {
      const d = await decodeVin(vin);
      make = displayMake(d.make); model = d.model; year = d.modelYear;
      engine = buildEngineFromVin(d);
      transmission = buildTransmissionFromVin(d);
    } catch {
      return NextResponse.json({ error: 'The VIN lookup service is not responding. Enter the make, model and year instead.' }, { status: 502 });
    }
    if (!make || !model || !year) return NextResponse.json({ error: 'That VIN was not recognized. Check it, or enter the make, model and year.' }, { status: 404 });
  }

  if (!make || !model || !(year >= 1981 && year <= new Date().getFullYear() + 1)) {
    return NextResponse.json({ error: 'Enter a make, model and year.' }, { status: 400 });
  }
  return NextResponse.json(getReliabilityReport({ make, model, year, engine, transmission }));
}
