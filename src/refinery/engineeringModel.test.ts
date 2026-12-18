import test from 'node:test';
import assert from 'node:assert/strict';
import {
  REFINERY_UNITS,
  REFINERY_UNIT_LIST,
  PROCESS_STREAMS,
  TOUR_STOPS,
  computeFacilityBalance,
  getCameraPreset,
} from './engineeringModel';
import { hasPadClearance } from './geometryMath';

test('all 8 refinery complexes have non-overlapping pads with >= 10m firebreak clearance', () => {
  assert.equal(REFINERY_UNIT_LIST.length, 8);
  for (let i = 0; i < REFINERY_UNIT_LIST.length; i++) {
    for (let j = i + 1; j < REFINERY_UNIT_LIST.length; j++) {
      const a = REFINERY_UNIT_LIST[i];
      const b = REFINERY_UNIT_LIST[j];
      assert.equal(
        hasPadClearance(a.padBounds, b.padBounds, 10.0),
        true,
        `Expected >= 10m firebreak between ${a.id} and ${b.id}`
      );
    }
  }
});

test('facility balance computes accurate conversion ratio and accuracy counts for 8 units', () => {
  const balance = computeFacilityBalance(REFINERY_UNITS);
  assert.equal(balance.totalCrudeCapacityBpd, 305000);
  // (96000 + 78000 + 34500) / 305000 = 68.36% -> 68.4%
  assert.equal(balance.conversionRatioPct, 68.4);
  assert.equal(balance.verifiedUnitCount, 6);
  assert.equal(balance.conceptualUnitCount, 2);
});

test('every process stream references valid refinery units and positive flow', () => {
  for (const stream of PROCESS_STREAMS) {
    assert.ok(REFINERY_UNITS[stream.fromUnit], `Missing fromUnit ${stream.fromUnit}`);
    assert.ok(REFINERY_UNITS[stream.toUnit], `Missing toUnit ${stream.toUnit}`);
    assert.ok(stream.flowRateBpd > 0);
    assert.ok(stream.waypoints.length >= 2);
  }
});

test('camera preset returns distinct coordinates for overview, entrance, and every unit', () => {
  const overview = getCameraPreset('overview');
  const entrance = getCameraPreset('entrance');
  assert.equal(overview.position.length, 3);
  assert.equal(entrance.position.length, 3);
  for (const unit of REFINERY_UNIT_LIST) {
    const preset = getCameraPreset(unit.id);
    assert.deepEqual(preset.position, unit.cameraPosition);
    assert.deepEqual(preset.target, unit.cameraTarget);
  }
});

test('guided tour starts at Aftab entrance and visits all 8 refinery units', () => {
  assert.equal(TOUR_STOPS.length, 9);
  assert.equal(TOUR_STOPS[0].focusId, 'entrance');
  const visitedUnits = new Set(TOUR_STOPS.map((s) => s.unitId).filter(Boolean));
  assert.equal(visitedUnits.size, 8);
});
