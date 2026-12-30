export interface SearchLinkInput {
  make?: string;
  model?: string;
  maxPrice?: number;
  zip?: string;
  /** Craigslist site name, e.g. "chicago" for chicago.craigslist.org */
  craigslistCity?: string;
}

export interface SearchLink { name: string; note: string; url: string }

const slug = (s: string) => s.trim().toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function withParams(base: string, params: Record<string, string | number | undefined>): string {
  const qs = new URLSearchParams();
  for (const [k, val] of Object.entries(params)) if (val !== undefined && val !== '') qs.set(k, String(val));
  const s = qs.toString();
  return s ? `${base}?${s}` : base;
}

/** Links that open each site with the search already filled in. */
export function buildSearchLinks({ make = '', model = '', maxPrice, zip, craigslistCity }: SearchLinkInput): SearchLink[] {
  const mk = slug(make);
  const md = mk ? slug(model) : '';
  const words = [make, model].filter(Boolean).join(' ');
  const path = [mk, md].filter(Boolean).join('/');
  const city = (craigslistCity ?? '').toLowerCase().replace(/[^a-z]/g, '');

  const links: SearchLink[] = [
    { name: 'AutoTempest', note: 'Searches many sites at once', url: withParams('https://www.autotempest.com/results', { make: mk.replace(/-/g, ''), model: md.replace(/-/g, ''), zip, radius: zip ? 100 : undefined, maxprice: maxPrice }) },
    { name: 'Facebook Marketplace', note: 'Private sellers, often the cheapest', url: withParams('https://www.facebook.com/marketplace/search/', { query: words || 'used car', maxPrice }) },
    { name: 'CarGurus', note: 'Rates each price. Pick the car on the site', url: withParams('https://www.cargurus.com/Cars/inventorylisting/viewDetailsFilterViewInventoryListing.action', { zip, maxPrice }) },
    { name: 'eBay Motors', note: 'Dealers and private sellers', url: withParams('https://www.ebay.com/sch/6001/i.html', { _nkw: words, _udhi: maxPrice, _stpos: zip, _sadis: zip ? 100 : undefined }) },
    { name: 'Cars.com', note: 'Dealers', url: withParams('https://www.cars.com/shopping/results/', { stock_type: 'used', 'makes[]': mk.replace(/-/g, '_'), 'models[]': md ? `${mk.replace(/-/g, '_')}-${md.replace(/-/g, '_')}` : undefined, list_price_max: maxPrice, maximum_distance: zip ? 100 : undefined, zip }) },
    { name: 'AutoTrader', note: 'Dealers and private sellers', url: withParams(`https://www.autotrader.com/cars-for-sale/used-cars${path ? `/${path}` : ''}`, { maxPrice, zip }) },
    { name: 'TrueCar', note: 'Dealers. Set your price on the site', url: `https://www.truecar.com/used-cars-for-sale/listings/${path ? `${path}/` : ''}` },
    { name: 'Carvana', note: 'Delivered to you. Set your price on the site', url: `https://www.carvana.com/cars${mk ? `/${[mk, md].filter(Boolean).join('-')}` : ''}` },
    { name: 'CarMax', note: 'Fixed prices. Set your budget on the site', url: `https://www.carmax.com/cars${path ? `/${path}` : ''}` },
  ];
  if (city) {
    links.splice(2, 0, { name: 'Craigslist', note: 'Private sellers, watch for scams', url: withParams(`https://${city}.craigslist.org/search/cta`, { query: words, max_price: maxPrice, postal: zip, search_distance: zip ? 100 : undefined }) });
  }
  return links;
}
