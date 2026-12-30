import type { ScrapedListing, ScraperOptions } from '../types';
import { getJson, num, obj, str } from './api-common';

const PAGE_SIZE = 100;

/** Drop the fuel wording Auto.dev appends, e.g. "2.0L 4Cyl regular unleaded". */
const shortEngine = (s: string | null) => s?.replace(/\s+(regular|premium|intermediate) unleaded.*$/i, '') ?? null;

/** Auto.dev listings API: official, key required (AUTODEV_API_KEY). https://docs.auto.dev */
export function parseAutoDevListing(raw: unknown): ScrapedListing | null {
  const r = obj(raw);
  const vehicle = obj(r.vehicle);
  const retail = obj(r.retailListing);
  const vin = str(r.vin) ?? str(vehicle.vin);
  const make = str(vehicle.make);
  const model = str(vehicle.model);
  const modelYear = num(vehicle.year);
  const price = num(retail.price);
  const listingUrl = str(retail.vdp);
  if (!vin || !make || !model || !modelYear || !price || !listingUrl) return null;

  return {
    source: 'autodev', externalId: vin, vin, make, model, modelYear,
    trim: str(vehicle.trim), bodyStyle: str(vehicle.bodyStyle) ?? str(vehicle.type),
    exteriorColor: str(vehicle.exteriorColor), interiorColor: str(vehicle.interiorColor),
    mileage: num(retail.miles), price, titleStatus: null,
    transmission: str(vehicle.transmission), engine: shortEngine(str(vehicle.engine)),
    drivetrain: str(vehicle.drivetrain), fuelType: str(vehicle.fuel), mpgCity: null, mpgHighway: null,
    dealerName: str(retail.dealer), dealerCity: str(retail.city), dealerState: str(retail.state), dealerZip: str(retail.zip),
    listingUrl, imageUrl: str(retail.primaryImage), daysOnMarket: null,
  };
}

/**
 * Results come back clustered by make, so one broad query can return only one or two.
 * Ask for each group separately: one API call each.
 */
const MAKE_GROUPS = ['Toyota', 'Honda', 'Mazda', 'Hyundai,Kia', 'Subaru,Nissan,Ford,Chevrolet'];

/** Lower "prices" on dealer sites are usually down payments. */
const MIN_PRICE = 2000;

export class AutoDevSource {
  constructor(private apiKey: string) {}

  async scrape(opts: ScraperOptions): Promise<ScrapedListing[]> {
    const out: ScrapedListing[] = [];
    for (const makes of MAKE_GROUPS.slice(0, opts.maxPages ?? MAKE_GROUPS.length)) {
      const params = new URLSearchParams({
        zip: opts.zipCode, distance: String(opts.radius ?? 100),
        'vehicle.make': makes, sort: 'updatedAt.desc',
        'retailListing.price': `${MIN_PRICE}-${opts.maxPrice ?? 15000}`,
        limit: String(PAGE_SIZE),
      });
      const data = await getJson(`https://api.auto.dev/listings?${params}`, { Authorization: `Bearer ${this.apiKey}` }, 'Auto.dev');
      const rows = Array.isArray(data.data) ? data.data : [];
      out.push(...rows.map(parseAutoDevListing).filter((l): l is ScrapedListing => l !== null));
    }
    return out;
  }
}
