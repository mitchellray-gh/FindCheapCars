import { test } from 'node:test';
import assert from 'node:assert/strict';
import { carComplaintsUrl, issuePenalty, matchIssues, modelMatches, parseDisplacement, riskLevel } from '../src/lib/knowledge/match';
import { KNOWN_ISSUES } from '../src/lib/knowledge/issues';
import { lookupBaseRating } from '../src/lib/knowledge/ratings';

const ids = (q: Parameters<typeof matchIssues>[0]) => matchIssues(q).map((i) => `${i.id}:${i.certainty}`);

test('model names from different sites match without crossing models', () => {
  assert.ok(modelMatches('Silverado 1500', 'Silverado'));
  assert.ok(modelMatches('SONATA', 'Sonata'));
  assert.ok(modelMatches('Mazda3', '3', 'Mazda'));
  assert.ok(modelMatches('Town & Country', 'Town and Country'));
  assert.ok(!modelMatches('Grand Cherokee', 'Cherokee'));
  assert.ok(!modelMatches('Santa Cruz', 'Santa Fe'));
  assert.ok(!modelMatches('Fusion', 'Focus'));
});

test('engine size is read from common formats', () => {
  assert.equal(parseDisplacement('2.4L 4-Cyl (G4KJ)'), 2.4);
  assert.equal(parseDisplacement('1.5T I4'), 1.5);
  assert.equal(parseDisplacement('Regular Unleaded V-6 3.5 L/213'), 3.5);
  assert.equal(parseDisplacement('4-Cyl'), null);
  assert.equal(parseDisplacement(null), null);
});

test('issues depend on engine, year and transmission', () => {
  assert.deepEqual(ids({ make: 'Hyundai', model: 'Sonata', year: 2013, engine: '2.4L 4-Cyl' }), ['theta2-gdi:likely']);
  assert.deepEqual(ids({ make: 'Hyundai', model: 'Sonata', year: 2013 }), ['theta2-gdi:possible']);
  assert.deepEqual(ids({ make: 'Hyundai', model: 'Sonata', year: 2013, engine: '1.6L' }), []);
  assert.deepEqual(ids({ make: 'Hyundai', model: 'Sonata', year: 2020, engine: '2.4L' }), []);
  assert.deepEqual(ids({ make: 'Ford', model: 'Focus', year: 2014, transmission: '5-Speed Manual' }), []);
  assert.deepEqual(ids({ make: 'Ford', model: 'Focus', year: 2014, transmission: '6-Speed Automatic' }), ['ford-dps6:likely']);
  assert.deepEqual(ids({ make: 'Ford', model: 'Focus', year: 2014 }), ['ford-dps6:possible']);
});

test('turbo-only and non-turbo issues are not confused', () => {
  assert.deepEqual(ids({ make: 'Volkswagen', model: 'Jetta', year: 2012, engine: '2.0L 4-Cyl' }), ['vw-ea888:possible']);
  assert.deepEqual(ids({ make: 'Volkswagen', model: 'Jetta', year: 2012, engine: '2.0L 4-Cyl Turbo' }), ['vw-ea888:likely']);
  assert.deepEqual(ids({ make: 'Ford', model: 'Explorer', year: 2014, engine: '3.5L V6 EcoBoost' }), []);
  assert.deepEqual(ids({ make: 'Ford', model: 'Explorer', year: 2014, engine: '3.5L V6' }), ['ford-cyclone-pump:likely']);
});

test('risk level and penalty follow certainty', () => {
  const likely = matchIssues({ make: 'Hyundai', model: 'Sonata', year: 2013, engine: '2.4L' });
  const possible = matchIssues({ make: 'Hyundai', model: 'Sonata', year: 2013 });
  assert.equal(riskLevel(likely), 'serious');
  assert.equal(riskLevel(possible), 'check');
  assert.equal(riskLevel([]), 'none');
  assert.ok(issuePenalty(likely) > issuePenalty(possible));
});

test('ratings use the right generation', () => {
  assert.equal(lookupBaseRating('FORD', 'ESCAPE', 2014), 2.4);
  assert.equal(lookupBaseRating('Ford', 'Escape', 2018), 3.2);
  assert.equal(lookupBaseRating('Ford', 'Escape', 2002), null);
  assert.equal(lookupBaseRating('Lada', 'Niva', 2015), null);
});

test('every issue has a source, checks and valid years', () => {
  assert.equal(new Set(KNOWN_ISSUES.map((i) => i.id)).size, KNOWN_ISSUES.length);
  for (const i of KNOWN_ISSUES) {
    assert.match(i.source.url, /^https:\/\//, i.id);
    assert.ok(i.warningSigns.length && i.beforeYouBuy, i.id);
    for (const r of i.vehicles) assert.ok(r.from <= r.to, i.id);
  }
});

test('CarComplaints links use the names that site uses', () => {
  assert.equal(carComplaintsUrl('HYUNDAI', 'Sonata', 2013), 'https://www.carcomplaints.com/Hyundai/Sonata/2013/');
  assert.equal(carComplaintsUrl('MERCEDES-BENZ', 'C300', 2013), 'https://www.carcomplaints.com/Mercedes-Benz/C300/2013/');
  assert.equal(carComplaintsUrl('BMW', '3 Series', 2013), 'https://www.carcomplaints.com/BMW/');
});
