import {
  AutoDevSource, AutotraderScraper, CarGurusScraper, CarMaxScraper, CarsComScraper, EbayMotorsSource, MarketCheckSource,
} from '@auto-find/scraping';

interface Scraper {
  scrape(opts: { zipCode: string; maxPrice?: number; maxPages?: number; radius?: number }): Promise<any[]>;
}

export interface SourceDef {
  name: string;
  label: string;
  baseUrl: string;
  method: 'api' | 'playwright';
  /** Environment variables that must be set before this source works. */
  requires: string[];
  /** Needs a real browser, which Vercel functions do not have. */
  localOnly?: boolean;
  create: () => Scraper;
}

const env = (k: string) => process.env[k] ?? '';

export const SOURCE_DEFS: SourceDef[] = [
  { name: 'cargurus', label: 'CarGurus', baseUrl: 'https://www.cargurus.com', method: 'api', requires: [], create: () => new CarGurusScraper() },
  { name: 'carmax', label: 'CarMax', baseUrl: 'https://www.carmax.com', method: 'api', requires: [], create: () => new CarMaxScraper() },
  { name: 'autotrader', label: 'AutoTrader', baseUrl: 'https://www.autotrader.com', method: 'api', requires: [], create: () => new AutotraderScraper() },
  { name: 'cars.com', label: 'Cars.com', baseUrl: 'https://www.cars.com', method: 'playwright', requires: [], localOnly: true, create: () => new CarsComScraper() },
  { name: 'autodev', label: 'Auto.dev (dealer sites)', baseUrl: 'https://auto.dev', method: 'api', requires: ['AUTODEV_API_KEY'], create: () => new AutoDevSource(env('AUTODEV_API_KEY')) },
  { name: 'marketcheck', label: 'MarketCheck (dealer sites)', baseUrl: 'https://www.marketcheck.com', method: 'api', requires: ['MARKETCHECK_API_KEY'], create: () => new MarketCheckSource(env('MARKETCHECK_API_KEY')) },
  { name: 'ebay', label: 'eBay Motors', baseUrl: 'https://www.ebay.com', method: 'api', requires: ['EBAY_CLIENT_ID', 'EBAY_CLIENT_SECRET'], create: () => new EbayMotorsSource(env('EBAY_CLIENT_ID'), env('EBAY_CLIENT_SECRET')) },
];

export function sourceStatus(def: SourceDef): { ready: boolean; reason: string | null } {
  const missing = def.requires.filter((k) => !process.env[k]);
  if (missing.length) return { ready: false, reason: `Needs ${missing.join(' and ')}` };
  if (def.localOnly && process.env.VERCEL) return { ready: false, reason: 'Only works when the app runs on your computer' };
  return { ready: true, reason: null };
}
