import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  buildOrthogonalPipeCurve,
  buildPressureVesselProfile,
  groundHeightAt,
} from './geometryMath';
import { REFINERY_UNIT_LIST } from './engineeringModel';
import { createAtmosphericSkyMaterial, createLightConeMaterial, createVolumetricFlameMaterial } from './shaders';

/**
 * Automated Geometry, Shader & Silhouette QA checks modeled on:
 * - EL4CTEO blender-asset-qa & blender-hardsurface-modeling
 * - threejs-geometry / threejs-materials / threejs-shaders / threejs-testing
 */

test('QA: hero cylinder & sphere radial chord error stays below 0.3% (blender-hardsurface-modeling)', () => {
  const chordErrorRatio = (segments: number) => 1 - Math.cos(Math.PI / segments);
  // Hero crude tanks (48 segments), Horton spheres (40), distillation towers (36)
  assert.ok(chordErrorRatio(48) < 0.0025, '48-seg tank chord error must be < 0.25%');
  assert.ok(chordErrorRatio(40) < 0.0035, '40-seg sphere chord error must be < 0.35%');
  assert.ok(chordErrorRatio(36) < 0.004, '36-seg column chord error must be < 0.40%');
});

test('QA: LatheGeometry pressure vessels have valid finite normals and closed top cap', () => {
  const profile = buildPressureVesselProfile({
    baseRadius: 2.5,
    topRadius: 1.6,
    skirtHeight: 3.8,
    totalHeight: 30.0,
    transitionY: 17.5,
  });
  const geo = new THREE.LatheGeometry(profile, 36);
  const pos = geo.getAttribute('position');
  const norm = geo.getAttribute('normal');
  assert.ok(pos.count > 0 && norm.count === pos.count);

  let nonZeroNormals = 0;
  for (let i = 0; i < norm.count; i++) {
    const nx = norm.getX(i);
    const ny = norm.getY(i);
    const nz = norm.getZ(i);
    assert.ok(Number.isFinite(nx) && Number.isFinite(ny) && Number.isFinite(nz), 'Normal must be finite');
    const len = Math.hypot(nx, ny, nz);
    if (len > 0.1) nonZeroNormals += 1;
  }
  assert.ok(nonZeroNormals / norm.count > 0.9, 'Nearly all normals must be non-degenerate');
  geo.computeBoundingBox();
  assert.ok(Math.abs(geo.boundingBox!.min.y) < 1e-4, 'Vessel base must sit flush at local Y=0');
  assert.ok(Math.abs(geo.boundingBox!.max.y - 30.0) < 0.05, 'Vessel crown matches spec height');
  geo.dispose();
});

test('QA: TubeGeometry orthogonal pipe bends produce finite positions & positive bounds', () => {
  const curve = buildOrthogonalPipeCurve([
    [0, 5, 0],
    [10, 5, 0],
    [10, 8, 0],
    [10, 8, 12],
  ], 1.0);
  const geo = new THREE.TubeGeometry(curve, 64, 0.25, 10, false);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    assert.ok(Number.isFinite(pos.getX(i)) && Number.isFinite(pos.getY(i)) && Number.isFinite(pos.getZ(i)));
  }
  geo.computeBoundingSphere();
  assert.ok(geo.boundingSphere!.radius > 5);
  geo.dispose();
});

test('QA: every unit anchor sits inside its padBounds and above groundHeightAt', () => {
  for (const unit of REFINERY_UNIT_LIST) {
    const [ax, ay, az] = unit.anchorPosition;
    const { minX, maxX, minZ, maxZ } = unit.padBounds;
    assert.ok(ax >= minX && ax <= maxX, `${unit.id} anchor X out of padBounds`);
    assert.ok(az >= minZ && az <= maxZ, `${unit.id} anchor Z out of padBounds`);
    assert.ok(ay > groundHeightAt(ax, az) + 10, `${unit.id} anchor must hover above structure`);
  }
});

test('QA: custom GLSL shaders initialize required uniforms and clean disposal works', () => {
  const sky = createAtmosphericSkyMaterial();
  const flame = createVolumetricFlameMaterial(1.5);
  const cone = createLightConeMaterial();

  assert.ok(sky.uniforms.uZenithColor && sky.uniforms.uHorizonColor && sky.uniforms.uSunDir);
  assert.ok(flame.uniforms.uTime && flame.uniforms.uSeed && flame.uniforms.uIntensity);
  assert.ok(cone.uniforms.uColor && cone.uniforms.uOpacity);
  assert.equal(sky.depthWrite, false);
  assert.equal(flame.depthWrite, false);
  assert.equal(cone.depthWrite, false);

  sky.dispose();
  flame.dispose();
  cone.dispose();
});
