import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matchNhtsaNames } from '@auto-find/scraping';

test('finds the names NHTSA files a car under', () => {
  const bmw = ['128I', '328I', '328I XDRIVE', '335I', '535I', 'M3', 'X5 XDRIVE35I', 'X3 XDRIVE28I'];
  assert.deepEqual(matchNhtsaNames('BMW', '3 Series', bmw), ['328I', '328I XDRIVE', '335I']);
  assert.deepEqual(matchNhtsaNames('BMW', 'X5', bmw), ['X5 XDRIVE35I']);
  const lexus = ['ES330', 'ES350', 'IS250/350', 'IS250C/350C', 'IS F'];
  assert.deepEqual(matchNhtsaNames('Lexus', 'ES 350', lexus), ['ES350']);
  assert.ok(matchNhtsaNames('Lexus', 'IS 350', lexus).includes('IS250/350'));
  assert.deepEqual(matchNhtsaNames('Mercedes-Benz', 'C300', ['C-CLASS', 'CL-CLASS', 'E-CLASS']), ['C-CLASS']);
  assert.equal(matchNhtsaNames('Ford', 'F-150', ['F-150 REGULAR CAB', 'F-150 SUPER CREW', 'F-250']).length, 2);
  assert.deepEqual(matchNhtsaNames('Mazda', '3', ['MAZDA3', 'CX-3']), ['MAZDA3']);
});

test('does not mix up different cars', () => {
  assert.deepEqual(matchNhtsaNames('Hyundai', 'Santa Cruz', ['SANTA FE', 'SONATA']), []);
  assert.deepEqual(matchNhtsaNames('Ford', 'F-15', ['F-150']), []);
});
