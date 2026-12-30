import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseAutoDevListing, parseEbayItem, parseMarketCheckListing, parseVehicleTitle } from '@auto-find/scraping';
import { buildSearchLinks } from '../src/lib/search-links';

test('eBay titles give year, make and model', () => {
  assert.deepEqual(parseVehicleTitle('2012 Toyota Camry LE'), { year: 2012, make: 'Toyota', model: 'Camry', trim: 'LE' });
  assert.equal(parseVehicleTitle('2014 Jeep Grand Cherokee Limited 4x4')?.model, 'Grand Cherokee');
  assert.equal(parseVehicleTitle('2010 Chevy Silverado 1500 LT')?.make, 'Chevrolet');
  assert.equal(parseVehicleTitle('Toyota Camry parts only'), null);
  assert.equal(parseVehicleTitle('2012 Custom Trailer'), null);
});

test('adapters drop listings that miss required fields', () => {
  assert.equal(parseAutoDevListing({}), null);
  assert.equal(parseMarketCheckListing(null), null);
  assert.equal(parseEbayItem({ itemId: 'v1|1|0', title: '2012 Toyota Camry' }), null);
});

test('a missing clean-title flag is unknown, not clean', () => {
  const base = { id: 'a', price: 9000, vdp_url: 'https://x.test', build: { make: 'Honda', model: 'Civic', year: 2014 } };
  assert.equal(parseMarketCheckListing(base)?.titleStatus, null);
  assert.equal(parseMarketCheckListing({ ...base, carfax_clean_title: true })?.titleStatus, 'Clean');
});

test('search links carry the search and skip Craigslist without a city', () => {
  const links = buildSearchLinks({ make: 'Toyota', model: 'Camry', maxPrice: 9000, zip: '60601' });
  assert.ok(!links.some((l) => l.name === 'Craigslist'));
  assert.ok(links.every((l) => new URL(l.url).protocol === 'https:'));
  assert.match(links.find((l) => l.name === 'Cars.com')!.url, /toyota-camry/);
  const cl = buildSearchLinks({ craigslistCity: 'evil.com/x' }).find((l) => l.name === 'Craigslist')!;
  assert.equal(new URL(cl.url).hostname, 'evilcomx.craigslist.org');
});
