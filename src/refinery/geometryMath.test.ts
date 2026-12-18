import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOrthogonalPipeCurve,
  buildPressureVesselProfile,
  computeBoltRingPositions,
  computeHelicalStairTransforms,
  groundHeightAt,
} from './geometryMath';

test('groundHeightAt returns exact engineered pad elevations', () => {
  assert.equal(groundHeightAt(-131, -58), 0.28); // CDU/VDU twin-train pad
  assert.equal(groundHeightAt(-54, -56), 0.28); // FCC pad
  assert.equal(groundHeightAt(16, -56), 0.28); // Hydro/Reformer pad
  assert.equal(groundHeightAt(85, -56), 0.28); // Alkylation pad
  assert.equal(groundHeightAt(148, -56), 0.28); // Sulfur Recovery pad
  assert.equal(groundHeightAt(-102, 65), 0.14); // Tank farm gravel basin
  assert.equal(groundHeightAt(11, 65), 0.25); // Loading terminal pad
  assert.equal(groundHeightAt(112, 65), 0.28); // Utilities & flare pad
  assert.equal(groundHeightAt(0, -8.5), 0.04); // Main boulevard
  assert.equal(groundHeightAt(400, 400), 0); // Perimeter terrain
});

test('computeHelicalStairTransforms generates ascending non-overlapping steps outside column radius', () => {
  const steps = computeHelicalStairTransforms({
    columnRadius: 1.8,
    startY: 2.0,
    endY: 30.0,
  });
  assert.ok(steps.length > 50);
  assert.equal(steps[0].y, 2.0);
  assert.equal(steps[steps.length - 1].y, 30.0);
  for (let i = 1; i < steps.length; i++) {
    assert.ok(steps[i].y > steps[i - 1].y);
    const r = Math.hypot(steps[i].x, steps[i].z);
    assert.ok(Math.abs(r - 2.35) < 1e-6);
  }
});

test('buildPressureVesselProfile produces closed dished head ending on centerline', () => {
  const pts = buildPressureVesselProfile({
    baseRadius: 2.4,
    topRadius: 1.5,
    skirtHeight: 3.5,
    totalHeight: 28,
    transitionY: 16,
  });
  assert.ok(pts.length >= 12);
  assert.equal(pts[0].x, 0);
  assert.equal(pts[0].y, 0);
  const last = pts[pts.length - 1];
  assert.equal(last.x, 0);
  assert.ok(Math.abs(last.y - 28) < 0.01);
});

test('buildOrthogonalPipeCurve connects waypoints cleanly with positive arc length', () => {
  const curve = buildOrthogonalPipeCurve([
    [0, 5, 0],
    [10, 5, 0],
    [10, 8, 0],
    [10, 8, 12],
  ]);
  assert.ok(curve.curves.length >= 3);
  assert.ok(curve.getLength() > 20);
});

test('computeBoltRingPositions spaces bolts uniformly around flange', () => {
  const bolts = computeBoltRingPositions(1.2, 8);
  assert.equal(bolts.length, 8);
  assert.ok(Math.abs(bolts[0].x - 1.2) < 1e-6);
  assert.ok(Math.abs(bolts[0].z) < 1e-6);
});
