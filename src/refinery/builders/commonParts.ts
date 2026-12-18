import * as THREE from 'three';
import {
  buildOrthogonalPipeCurve,
  buildPressureVesselProfile,
  computeHelicalStairTransforms,
} from '../geometryMath';
import type { RefineryMaterials } from '../materials';

const _dummy = new THREE.Object3D();

/**
 * Marks all shadow-casting meshes within a modular assembly cleanly.
 */
export function enableShadows(obj: THREE.Object3D, cast = true, receive = true): void {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

/**
 * Builds an authentic multi-part distillation/process column with:
 * - Concrete octagonal plinth
 * - Lathe-turned dished shell + skirt
 * - Stiffening rings & bolted manways
 * - Annular maintenance platforms with safety-yellow handrails
 * - Helical wrap-around staircase via InstancedMesh treads & TubeGeometry rail
 */
export function createFlangedColumn(
  mats: RefineryMaterials,
  opts: {
    baseRadius: number;
    topRadius?: number;
    skirtHeight?: number;
    totalHeight: number;
    transitionY?: number;
    platformElevations?: number[];
    withHelicalStairs?: boolean;
    shellMaterial?: THREE.Material;
    plinthHeight?: number;
  }
): THREE.Group {
  const {
    baseRadius,
    topRadius = baseRadius,
    skirtHeight = 3.2,
    totalHeight,
    transitionY,
    platformElevations = [],
    withHelicalStairs = true,
    shellMaterial = mats.cladMetal,
    plinthHeight = 0.55,
  } = opts;

  const group = new THREE.Group();

  // 1. Concrete foundation plinth (grounded at local Y=0)
  const plinthGeo = new THREE.CylinderGeometry(
    baseRadius * 1.32,
    baseRadius * 1.42,
    plinthHeight,
    8
  );
  const plinth = new THREE.Mesh(plinthGeo, mats.concreteCurb);
  plinth.position.y = plinthHeight * 0.5;
  group.add(plinth);

  // 2. Lathe-turned pressure vessel body
  const profile = buildPressureVesselProfile({
    baseRadius,
    topRadius,
    skirtHeight,
    totalHeight,
    transitionY,
  });
  const shellGeo = new THREE.LatheGeometry(profile, 28);
  const shell = new THREE.Mesh(shellGeo, shellMaterial);
  shell.position.y = plinthHeight;
  shell.userData.isShell = true;
  group.add(shell);

  // 3. Stiffening rings & insulation seam collars
  const ringCount = Math.max(2, Math.floor((totalHeight - skirtHeight) / 5.5));
  for (let i = 1; i <= ringCount; i++) {
    const ry = skirtHeight + (i / (ringCount + 1)) * (totalHeight - skirtHeight - 1.5);
    const localR =
      transitionY !== undefined && ry > transitionY ? topRadius : baseRadius;
    const ringGeo = new THREE.TorusGeometry(localR + 0.06, 0.06, 8, 28);
    ringGeo.rotateX(Math.PI / 2);
    const ring = new THREE.Mesh(ringGeo, mats.cladDark);
    ring.position.y = plinthHeight + ry;
    group.add(ring);
  }

  // 4. Overhead vapor nozzle + flange collar at crown
  const crownNozzleR = Math.max(0.22, topRadius * 0.24);
  const nozzleGeo = new THREE.CylinderGeometry(crownNozzleR, crownNozzleR, 1.35, 16);
  const nozzle = new THREE.Mesh(nozzleGeo, mats.pipeGalvanized);
  nozzle.position.y = plinthHeight + totalHeight + 0.45;
  group.add(nozzle);

  const flangeGeo = new THREE.CylinderGeometry(
    crownNozzleR * 1.45,
    crownNozzleR * 1.45,
    0.12,
    16
  );
  const flange = new THREE.Mesh(flangeGeo, mats.structuralDark);
  flange.position.y = plinthHeight + totalHeight + 1.08;
  group.add(flange);

  // 5. Annular Maintenance Platforms with grating & yellow handrails
  for (const py of platformElevations) {
    const localR =
      transitionY !== undefined && py > transitionY ? topRadius : baseRadius;
    const platform = createMaintenancePlatform(mats, localR + 0.1, localR + 1.25);
    platform.position.y = plinthHeight + py;
    group.add(platform);
  }

  // 6. Helical staircase wrapping column
  if (withHelicalStairs && totalHeight > 10) {
    const startY = 0.6;
    const endY =
      platformElevations.length > 0
        ? platformElevations[platformElevations.length - 1]
        : totalHeight - 3.0;
    const stairR = Math.max(baseRadius, topRadius);
    const steps = computeHelicalStairTransforms({
      columnRadius: stairR,
      startY,
      endY,
      stepHeight: 0.34,
      radialOffset: 0.58,
    });

    if (steps.length > 0) {
      const treadGeo = new THREE.BoxGeometry(0.95, 0.06, 0.36);
      const treadInst = new THREE.InstancedMesh(treadGeo, mats.gratingSteel, steps.length);
      const postGeo = new THREE.CylinderGeometry(0.03, 0.03, 1.05, 6);
      const postInst = new THREE.InstancedMesh(
        postGeo,
        mats.safetyYellow,
        Math.ceil(steps.length / 2)
      );

      const railPoints: THREE.Vector3[] = [];
      let postIdx = 0;

      steps.forEach((s, idx) => {
        _dummy.position.set(s.x, plinthHeight + s.y, s.z);
        _dummy.rotation.set(0, -s.angle, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        treadInst.setMatrixAt(idx, _dummy.matrix);

        const outerR = stairR + 1.02;
        const ox = Math.cos(s.angle) * outerR;
        const oz = Math.sin(s.angle) * outerR;
        railPoints.push(new THREE.Vector3(ox, plinthHeight + s.y + 1.02, oz));

        if (idx % 2 === 0 && postIdx < postInst.count) {
          _dummy.position.set(ox, plinthHeight + s.y + 0.52, oz);
          _dummy.rotation.set(0, 0, 0);
          _dummy.updateMatrix();
          postInst.setMatrixAt(postIdx++, _dummy.matrix);
        }
      });

      treadInst.instanceMatrix.needsUpdate = true;
      treadInst.computeBoundingSphere();
      postInst.instanceMatrix.needsUpdate = true;
      postInst.computeBoundingSphere();
      group.add(treadInst);
      group.add(postInst);

      if (railPoints.length >= 4) {
        const railCurve = new THREE.CatmullRomCurve3(railPoints);
        const railGeo = new THREE.TubeGeometry(railCurve, steps.length, 0.035, 6, false);
        const railMesh = new THREE.Mesh(railGeo, mats.safetyYellow);
        group.add(railMesh);
      }
    }
  }

  return group;
}

/**
 * Builds an annular maintenance deck ring with grating, toe-kick, and double guardrails.
 */
export function createMaintenancePlatform(
  mats: RefineryMaterials,
  innerR: number,
  outerR: number
): THREE.Group {
  const group = new THREE.Group();

  const deckShape = new THREE.Shape();
  deckShape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
  deckShape.holes.push(hole);

  const deckGeo = new THREE.ExtrudeGeometry(deckShape, {
    depth: 0.1,
    bevelEnabled: false,
    curveSegments: 24,
  });
  deckGeo.rotateX(Math.PI / 2);
  const deck = new THREE.Mesh(deckGeo, mats.gratingSteel);
  group.add(deck);

  // Top & mid safety yellow guardrails
  for (const h of [0.55, 1.05]) {
    const railGeo = new THREE.TorusGeometry(outerR - 0.05, 0.035, 6, 28);
    railGeo.rotateX(Math.PI / 2);
    const rail = new THREE.Mesh(railGeo, mats.safetyYellow);
    rail.position.y = h;
    group.add(rail);
  }

  // Vertical stanchion posts
  const postCount = 12;
  const postGeo = new THREE.CylinderGeometry(0.032, 0.032, 1.08, 6);
  const postInst = new THREE.InstancedMesh(postGeo, mats.safetyYellow, postCount);
  for (let i = 0; i < postCount; i++) {
    const a = (i / postCount) * Math.PI * 2;
    _dummy.position.set(
      Math.cos(a) * (outerR - 0.05),
      0.54,
      Math.sin(a) * (outerR - 0.05)
    );
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    postInst.setMatrixAt(i, _dummy.matrix);
  }
  postInst.instanceMatrix.needsUpdate = true;
  postInst.computeBoundingSphere();
  group.add(postInst);

  return group;
}

/**
 * Builds a structural steel H-beam portal bent for refinery pipe racks.
 */
export function createPipeRackBent(
  mats: RefineryMaterials,
  width: number,
  tiers: number[]
): THREE.Group {
  const group = new THREE.Group();
  const maxH = tiers[tiers.length - 1] + 0.6;
  const halfW = width * 0.5;

  const pierGeo = new THREE.BoxGeometry(0.75, 0.55, 0.75);
  const colGeo = new THREE.BoxGeometry(0.32, maxH, 0.32);
  const beamGeo = new THREE.BoxGeometry(width + 0.4, 0.28, 0.28);

  for (const sx of [-halfW, halfW]) {
    const pier = new THREE.Mesh(pierGeo, mats.concreteCurb);
    pier.position.set(sx, 0.275, 0);
    group.add(pier);

    const col = new THREE.Mesh(colGeo, mats.structuralSteel);
    col.position.set(sx, 0.55 + maxH * 0.5, 0);
    group.add(col);
  }

  for (const ty of tiers) {
    const beam = new THREE.Mesh(beamGeo, mats.structuralSteel);
    beam.position.set(0, ty, 0);
    group.add(beam);
  }

  return group;
}

/**
 * Builds a stacked bank of TEMA shell-and-tube heat exchangers on concrete saddles.
 */
export function createHeatExchangerBank(
  mats: RefineryMaterials,
  pairCount = 4
): THREE.Group {
  const group = new THREE.Group();
  const spacingX = 2.1;

  const saddleGeo = new THREE.BoxGeometry(0.95, 0.85, 0.45);
  const shellGeo = new THREE.CylinderGeometry(0.56, 0.56, 4.8, 18);
  shellGeo.rotateX(Math.PI / 2);
  const headGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.85, 18);
  headGeo.rotateX(Math.PI / 2);
  const flangeGeo = new THREE.CylinderGeometry(0.70, 0.70, 0.16, 18);
  flangeGeo.rotateX(Math.PI / 2);
  const capGeo = new THREE.SphereGeometry(0.58, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  capGeo.rotateX(Math.PI / 2);

  for (let i = 0; i < pairCount; i++) {
    const x = (i - (pairCount - 1) / 2) * spacingX;

    // Two concrete saddles per stack
    for (const sz of [-1.4, 1.4]) {
      const saddle = new THREE.Mesh(saddleGeo, mats.concreteCurb);
      saddle.position.set(x, 0.425, sz);
      group.add(saddle);
    }

    // Stacked lower + upper heat exchanger shells
    for (const ey of [1.25, 2.75]) {
      const shell = new THREE.Mesh(shellGeo, mats.cladMetal);
      shell.position.set(x, ey, 0);
      group.add(shell);

      const head = new THREE.Mesh(headGeo, mats.cladDark);
      head.position.set(x, ey, 2.8);
      group.add(head);

      const flange = new THREE.Mesh(flangeGeo, mats.structuralDark);
      flange.position.set(x, ey, 2.38);
      group.add(flange);

      const rearCap = new THREE.Mesh(capGeo, mats.cladDark);
      rearCap.rotation.y = Math.PI;
      rearCap.position.set(x, ey, -2.4);
      group.add(rearCap);

      // Saddle spacer between lower and upper shell
      if (ey > 2) {
        const spacer = new THREE.Mesh(
          new THREE.BoxGeometry(0.65, 0.45, 0.35),
          mats.structuralDark
        );
        spacer.position.set(x, 2.0, -1.4);
        group.add(spacer);
        const spacer2 = spacer.clone();
        spacer2.position.set(x, 2.0, 1.4);
        group.add(spacer2);
      }
    }
  }

  return group;
}

/**
 * Builds an industrial box-type fired process furnace with radiant zone,
 * sloped breeching hood, convection section, and cylindrical flue stack.
 */
export function createProcessFurnace(
  mats: RefineryMaterials,
  opts: {
    width?: number;
    depth?: number;
    boxHeight?: number;
    stackHeight?: number;
    stackRadius?: number;
  } = {}
): THREE.Group {
  const {
    width = 11.0,
    depth = 6.2,
    boxHeight = 6.5,
    stackHeight = 19.5,
    stackRadius = 1.15,
  } = opts;

  const group = new THREE.Group();

  // Elevation legs / piers lifting radiant floor 1.6m off grade for burner access
  const legGeo = new THREE.BoxGeometry(0.45, 1.6, 0.45);
  for (const lx of [-width * 0.46, 0, width * 0.46]) {
    for (const lz of [-depth * 0.45, depth * 0.45]) {
      const leg = new THREE.Mesh(legGeo, mats.structuralDark);
      leg.position.set(lx, 0.8, lz);
      group.add(leg);
    }
  }

  // Radiant firebox with vertical structural buckstays
  const radiantGeo = new THREE.BoxGeometry(width, boxHeight, depth);
  const radiant = new THREE.Mesh(radiantGeo, mats.cladDark);
  radiant.position.y = 1.6 + boxHeight * 0.5;
  radiant.userData.isShell = true;
  group.add(radiant);

  // Buckstay structural ribs along front & back
  const ribGeo = new THREE.BoxGeometry(0.24, boxHeight + 0.3, depth + 0.36);
  for (let i = -2; i <= 2; i++) {
    const rib = new THREE.Mesh(ribGeo, mats.structuralSteel);
    rib.position.set((i / 2.2) * (width * 0.46), 1.6 + boxHeight * 0.5, 0);
    group.add(rib);
  }

  // Fuel gas burner manifold header along bottom front
  const burnerHeader = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, width * 0.9, 12),
    mats.pipeCrudeAmber
  );
  burnerHeader.rotation.z = Math.PI / 2;
  burnerHeader.position.set(0, 1.15, depth * 0.5 + 0.45);
  group.add(burnerHeader);

  // Tapered convection transition hood
  const hoodY = 1.6 + boxHeight;
  const hoodH = 2.6;
  const hoodGeo = new THREE.CylinderGeometry(
    stackRadius * 1.45,
    Math.min(width, depth) * 0.52,
    hoodH,
    4
  );
  hoodGeo.rotateY(Math.PI / 4);
  const hood = new THREE.Mesh(hoodGeo, mats.refractoryDark);
  hood.position.y = hoodY + hoodH * 0.5;
  group.add(hood);

  // Cylindrical flue stack
  const stackBaseY = hoodY + hoodH;
  const cylLen = Math.max(4, stackHeight - stackBaseY);
  const stackGeo = new THREE.CylinderGeometry(stackRadius * 0.92, stackRadius, cylLen, 20);
  const stack = new THREE.Mesh(stackGeo, mats.refractoryDark);
  stack.position.y = stackBaseY + cylLen * 0.5;
  group.add(stack);

  // Stack damper stiffening rings + top aviation beacon
  for (const frac of [0.35, 0.7, 0.97]) {
    const ringGeo = new THREE.TorusGeometry(stackRadius + 0.08, 0.06, 8, 20);
    ringGeo.rotateX(Math.PI / 2);
    const ring = new THREE.Mesh(ringGeo, mats.safetyYellow);
    ring.position.y = stackBaseY + cylLen * frac;
    group.add(ring);
  }

  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mats.beaconRed);
  beacon.position.set(stackRadius + 0.15, stackBaseY + cylLen, 0);
  group.add(beacon);

  return group;
}

/**
 * Builds an orthogonal-routed industrial process pipe using TubeGeometry + optional flange collars.
 */
export function createIndustrialPipe(
  waypoints: [number, number, number][],
  radius: number,
  material: THREE.Material,
  flangeMaterial?: THREE.Material
): THREE.Group {
  const group = new THREE.Group();
  const path = buildOrthogonalPipeCurve(waypoints, Math.max(0.45, radius * 2.5));
  const length = path.getLength();
  if (length < 0.05) return group;

  const segments = Math.min(180, Math.max(16, Math.round(length * 2.2)));
  const geo = new THREE.TubeGeometry(path, segments, radius, 10, false);
  const mesh = new THREE.Mesh(geo, material);
  group.add(mesh);

  if (flangeMaterial && waypoints.length >= 2) {
    const collarGeo = new THREE.CylinderGeometry(
      radius * 1.48,
      radius * 1.48,
      0.1,
      12
    );
    const startTangent = path.getTangent(0);
    const endTangent = path.getTangent(1);

    const f1 = new THREE.Mesh(collarGeo, flangeMaterial);
    f1.position.set(...waypoints[0]);
    f1.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), startTangent);
    group.add(f1);

    const f2 = new THREE.Mesh(collarGeo, flangeMaterial);
    f2.position.set(...waypoints[waypoints.length - 1]);
    f2.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), endTangent);
    group.add(f2);
  }

  return group;
}
