import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { distanceKm, estimateDeliveryMins } from './geo.util.js';

describe('Geo Utilities', () => {
  it('calculates Haversine distance between two Bengaluru points', () => {
    const km = distanceKm(12.9756, 77.6045, 12.9784, 77.6408);
    assert.ok(km > 3.5 && km < 4.5, `Expected ~3.95km, got ${km}`);
  });

  it('estimates delivery minutes from prep time and distance', () => {
    assert.equal(estimateDeliveryMins(20, 4), 38);
    assert.equal(estimateDeliveryMins(5, 1), 15);
  });
});
