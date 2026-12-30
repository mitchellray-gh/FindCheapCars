import type { ScrapedListing, ScraperOptions } from '../types';
import { getJson, num, obj, str } from './api-common';

const PAGE_SIZE = 100;

const MAKES = ['Acura', 'Audi', 'BMW', 'Buick', 'Cadillac', 'Chevrolet', 'Chevy', 'Chrysler', 'Dodge', 'Fiat', 'Ford', 'GMC', 'Honda', 'Hyundai', 'Infiniti', 'Jaguar', 'Jeep', 'Kia', 'Land Rover', 'Lexus', 'Lincoln', 'Mazda', 'Mercedes-Benz', 'Mercury', 'Mini', 'Mitsubishi', 'Nissan', 'Pontiac', 'Porsche', 'Ram', 'Saturn', 'Scion', 'Subaru', 'Suzuki', 'Tesla', 'Toyota', 'Volkswagen', 'Volvo'];
const TWO_WORD_MODELS = /^(Grand (?:Cherokee|Caravan|Prix|Marquis|Vitara)|Santa (?:Fe|Cruz)|Town (?:&|and) Country|Transit Connect|Land Cruiser|Crown Victoria|Monte Carlo|Range Rover|Model [3SXY]|[1-8] Series|Silverado \d{4}|Sierra \d{4}|CR V|HR V)\b/i;

/** eBay search results carry no year/make/model fields, so read them from the title. */
export function parseVehicleTitle(title: string): { year: number; make: string; model: string; trim: string | null } | null {
  const year = title.match(/\b(19[89]\d|20[0-4]\d)\b/);
  if (!year) return null;
  const rest = title.slice(year.index! + 4).trim();
  const make = MAKES.find((m) => new RegExp(`^${m}\\b`, 'i').test(rest));
  if (!make) return null;
  const afterMake = rest.slice(make.length).trim();
  const model = afterMake.match(TWO_WORD_MODELS)?.[0] ?? afterMake.split(/\s+/)[0];
  if (!model) return null;
  return { year: Number(year[0]), make: make === 'Chevy' ? 'Chevrolet' : make, model, trim: afterMake.slice(model.length).trim().slice(0, 60) || null };
}

export function parseEbayItem(raw: unknown): ScrapedListing | null {
  const r = obj(raw);
  const id = str(r.itemId);
  const price = num(obj(r.price).value);
  const listingUrl = str(r.itemWebUrl);
  const parsed = parseVehicleTitle(str(r.title) ?? '');
  if (!id || !price || !listingUrl || !parsed) return null;
  const loc = obj(r.itemLocation);

  return {
    source: 'ebay', externalId: id, vin: null, make: parsed.make, model: parsed.model, modelYear: parsed.year, trim: parsed.trim,
    bodyStyle: null, exteriorColor: null, interiorColor: null, mileage: null, price, titleStatus: null,
    transmission: null, engine: null, drivetrain: null, fuelType: null, mpgCity: null, mpgHighway: null,
    dealerName: str(obj(r.seller).username), dealerCity: str(loc.city), dealerState: str(loc.stateOrProvince), dealerZip: str(loc.postalCode),
    listingUrl, imageUrl: str(obj(r.image).imageUrl), daysOnMarket: null,
  };
}

/** eBay Motors through the official Browse API (EBAY_CLIENT_ID + EBAY_CLIENT_SECRET). */
export class EbayMotorsSource {
  constructor(private clientId: string, private clientSecret: string) {}

  private async token(): Promise<string> {
    const res = await fetch('https://api.ebay.com/identity/v1/oauth2/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: `Basic ${Buffer.from(`${this.clientId}:${this.clientSecret}`).toString('base64')}`,
      },
      body: new URLSearchParams({ grant_type: 'client_credentials', scope: 'https://api.ebay.com/oauth/api_scope' }),
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) throw new Error(`eBay sign-in failed (${res.status}). Check EBAY_CLIENT_ID and EBAY_CLIENT_SECRET.`);
    const token = str(obj(await res.json()).access_token);
    if (!token) throw new Error('eBay sign-in returned no token');
    return token;
  }

  async scrape(opts: ScraperOptions): Promise<ScrapedListing[]> {
    const token = await this.token();
    const out: ScrapedListing[] = [];
    for (let page = 0; page < (opts.maxPages ?? 3); page++) {
      const params = new URLSearchParams({
        category_ids: '6001', // Cars & Trucks
        // Auctions are left out: a current bid is not a real asking price.
        filter: `price:[500..${opts.maxPrice ?? 15000}],priceCurrency:USD,buyingOptions:{FIXED_PRICE|CLASSIFIED_AD}`,
        limit: String(PAGE_SIZE), offset: String(page * PAGE_SIZE),
      });
      const data = await getJson(`https://api.ebay.com/buy/browse/v1/item_summary/search?${params}`, {
        Authorization: `Bearer ${token}`, 'X-EBAY-C-MARKETPLACE-ID': 'EBAY_US',
        'X-EBAY-C-ENDUSERCTX': `contextualLocation=${encodeURIComponent(`country=US,zip=${opts.zipCode}`)}`,
      }, 'eBay');
      const rows = Array.isArray(data.itemSummaries) ? data.itemSummaries : [];
      out.push(...rows.map(parseEbayItem).filter((l): l is ScrapedListing => l !== null));
      if (rows.length < PAGE_SIZE) break;
    }
    return out;
  }
}
