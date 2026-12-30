import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeCompositeScore, computeReliabilityScore, computeValueScore } from '../src/lib/scoring';

const year = new Date().getFullYear() - 10;
const car = { make: 'Toyota', model: 'Camry', modelYear: year, mileage: 80000, titleStatus: null, numOwners: null, accidentCount: null, baseReliabilityScore: 0.9 };
const rel = (x = {}) => computeReliabilityScore({ ...car, ...x }).score;

test('unknown history is neutral, bad history hurts, good history helps', () => {
  assert.ok(rel({ accidentCount: 2, numOwners: 4 }) < rel());
  assert.ok(rel({ accidentCount: 0, numOwners: 1 }) > rel());
});

test('salvage titles and known issues lower the score', () => {
  assert.ok(rel({ titleStatus: 'Salvage' }) < rel());
  assert.ok(rel({ titleStatus: 'Clean' }) > rel());
  assert.equal(rel({ issuePenalty: 18 }), rel() - 18);
});

test('a reliable car at a good price can be a top pick', () => {
  const reliability = rel({ titleStatus: 'Clean' });
  const { score } = computeValueScore({ price: 7000, reliabilityScore: reliability, marketAvgPrice: 9000, serviceRecordsCount: null, daysOnMarket: null });
  assert.equal(computeCompositeScore(reliability, score).tier, 'top_pick');
});

test('scores stay between 0 and 100', () => {
  assert.equal(rel({ baseReliabilityScore: 0, mileage: 400000, titleStatus: 'Flood', issuePenalty: 30 }), 0);
  const { score } = computeValueScore({ price: 15000, reliabilityScore: 0, marketAvgPrice: 5000, serviceRecordsCount: 0, daysOnMarket: 0 });
  assert.ok(score >= 0 && score <= 100);
});
