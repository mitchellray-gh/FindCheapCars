import type { ScrapedListing, ScraperOptions } from '../types';
import { getJson, num, obj, str } from './api-common';

const PAGE_SIZE = 50;

/** MarketCheck inventory API: dealer websites across the US (MARKETCHECK_API_KEY). https://docs.marketcheck.com */
export function parseMarketCheckListing(raw: unknown): ScrapedListing | null {
  const r = obj(raw);
  const build = obj(r.build);
  const dealer = obj(r.dealer);
  const photos = obj(r.media).photo_links;
  const id = str(r.id);
  const make = str(build.make);
  const model = str(build.model);
  const modelYear = num(build.year);
  const price = num(r.price);
  const listingUrl = str(r.vdp_url);
  if (!id || !make || !model || !modelYear || !price || !listingUrl) return null;

  return {
    source: 'marketcheck', externalId: id, vin: str(r.vin), make, model, modelYear,
    trim: str(build.trim), bodyStyle: str(build.body_type),
    exteriorColor: str(r.exterior_color), interiorColor: str(r.interior_color),
    mileage: num(r.miles), price,
    // true means Carfax reports a clean title; false or missing is not proof of a bad one.
    titleStatus: r.carfax_clean_title === true ? 'Clean' : null,
    transmission: str(build.transmission), engine: str(build.engine), drivetrain: str(build.drivetrain),
    fuelType: str(build.fuel_type), mpgCity: num(build.city_mpg), mpgHighway: num(build.highway_mpg),
    dealerName: str(dealer.name), dealerCity: str(dealer.city), dealerState: str(dealer.state), dealerZip: str(dealer.zip),
    listingUrl, imageUrl: Array.isArray(photos) ? str(photos[0]) : null, daysOnMarket: num(r.dom),
  };
}

export class MarketCheckSource {
  constructor(private apiKey: string) {}

  async scrape(opts: ScraperOptions): Promise<ScrapedListing[]> {
    const out: ScrapedListing[] = [];
    for (let page = 0; page < (opts.maxPages ?? 3); page++) {
      const params = new URLSearchParams({
        api_key: this.apiKey, car_type: 'used', zip: opts.zipCode, radius: String(opts.radius ?? 100),
        price_range: `1-${opts.maxPrice ?? 15000}`, rows: String(PAGE_SIZE), start: String(page * PAGE_SIZE),
      });
      const data = await getJson(`https://api.marketcheck.com/v2/search/car/active?${params}`, {}, 'MarketCheck');
      const rows = Array.isArray(data.listings) ? data.listings : [];
      out.push(...rows.map(parseMarketCheckListing).filter((l): l is ScrapedListing => l !== null));
      if (rows.length < PAGE_SIZE) break;
    }
    return out;
  }
}
