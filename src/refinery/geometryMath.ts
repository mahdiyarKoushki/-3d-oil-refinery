import * as THREE from 'three';

export interface HelicalStepTransform {
  x: number;
  y: number;
  z: number;
  angle: number;
}

export interface FlangeRingSpec {
  y: number;
  outerRadius: number;
  thickness: number;
}

/**
 * Returns the authoritative ground elevation (meters) at any world (x, z) coordinate
 * so every prop, pad, tank, and column is grounded flush with zero floating or Z-fighting.
 */
export function groundHeightAt(x: number, z: number): number {
  // CDU/VDU twin-train pad
  if (x >= -168 && x <= -94 && z >= -102 && z <= -16) return 0.28;
  // FCC pad
  if (x >= -82 && x <= -26 && z >= -98 && z <= -16) return 0.28;
  // Hydro / Reformer pad
  if (x >= -14 && x <= 46 && z >= -98 && z <= -16) return 0.28;
  // Alkylation & Isomerization pad
  if (x >= 58 && x <= 112 && z >= -98 && z <= -16) return 0.28;
  // Sulfur Recovery pad
  if (x >= 124 && x <= 172 && z >= -98 && z <= -16) return 0.28;
  // Tank Farm gravel basin
  if (x >= -172 && x <= -32 && z >= 18 && z <= 112) return 0.14;
  // Loading Terminal concrete pad
  if (x >= -20 && x <= 42 && z >= 18 && z <= 112) return 0.25;
  // Utilities & Twin Flare pad
  if (x >= 54 && x <= 172 && z >= 18 && z <= 112) return 0.28;
  // Main East-West boulevards
  if (Math.abs(z - -8.5) <= 2.5 || Math.abs(z - 10.5) <= 2.5) return 0.04;
  return 0;
}

/**
 * Generates deterministic helical staircase step transforms wrapping a cylindrical column.
 */
export function computeHelicalStairTransforms(params: {
  columnRadius: number;
  startY: number;
  endY: number;
  stepHeight?: number;
  radialOffset?: number;
  startAngle?: number;
  turnsPer10m?: number;
}): HelicalStepTransform[] {
  const {
    columnRadius,
    startY,
    endY,
    stepHeight = 0.28,
    radialOffset = 0.55,
    startAngle = 0,
    turnsPer10m = 0.65,
  } = params;

  const height = Math.max(0, endY - startY);
  if (height === 0) return [];

  const count = Math.max(2, Math.round(height / stepHeight));
  const radius = columnRadius + radialOffset;
  const totalAngle = (height / 10) * turnsPer10m * Math.PI * 2;
  const steps: HelicalStepTransform[] = [];

  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const angle = startAngle + t * totalAngle;
    steps.push({
      x: Math.cos(angle) * radius,
      y: startY + t * height,
      z: Math.sin(angle) * radius,
      angle,
    });
  }
  return steps;
}

/**
 * Generates a LatheGeometry 2D profile for an industrial pressure vessel or distillation column
 * with a structural skirt base, cylindrical shell, stepped transition (optional), and 2:1 elliptical dished head.
 */
export function buildPressureVesselProfile(params: {
  baseRadius: number;
  topRadius?: number;
  skirtHeight: number;
  totalHeight: number;
  transitionY?: number;
}): THREE.Vector2[] {
  const {
    baseRadius,
    topRadius = baseRadius,
    skirtHeight,
    totalHeight,
    transitionY,
  } = params;

  const headHeight = topRadius * 0.52;
  const shellTopY = Math.max(skirtHeight + 1, totalHeight - headHeight);
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(baseRadius * 1.08, 0),
    new THREE.Vector2(baseRadius * 1.08, 0.25),
    new THREE.Vector2(baseRadius * 1.02, 0.35),
    new THREE.Vector2(baseRadius * 1.02, skirtHeight),
    new THREE.Vector2(baseRadius, skirtHeight + 0.05),
  ];

  if (
    transitionY !== undefined &&
    Math.abs(topRadius - baseRadius) > 0.05 &&
    transitionY > skirtHeight + 1 &&
    transitionY < shellTopY - 1
  ) {
    const coneHeight = Math.min(2.4, Math.abs(baseRadius - topRadius) * 1.6);
    pts.push(new THREE.Vector2(baseRadius, transitionY - coneHeight * 0.5));
    pts.push(new THREE.Vector2(topRadius, transitionY + coneHeight * 0.5));
  }

  pts.push(new THREE.Vector2(topRadius, shellTopY));

  // 2:1 elliptical dished top head
  const headSegments = 8;
  for (let i = 1; i <= headSegments; i++) {
    const theta = (i / headSegments) * (Math.PI / 2);
    const r = i === headSegments ? 0 : Math.cos(theta) * topRadius;
    const y = shellTopY + Math.sin(theta) * headHeight;
    pts.push(new THREE.Vector2(Math.max(0, r), y));
  }

  return pts;
}

/**
 * Generates an orthogonal-rounded industrial pipeline CurvePath from waypoint tuples
 * so process pipes turn cleanly on 90-degree bends like real ASME B31.3 piping.
 */
export function buildOrthogonalPipeCurve(
  waypoints: [number, number, number][],
  bendRadius = 0.6
): THREE.CurvePath<THREE.Vector3> {
  const path = new THREE.CurvePath<THREE.Vector3>();
  if (waypoints.length < 2) return path;

  const pts = waypoints.map(([x, y, z]) => new THREE.Vector3(x, y, z));
  if (pts.length === 2) {
    path.add(new THREE.LineCurve3(pts[0], pts[1]));
    return path;
  }

  let currentStart = pts[0].clone();

  for (let i = 1; i < pts.length - 1; i++) {
    const prev = pts[i - 1];
    const corner = pts[i];
    const next = pts[i + 1];

    const vIn = new THREE.Vector3().subVectors(corner, prev);
    const vOut = new THREE.Vector3().subVectors(next, corner);
    const lenIn = vIn.length();
    const lenOut = vOut.length();

    if (lenIn < 0.01 || lenOut < 0.01) continue;

    const r = Math.min(bendRadius, lenIn * 0.4, lenOut * 0.4);
    const pBefore = corner.clone().addScaledVector(vIn.normalize(), -r);
    const pAfter = corner.clone().addScaledVector(vOut.normalize(), r);

    if (currentStart.distanceTo(pBefore) > 0.01) {
      path.add(new THREE.LineCurve3(currentStart, pBefore));
    }
    path.add(new THREE.QuadraticBezierCurve3(pBefore, corner, pAfter));
    currentStart = pAfter;
  }

  const last = pts[pts.length - 1];
  if (currentStart.distanceTo(last) > 0.01) {
    path.add(new THREE.LineCurve3(currentStart, last));
  }

  return path;
}

/**
 * Computes evenly spaced bolt positions around a circular pipe or column flange.
 */
export function computeBoltRingPositions(
  radius: number,
  boltCount: number
): Array<{ x: number; z: number; angle: number }> {
  const bolts: Array<{ x: number; z: number; angle: number }> = [];
  for (let i = 0; i < boltCount; i++) {
    const angle = (i / boltCount) * Math.PI * 2;
    bolts.push({
      x: Math.cos(angle) * radius,
      z: Math.sin(angle) * radius,
      angle,
    });
  }
  return bolts;
}

/**
 * Validates that two axis-aligned 2D pad bounds have at least `minClearance` meters separation.
 */
export function hasPadClearance(
  a: { minX: number; maxX: number; minZ: number; maxZ: number },
  b: { minX: number; maxX: number; minZ: number; maxZ: number },
  minClearance = 1.5
): boolean {
  const gapX = Math.max(a.minX - b.maxX, b.minX - a.maxX);
  const gapZ = Math.max(a.minZ - b.maxZ, b.minZ - a.maxZ);
  return gapX >= minClearance || gapZ >= minClearance;
}
