import type { NhtsaDecodedVin, NhtsaRecall } from '../types';

const VIN_API_BASE = 'https://vpic.nhtsa.dot.gov/api/vehicles/decodevinvalues';
const RECALL_API_BASE = 'https://api.nhtsa.gov/recalls/recallsByVehicle';

/** NHTSA answers 400 with an empty result list when it has nothing under that model name. */
const NO_MATCH_STATUS = 400;

const vinCache = new Map<string, NhtsaDecodedVin>();
const recallCache = new Map<string, NhtsaRecall[]>();

export async function decodeVin(vin: string): Promise<NhtsaDecodedVin> {
  const normalized = vin.toUpperCase().trim();

  const cached = vinCache.get(normalized);
  if (cached) {
    return cached;
  }

  const url = `${VIN_API_BASE}/${normalized}?format=json`;

  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(12000),
  });

  if (!response.ok) {
    throw new Error(`NHTSA API returned ${response.status} for VIN ${normalized}`);
  }

  const data = (await response.json()) as { Results?: Array<Record<string, unknown>> };

  const result = data.Results?.[0];
  if (!result) {
    throw new Error(`No results returned from NHTSA for VIN ${normalized}`);
  }

  const decoded: NhtsaDecodedVin = {
    make: String(result.Make ?? ''),
    model: String(result.Model ?? ''),
    modelYear: parseInt(String(result.ModelYear ?? '0'), 10),
    trim: String(result.Trim ?? ''),
    bodyClass: String(result.BodyClass ?? ''),
    displacementL: String(result.DisplacementL ?? ''),
    engineCylinders: String(result.EngineCylinders ?? ''),
    engineModel: String(result.EngineModel ?? ''),
    turbo: /yes/i.test(String(result.Turbo ?? '')),
    fuelTypePrimary: String(result.FuelTypePrimary ?? ''),
    transmissionStyle: String(result.TransmissionStyle ?? ''),
    transmissionSpeeds: String(result.TransmissionSpeeds ?? ''),
    driveType: String(result.DriveType ?? ''),
    manufacturerId: String(result.ManufacturerId ?? ''),
    plantCity: String(result.PlantCity ?? ''),
    plantState: String(result.PlantState ?? ''),
    errorCode: String(result.ErrorCode ?? ''),
    errorText: String(result.ErrorText ?? ''),
  };

  vinCache.set(normalized, decoded);

  return decoded;
}

export async function getRecalls(
  make: string,
  model: string,
  modelYear: number,
): Promise<NhtsaRecall[]> {
  const cacheKey = `${modelYear}:${make}:${model}`.toUpperCase();

  const cached = recallCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const params = new URLSearchParams({
    make,
    model,
    modelYear: String(modelYear),
  });

  const url = `${RECALL_API_BASE}?${params.toString()}`;

  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(12000),
  });

  if (!response.ok && response.status !== NO_MATCH_STATUS) {
    throw new Error(`NHTSA Recall API returned ${response.status}`);
  }

  const data = (await response.json()) as { results?: Array<Record<string, unknown>> };

  const recalls: NhtsaRecall[] = (data.results ?? []).map((r) => ({
    NHTSACampaignNumber: String(r.NHTSACampaignNumber ?? ''),
    Summary: String(r.Summary ?? ''),
    Consequence: String(r.Consequence ?? ''),
    Remedy: String(r.Remedy ?? ''),
    ModelYear: String(r.ModelYear ?? ''),
    Make: String(r.Make ?? ''),
    Model: String(r.Model ?? ''),
  }));

  recallCache.set(cacheKey, recalls);

  return recalls;
}

/** Build a human-readable engine string from decoded VIN data, e.g. "2.4L 4-Cyl (K24Z1)". */
export function buildEngineFromVin(decoded: NhtsaDecodedVin): string | null {
  const disp = decoded.displacementL ? parseFloat(decoded.displacementL) : NaN;
  const parts: string[] = [];
  if (!Number.isNaN(disp) && disp > 0) parts.push(`${disp.toFixed(1)}L`);
  if (decoded.engineCylinders) parts.push(`${decoded.engineCylinders}-Cyl`);
  if (decoded.fuelTypePrimary && !/gasoline/i.test(decoded.fuelTypePrimary)) {
    parts.push(decoded.fuelTypePrimary.replace(/\s*\(.*?\)\s*/g, '').trim());
  }
  if (decoded.turbo) parts.push('Turbo');
  let engine = parts.join(' ');
  // Some makers list every feature here ("LFX - SIDI, VVT, ..."). Keep only the engine code.
  const model = decoded.engineModel?.split(/\s-\s|[:,]/)[0].trim();
  if (engine && model) engine += ` (${model})`;
  else if (!engine && model) engine = model;
  return engine || null;
}

/** Build a human-readable transmission string, e.g. "5-Speed Automatic" or "CVT". */
export function buildTransmissionFromVin(decoded: NhtsaDecodedVin): string | null {
  const style = decoded.transmissionStyle?.trim();
  if (!style) return null;
  if (/continuously variable/i.test(style)) return 'CVT (Continuously Variable)';
  const speeds = decoded.transmissionSpeeds ? parseInt(decoded.transmissionSpeeds, 10) : NaN;
  if (!Number.isNaN(speeds) && speeds > 0) return `${speeds}-Speed ${style}`;
  return style;
}

export interface NhtsaComplaint {
  id: string;
  components: string[];
  summary: string;
  date: string;
  crash: boolean;
  fire: boolean;
}

/** Owner complaints filed with NHTSA (public record). */
export async function getComplaints(make: string, model: string, modelYear: number): Promise<NhtsaComplaint[]> {
  const params = new URLSearchParams({ make, model, modelYear: String(modelYear) });
  const response = await fetch(`https://api.nhtsa.gov/complaints/complaintsByVehicle?${params}`, {
    headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(12000),
  });
  if (!response.ok && response.status !== NO_MATCH_STATUS) throw new Error(`NHTSA complaints API returned ${response.status}`);
  const data = (await response.json()) as { results?: Array<Record<string, unknown>> };
  return (data.results ?? []).map((r) => ({
    id: String(r.odiNumber ?? ''),
    components: String(r.components ?? '').split(',').map((c) => c.trim()).filter(Boolean),
    summary: String(r.summary ?? ''),
    date: String(r.dateComplaintFiled ?? ''),
    crash: r.crash === true,
    fire: r.fire === true,
  }));
}

/** Every model name NHTSA has complaints under for a make and year, e.g. "328I", "ES350". */
export async function getNhtsaModelNames(make: string, modelYear: number): Promise<string[]> {
  const params = new URLSearchParams({ make, modelYear: String(modelYear), issueType: 'c', max: '500', offset: '0' });
  const response = await fetch(`https://api.nhtsa.gov/products/vehicle/models?${params}`, {
    headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(12000),
  });
  if (!response.ok && response.status !== NO_MATCH_STATUS) throw new Error(`NHTSA models API returned ${response.status}`);
  const data = (await response.json()) as { results?: Array<{ model?: string }> };
  return [...new Set((data.results ?? []).map((r) => String(r.model ?? '')).filter(Boolean))];
}

/** Pick the NHTSA names that mean the same car: "ES 350" is "ES350", "3 Series" is "328I", "335I" and so on. */
export function matchNhtsaNames(make: string, model: string, names: string[]): string[] {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const wanted = norm(model);
  if (!wanted) return [];
  const exact = names.filter((n) => norm(n) === wanted || norm(n) === norm(make) + wanted);
  if (exact.length) return exact;

  const series = model.match(/^\s*([1-8])[\s-]*series/i);
  if (series) return names.filter((n) => new RegExp(`^${series[1]}\\d\\d`).test(n));

  const benz = /^mercedes/i.test(make) && model.match(/^\s*([a-z]{1,3})[\s-]?\d{2,3}/i);
  if (benz) return names.filter((n) => norm(n) === `${benz[1].toLowerCase()}class`);

  // "IS250/350" covers both IS 250 and IS 350. A longer number is a different car.
  return names.filter((n) => {
    const [first, ...rest] = n.split('/');
    const letters = first.match(/^[a-z]+/i)?.[0] ?? '';
    return [first, ...rest.map((r) => (/^\d/.test(r) ? letters + r : r))].some((part) => {
      const p = norm(part);
      return p === wanted || (/\d/.test(wanted) && p.startsWith(wanted) && !/\d/.test(p[wanted.length] ?? ''));
    });
  });
}
