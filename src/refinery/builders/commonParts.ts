import * as THREE from 'three';
import {
  buildOrthogonalPipeCurve,
  buildPressureVesselProfile,
  computeBoltRingPositions,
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
      if (child.userData.noShadow) {
        child.castShadow = false;
        child.receiveShadow = false;
        return;
      }
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

/**
 * Places a subtle baked radial contact AO darkening decal flush above a pad/ground surface
 * so tanks, towers, furnaces, silos, and buildings look firmly anchored with zero floating feel.
 */
export function createContactAoDecal(
  mats: RefineryMaterials,
  radiusX: number,
  radiusZ = radiusX,
  yOffset = 0.02
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(radiusX * 2, radiusZ * 2);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mats.contactAo);
  mesh.position.y = yOffset;
  mesh.userData.noShadow = true;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

/**
 * Builds an industrial vertical safety ladder with side rails, rungs, and optional protective hoop cage.
 */
export function createSafetyLadder(
  mats: RefineryMaterials,
  height: number,
  withCage = true
): THREE.Group {
  const g = new THREE.Group();
  const width = 0.46;
  const railGeo = new THREE.CylinderGeometry(0.026, 0.026, height, 6);
  for (const sx of [-width * 0.5, width * 0.5]) {
    const rail = new THREE.Mesh(railGeo, mats.safetyYellow);
    rail.position.set(sx, height * 0.5, 0);
    g.add(rail);
  }

  const rungCount = Math.max(3, Math.floor(height / 0.34));
  const rungGeo = new THREE.CylinderGeometry(0.018, 0.018, width, 6);
  rungGeo.rotateZ(Math.PI / 2);
  const rungInst = new THREE.InstancedMesh(rungGeo, mats.safetyYellow, rungCount);
  for (let i = 0; i < rungCount; i++) {
    _dummy.position.set(0, 0.28 + i * 0.34, 0);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    rungInst.setMatrixAt(i, _dummy.matrix);
  }
  rungInst.instanceMatrix.needsUpdate = true;
  rungInst.computeBoundingSphere();
  g.add(rungInst);

  if (withCage && height > 3.6) {
    const cageStart = 2.4;
    const hoopCount = Math.max(2, Math.floor((height - cageStart) / 1.45));
    const hoopGeo = new THREE.TorusGeometry(0.38, 0.018, 5, 14, Math.PI * 1.15);
    hoopGeo.rotateX(Math.PI / 2);
    hoopGeo.rotateY(-Math.PI * 0.075);
    for (let i = 0; i <= hoopCount; i++) {
      const hy = cageStart + (i / hoopCount) * (height - cageStart);
      const hoop = new THREE.Mesh(hoopGeo, mats.safetyYellow);
      hoop.position.set(0, hy, 0.28);
      g.add(hoop);
    }
    const strapLen = height - cageStart;
    const strapGeo = new THREE.BoxGeometry(0.03, strapLen, 0.015);
    for (const a of [-0.9, 0, 0.9]) {
      const strap = new THREE.Mesh(strapGeo, mats.safetyYellow);
      strap.position.set(
        Math.sin(a) * 0.38,
        cageStart + strapLen * 0.5,
        0.28 + Math.cos(a) * 0.38
      );
      strap.rotation.y = a;
      g.add(strap);
    }
  }

  return g;
}

/**
 * Builds a flanged industrial gate valve assembly with cast body, bonnet, stem, and handwheel.
 */
export function createValveAssembly(
  mats: RefineryMaterials,
  pipeRadius = 0.22,
  wheelMat?: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(pipeRadius * 2.2, pipeRadius * 2.4, pipeRadius * 2.2),
    mats.structuralDark
  );
  g.add(body);

  const flangeGeo = new THREE.CylinderGeometry(
    pipeRadius * 1.55,
    pipeRadius * 1.55,
    0.08,
    12
  );
  flangeGeo.rotateZ(Math.PI / 2);
  for (const sx of [-pipeRadius * 1.15, pipeRadius * 1.15]) {
    const f = new THREE.Mesh(flangeGeo, mats.structuralDark);
    f.position.x = sx;
    g.add(f);
  }

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(pipeRadius * 0.28, pipeRadius * 0.38, pipeRadius * 3.1, 8),
    mats.structuralSteel
  );
  stem.position.y = pipeRadius * 1.85;
  g.add(stem);

  const wheel = new THREE.Mesh(
    new THREE.TorusGeometry(pipeRadius * 1.2, Math.max(0.035, pipeRadius * 0.14), 6, 14),
    wheelMat ?? mats.pipeFireRed
  );
  wheel.rotateX(Math.PI / 2);
  wheel.position.y = pipeRadius * 3.35;
  g.add(wheel);

  return g;
}

/**
 * Builds a horizontal industrial centrifugal pump skid (concrete plinth + motor + coupling + volute + riser).
 */
export function createCentrifugalPumpSkid(mats: RefineryMaterials): THREE.Group {
  const g = new THREE.Group();
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 0.28, 1.05),
    mats.concreteCurb
  );
  plinth.position.y = 0.14;
  g.add(plinth);

  const baseplate = new THREE.Mesh(
    new THREE.BoxGeometry(2.25, 0.12, 0.85),
    mats.structuralDark
  );
  baseplate.position.y = 0.34;
  g.add(baseplate);

  // Ribbed electric drive motor
  const motor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, 0.85, 12),
    mats.pipeGasBlue
  );
  motor.rotateZ(Math.PI / 2);
  motor.position.set(-0.55, 0.68, 0);
  g.add(motor);

  const coupling = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.24, 0.24),
    mats.safetyYellow
  );
  coupling.position.set(0.02, 0.68, 0);
  g.add(coupling);

  // Pump volute casing
  const volute = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.26, 0.38, 12),
    mats.cladDark
  );
  volute.rotateX(Math.PI / 2);
  volute.position.set(0.45, 0.68, 0);
  g.add(volute);

  // Vertical discharge nozzle + valve
  const riser = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 0.85, 10),
    mats.pipeGalvanized
  );
  riser.position.set(0.45, 1.15, 0);
  g.add(riser);

  const valve = createValveAssembly(mats, 0.09, mats.pipeFireRed);
  valve.position.set(0.45, 1.38, 0);
  g.add(valve);

  return g;
}

/**
 * Reusable elevated Fin-Fan air-cooled condenser bank with steel legs, walkways, handrails & spinning fans.
 */
export function createFinFanBank(
  mats: RefineryMaterials,
  opts: {
    cols: number;
    rows: number;
    deckY?: number;
    fanRotors: THREE.Object3D[];
  }
): THREE.Group {
  const { cols, rows, deckY = 5.4, fanRotors } = opts;
  const g = new THREE.Group();
  const cellX = 6.2;
  const cellZ = 4.2;
  const bw = cols * cellX + 1.4;
  const bd = rows * cellZ;

  // Concrete foundation piers + H-columns
  const pierGeo = new THREE.BoxGeometry(0.75, 0.5, 0.75);
  const legGeo = new THREE.BoxGeometry(0.32, deckY, 0.32);
  const xStep = cols >= 2 ? bw * 0.46 : bw * 0.4;
  for (const lx of [-xStep, 0, xStep]) {
    for (const lz of [-bd * 0.45, bd * 0.45]) {
      const pier = new THREE.Mesh(pierGeo, mats.concreteCurb);
      pier.position.set(lx, 0.25, lz);
      g.add(pier);

      const leg = new THREE.Mesh(legGeo, mats.structuralSteel);
      leg.position.set(lx, deckY * 0.5 + 0.25, lz);
      g.add(leg);
    }
  }

  // Contact AO shadow beneath deck
  g.add(createContactAoDecal(mats, bw * 0.6, bd * 0.65, 0.02));

  // Cross steel frame beams
  const beamX = new THREE.Mesh(
    new THREE.BoxGeometry(bw + 0.6, 0.34, 0.3),
    mats.structuralSteel
  );
  for (const lz of [-bd * 0.45, bd * 0.45]) {
    const b = beamX.clone();
    b.position.set(0, deckY + 0.08, lz);
    g.add(b);
  }

  // Plenum fin-tube box
  const finPlenum = new THREE.Mesh(
    new THREE.BoxGeometry(bw, 1.05, bd),
    mats.cladDark
  );
  finPlenum.position.y = deckY + 0.7;
  g.add(finPlenum);

  // Header boxes along both long sides
  for (const hz of [-bd * 0.5 - 0.28, bd * 0.5 + 0.28]) {
    const hdr = new THREE.Mesh(
      new THREE.BoxGeometry(bw - 0.4, 0.72, 0.48),
      mats.structuralDark
    );
    hdr.position.set(0, deckY + 0.7, hz);
    g.add(hdr);
  }

  // Perimeter yellow guardrails on maintenance deck
  for (const rz of [-bd * 0.49, bd * 0.49]) {
    const r = new THREE.Mesh(
      new THREE.BoxGeometry(bw + 0.3, 0.07, 0.07),
      mats.safetyYellow
    );
    r.position.set(0, deckY + 2.25, rz);
    g.add(r);
  }

  // Fan shrouds & animated rotors
  const ringGeo = new THREE.CylinderGeometry(1.38, 1.28, 0.62, 18, 1, true);
  const ringMat = mats.structuralDark.clone();
  ringMat.side = THREE.DoubleSide;
  const bladeGeo = new THREE.BoxGeometry(2.35, 0.06, 0.24);
  const guardGeo = new THREE.TorusGeometry(1.36, 0.025, 5, 18);
  guardGeo.rotateX(Math.PI / 2);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const fx = (c - (cols - 1) * 0.5) * cellX;
      const fz = (r - (rows - 1) * 0.5) * cellZ;

      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.set(fx, deckY + 1.5, fz);
      g.add(ring);

      const guard = new THREE.Mesh(guardGeo, mats.safetyYellow);
      guard.position.set(fx, deckY + 1.82, fz);
      g.add(guard);

      const rotor = new THREE.Group();
      rotor.position.set(fx, deckY + 1.44, fz);
      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.24, 0.3, 10),
        mats.structuralDark
      );
      rotor.add(hub);
      for (let b = 0; b < 3; b++) {
        const blade = new THREE.Mesh(bladeGeo, mats.safetyYellow);
        blade.rotation.y = (b / 3) * Math.PI;
        blade.rotation.x = 0.2;
        rotor.add(blade);
      }
      rotor.rotation.y = (r * cols + c) * 0.85;
      fanRotors.push(rotor);
      g.add(rotor);
    }
  }

  // Side access ladder to top deck
  const ladder = createSafetyLadder(mats, deckY + 1.25, true);
  ladder.position.set(-bw * 0.5 - 0.15, 0, bd * 0.3);
  ladder.rotation.y = -Math.PI / 2;
  g.add(ladder);

  return g;
}

/**
 * Builds an authentic multi-part distillation/process column with:
 * - Baked contact AO decal + concrete octagonal plinth + anchor bolt chairs
 * - Lathe-turned dished shell + skirt gussets + stiffening rings
 * - Bolted manways with davit hinges + exterior downcomer reflux pipe
 * - Annular open-grating maintenance platforms with kickplates & yellow handrails
 * - Helical wrap-around staircase with outer stringer + vertical caged safety ladder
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
    withLadder?: boolean;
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
    withLadder = true,
    shellMaterial = mats.cladMetal,
    plinthHeight = 0.55,
  } = opts;

  const group = new THREE.Group();

  // 0. Subtle baked radial contact AO shadow on pad
  group.add(createContactAoDecal(mats, baseRadius * 2.1, baseRadius * 2.1, 0.015));

  // 1. Concrete octagonal foundation plinth (grounded at local Y=0)
  const plinthGeo = new THREE.CylinderGeometry(
    baseRadius * 1.32,
    baseRadius * 1.44,
    plinthHeight,
    8
  );
  const plinth = new THREE.Mesh(plinthGeo, mats.concreteCurb);
  plinth.position.y = plinthHeight * 0.5;
  group.add(plinth);

  // Anchor bolt chairs around skirt base ring
  const chairCount = Math.max(8, Math.round(baseRadius * 5));
  const chairPos = computeBoltRingPositions(baseRadius * 1.12, chairCount);
  const chairGeo = new THREE.BoxGeometry(0.18, 0.42, 0.24);
  const chairInst = new THREE.InstancedMesh(chairGeo, mats.structuralDark, chairCount);
  chairPos.forEach((p, idx) => {
    _dummy.position.set(p.x, plinthHeight + 0.21, p.z);
    _dummy.rotation.set(0, -p.angle, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    chairInst.setMatrixAt(idx, _dummy.matrix);
  });
  chairInst.instanceMatrix.needsUpdate = true;
  chairInst.computeBoundingSphere();
  group.add(chairInst);

  // 2. Lathe-turned pressure vessel body
  const profile = buildPressureVesselProfile({
    baseRadius,
    topRadius,
    skirtHeight,
    totalHeight,
    transitionY,
  });
  const shellGeo = new THREE.LatheGeometry(profile, 36);
  const shell = new THREE.Mesh(shellGeo, shellMaterial);
  shell.position.y = plinthHeight;
  shell.userData.isShell = true;
  group.add(shell);

  // 3. Stiffening rings & bolted circular manways
  const ringCount = Math.max(2, Math.floor((totalHeight - skirtHeight) / 5.2));
  for (let i = 1; i <= ringCount; i++) {
    const ry = skirtHeight + (i / (ringCount + 1)) * (totalHeight - skirtHeight - 1.5);
    const localR =
      transitionY !== undefined && ry > transitionY ? topRadius : baseRadius;
    const ringGeo = new THREE.TorusGeometry(localR + 0.06, 0.065, 8, 36);
    ringGeo.rotateX(Math.PI / 2);
    const ring = new THREE.Mesh(ringGeo, mats.cladDark);
    ring.position.y = plinthHeight + ry;
    group.add(ring);
  }

  // Bolted inspection manways on column exterior
  const manwayYs = platformElevations.length > 0
    ? platformElevations.map((y) => y + 1.1)
    : [skirtHeight + 2.2];
  for (const [mIdx, my] of manwayYs.entries()) {
    if (my > totalHeight - 2.0) continue;
    const localR = transitionY !== undefined && my > transitionY ? topRadius : baseRadius;
    const ang = mIdx * 1.1 + 0.4;
    const mwGroup = new THREE.Group();
    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.42, 12),
      mats.cladDark
    );
    neck.rotateZ(Math.PI / 2);
    mwGroup.add(neck);
    const lid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.36, 0.09, 12),
      mats.structuralDark
    );
    lid.rotateZ(Math.PI / 2);
    lid.position.x = 0.22;
    mwGroup.add(lid);

    mwGroup.position.set(
      Math.cos(ang) * (localR + 0.14),
      plinthHeight + my,
      Math.sin(ang) * (localR + 0.14)
    );
    mwGroup.rotation.y = -ang;
    group.add(mwGroup);
  }

  // Exterior vertical reflux/downcomer pipe clipped to vessel side
  if (totalHeight > 14) {
    const downR = Math.max(0.11, topRadius * 0.085);
    const downPipe = new THREE.Mesh(
      new THREE.CylinderGeometry(downR, downR, totalHeight - 3.0, 10),
      mats.pipeGalvanized
    );
    downPipe.position.set(
      0,
      plinthHeight + (totalHeight - 3.0) * 0.5 + 1.2,
      Math.max(baseRadius, topRadius) + 0.34
    );
    group.add(downPipe);

    // Pipe clamp brackets
    for (let cy = 4.0; cy < totalHeight - 2.2; cy += 4.5) {
      const localR = transitionY !== undefined && cy > transitionY ? topRadius : baseRadius;
      const clamp = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.14, 0.46),
        mats.structuralDark
      );
      clamp.position.set(0, plinthHeight + cy, localR + 0.18);
      group.add(clamp);
    }
  }

  // 4. Overhead vapor nozzle + flange collar at crown
  const crownNozzleR = Math.max(0.22, topRadius * 0.24);
  const nozzleGeo = new THREE.CylinderGeometry(crownNozzleR, crownNozzleR, 1.45, 16);
  const nozzle = new THREE.Mesh(nozzleGeo, mats.pipeGalvanized);
  nozzle.position.y = plinthHeight + totalHeight + 0.45;
  group.add(nozzle);

  const flangeGeo = new THREE.CylinderGeometry(
    crownNozzleR * 1.48,
    crownNozzleR * 1.48,
    0.14,
    16
  );
  const flange = new THREE.Mesh(flangeGeo, mats.structuralDark);
  flange.position.y = plinthHeight + totalHeight + 1.12;
  group.add(flange);

  // 5. Annular Maintenance Platforms with open-grating & yellow handrails
  for (const py of platformElevations) {
    const localR =
      transitionY !== undefined && py > transitionY ? topRadius : baseRadius;
    const platform = createMaintenancePlatform(mats, localR + 0.1, localR + 1.28);
    platform.position.y = plinthHeight + py;
    group.add(platform);
  }

  // 6. Helical staircase wrapping column (with inner & outer safety yellow rails + stringer)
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
      const stringerPoints: THREE.Vector3[] = [];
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
        stringerPoints.push(new THREE.Vector3(ox, plinthHeight + s.y - 0.05, oz));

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
        const railGeo = new THREE.TubeGeometry(railCurve, steps.length, 0.036, 6, false);
        group.add(new THREE.Mesh(railGeo, mats.safetyYellow));

        const strCurve = new THREE.CatmullRomCurve3(stringerPoints);
        const strGeo = new THREE.TubeGeometry(strCurve, steps.length, 0.055, 6, false);
        group.add(new THREE.Mesh(strGeo, mats.structuralSteel));
      }
    }
  } else if (withLadder && totalHeight > 10) {
    const endY =
      platformElevations.length > 0
        ? platformElevations[platformElevations.length - 1]
        : totalHeight - 2.0;
    const ladder = createSafetyLadder(mats, endY + 0.4, true);
    ladder.position.set(0, plinthHeight, -(Math.max(baseRadius, topRadius) + 0.25));
    ladder.rotation.y = Math.PI;
    group.add(ladder);
  }

  return group;
}

/**
 * Builds an annular maintenance deck ring with see-through bar grating, yellow kickplate, and double guardrails.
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
    depth: 0.08,
    bevelEnabled: false,
    curveSegments: 24,
  });
  deckGeo.rotateX(Math.PI / 2);
  const deck = new THREE.Mesh(deckGeo, mats.gratingSteel);
  group.add(deck);

  // Yellow toe-board kickplate + mid & top guardrails
  const kickGeo = new THREE.CylinderGeometry(outerR, outerR, 0.14, 28, 1, true);
  const kick = new THREE.Mesh(kickGeo, mats.safetyYellow);
  kick.position.y = 0.06;
  group.add(kick);

  for (const h of [0.55, 1.05]) {
    const railGeo = new THREE.TorusGeometry(outerR - 0.05, 0.036, 6, 28);
    railGeo.rotateX(Math.PI / 2);
    const rail = new THREE.Mesh(railGeo, mats.safetyYellow);
    rail.position.y = h;
    group.add(rail);
  }

  // Vertical stanchion posts
  const postCount = Math.max(10, Math.round(outerR * 5));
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
 * Builds an authentic H/I-beam structural steel portal bent for refinery pipe racks,
 * complete with concrete piers, steel baseplates, diagonal knee braces, and multi-tier beams.
 */
export function createPipeRackBent(
  mats: RefineryMaterials,
  width: number,
  tiers: number[]
): THREE.Group {
  const group = new THREE.Group();
  const maxH = tiers[tiers.length - 1] + 0.65;
  const halfW = width * 0.5;

  const pierGeo = new THREE.BoxGeometry(0.82, 0.58, 0.82);
  const basePlateGeo = new THREE.BoxGeometry(0.56, 0.08, 0.56);
  const flangeGeo = new THREE.BoxGeometry(0.36, maxH, 0.07);
  const webGeo = new THREE.BoxGeometry(0.08, maxH, 0.3);
  const beamGeo = new THREE.BoxGeometry(width + 0.5, 0.3, 0.28);
  const braceGeo = new THREE.BoxGeometry(0.14, 1.25, 0.14);

  for (const sx of [-halfW, halfW]) {
    const pier = new THREE.Mesh(pierGeo, mats.concreteCurb);
    pier.position.set(sx, 0.29, 0);
    group.add(pier);

    const bp = new THREE.Mesh(basePlateGeo, mats.structuralDark);
    bp.position.set(sx, 0.62, 0);
    group.add(bp);

    // Authentic I-beam column (two flanges + central web)
    const web = new THREE.Mesh(webGeo, mats.structuralSteel);
    web.position.set(sx, 0.64 + maxH * 0.5, 0);
    group.add(web);
    for (const fz of [-0.15, 0.15]) {
      const fl = new THREE.Mesh(flangeGeo, mats.structuralSteel);
      fl.position.set(sx, 0.64 + maxH * 0.5, fz);
      group.add(fl);
    }

    // Diagonal knee brace into lower tier beam
    const knee = new THREE.Mesh(braceGeo, mats.structuralDark);
    knee.position.set(sx > 0 ? sx - 0.45 : sx + 0.45, tiers[0] - 0.45, 0);
    knee.rotation.z = sx > 0 ? -Math.PI / 4 : Math.PI / 4;
    group.add(knee);
  }

  for (const ty of tiers) {
    const beam = new THREE.Mesh(beamGeo, mats.structuralSteel);
    beam.position.set(0, ty, 0);
    group.add(beam);
  }

  return group;
}

/**
 * Builds a stacked bank of TEMA shell-and-tube heat exchangers on concrete saddles,
 * complete with instanced flange bolts, connecting elbows, and overhead maintenance monorail.
 */
export function createHeatExchangerBank(
  mats: RefineryMaterials,
  pairCount = 4
): THREE.Group {
  const group = new THREE.Group();
  const spacingX = 2.15;

  const saddleGeo = new THREE.BoxGeometry(1.0, 0.85, 0.48);
  const shellGeo = new THREE.CylinderGeometry(0.56, 0.56, 4.8, 20);
  shellGeo.rotateX(Math.PI / 2);
  const headGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.85, 20);
  headGeo.rotateX(Math.PI / 2);
  const flangeGeo = new THREE.CylinderGeometry(0.72, 0.72, 0.16, 20);
  flangeGeo.rotateX(Math.PI / 2);
  const capGeo = new THREE.SphereGeometry(0.58, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  capGeo.rotateX(Math.PI / 2);
  const boltGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.24, 6);
  boltGeo.rotateX(Math.PI / 2);

  const boltOffsets = computeBoltRingPositions(0.66, 10);
  const totalBolts = pairCount * 2 * boltOffsets.length;
  const boltInst = new THREE.InstancedMesh(boltGeo, mats.pipeGalvanized, totalBolts);
  let boltIdx = 0;

  // Ground contact shadow
  group.add(createContactAoDecal(mats, pairCount * spacingX * 0.6, 3.4, 0.015));

  for (let i = 0; i < pairCount; i++) {
    const x = (i - (pairCount - 1) / 2) * spacingX;

    for (const sz of [-1.45, 1.45]) {
      const saddle = new THREE.Mesh(saddleGeo, mats.concreteCurb);
      saddle.position.set(x, 0.425, sz);
      group.add(saddle);
    }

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

      for (const bo of boltOffsets) {
        _dummy.position.set(x + bo.x, ey + bo.z, 2.38);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        boltInst.setMatrixAt(boltIdx++, _dummy.matrix);
      }

      const rearCap = new THREE.Mesh(capGeo, mats.cladDark);
      rearCap.rotation.y = Math.PI;
      rearCap.position.set(x, ey, -2.4);
      group.add(rearCap);

      // Connecting spool nozzle at top/bottom
      if (ey > 2) {
        const spacer = new THREE.Mesh(
          new THREE.BoxGeometry(0.65, 0.45, 0.35),
          mats.structuralDark
        );
        spacer.position.set(x, 2.0, -1.45);
        group.add(spacer);
        const spacer2 = spacer.clone();
        spacer2.position.set(x, 2.0, 1.45);
        group.add(spacer2);

        // Inter-shell side pipe drop
        const spool = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.16, 1.5, 10),
          mats.pipeGalvanized
        );
        spool.position.set(x, 2.0, 0.0);
        group.add(spool);
      }
    }
  }
  boltInst.instanceMatrix.needsUpdate = true;
  boltInst.computeBoundingSphere();
  group.add(boltInst);

  // Overhead yellow monorail maintenance beam for tube bundle pulling
  const monoSpan = pairCount * spacingX + 1.2;
  const monoPostGeo = new THREE.BoxGeometry(0.22, 4.7, 0.22);
  for (const sx of [-monoSpan * 0.5, monoSpan * 0.5]) {
    const mp = new THREE.Mesh(monoPostGeo, mats.structuralSteel);
    mp.position.set(sx, 2.35, 3.6);
    group.add(mp);
  }
  const monoBeam = new THREE.Mesh(
    new THREE.BoxGeometry(monoSpan + 0.4, 0.3, 0.24),
    mats.safetyYellow
  );
  monoBeam.position.set(0, 4.65, 3.6);
  group.add(monoBeam);

  return group;
}

/**
 * Builds an industrial box-type fired process furnace with:
 * - Raised concrete footing & contact AO decal
 * - Radiant zone with vertical buckstays, access doors & inspection peepholes
 * - Fuel gas burner manifold with valve wheels
 * - Tapered convection hood + tube headers
 * - Flue stack with red/white aviation stripes, sampling platform, ladder & beacon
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
    stackHeight = 20.5,
    stackRadius = 1.15,
  } = opts;

  const group = new THREE.Group();
  group.add(createContactAoDecal(mats, width * 0.65, depth * 0.72, 0.015));

  // Low concrete curb foundation beneath furnace
  const curb = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.8, 0.28, depth + 0.8),
    mats.concreteCurb
  );
  curb.position.y = 0.14;
  group.add(curb);

  // Elevation legs / piers lifting radiant floor 1.8m off grade for burner access
  const legGeo = new THREE.BoxGeometry(0.45, 1.8, 0.45);
  for (const lx of [-width * 0.46, 0, width * 0.46]) {
    for (const lz of [-depth * 0.45, depth * 0.45]) {
      const leg = new THREE.Mesh(legGeo, mats.structuralDark);
      leg.position.set(lx, 0.9, lz);
      group.add(leg);
    }
  }

  // Radiant firebox with vertical structural buckstays
  const radiantGeo = new THREE.BoxGeometry(width, boxHeight, depth);
  const radiant = new THREE.Mesh(radiantGeo, mats.cladDark);
  radiant.position.y = 1.8 + boxHeight * 0.5;
  radiant.userData.isShell = true;
  group.add(radiant);

  // Buckstay structural ribs along front & back
  const ribGeo = new THREE.BoxGeometry(0.24, boxHeight + 0.35, depth + 0.38);
  for (let i = -2; i <= 2; i++) {
    const rib = new THREE.Mesh(ribGeo, mats.structuralSteel);
    rib.position.set((i / 2.2) * (width * 0.46), 1.8 + boxHeight * 0.5, 0);
    group.add(rib);
  }

  // Observation peephole doors + subtle warm glowing sight-glass slots on radiant box front
  for (let i = -2; i <= 2; i++) {
    const dx = (i / 2.6) * (width * 0.44);
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.42, 0.14),
      mats.structuralDark
    );
    door.position.set(dx, 3.2, depth * 0.5 + 0.08);
    group.add(door);

    const glow = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.1, 0.05),
      mats.windowWarm
    );
    glow.position.set(dx, 3.2, depth * 0.5 + 0.14);
    group.add(glow);
  }

  // Side service platform + handrail
  const plat = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.8, 0.1, 1.35),
    mats.gratingSteel
  );
  plat.position.set(0, 1.8 + boxHeight * 0.88, depth * 0.5 + 0.68);
  group.add(plat);
  const platRail = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.8, 0.07, 0.07),
    mats.safetyYellow
  );
  platRail.position.set(0, 1.8 + boxHeight * 0.88 + 1.02, depth * 0.5 + 1.32);
  group.add(platRail);

  // Fuel gas burner manifold header + valves along bottom front
  const burnerHeader = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.17, width * 0.92, 12),
    mats.pipeCrudeAmber
  );
  burnerHeader.rotation.z = Math.PI / 2;
  burnerHeader.position.set(0, 1.15, depth * 0.5 + 0.48);
  group.add(burnerHeader);

  const fValve = createValveAssembly(mats, 0.17, mats.safetyYellow);
  fValve.position.set(-width * 0.35, 1.15, depth * 0.5 + 0.48);
  group.add(fValve);

  // Tapered convection transition hood
  const hoodY = 1.8 + boxHeight;
  const hoodH = 2.7;
  const hoodGeo = new THREE.CylinderGeometry(
    stackRadius * 1.48,
    Math.min(width, depth) * 0.52,
    hoodH,
    4
  );
  hoodGeo.rotateY(Math.PI / 4);
  const hood = new THREE.Mesh(hoodGeo, mats.refractoryDark);
  hood.position.y = hoodY + hoodH * 0.5;
  group.add(hood);

  // Cylindrical flue stack with aviation stripes near top
  const stackBaseY = hoodY + hoodH;
  const cylLen = Math.max(4.5, stackHeight - stackBaseY);
  const lowerLen = cylLen * 0.62;
  const upperLen = cylLen - lowerLen;

  const stackLower = new THREE.Mesh(
    new THREE.CylinderGeometry(stackRadius * 0.95, stackRadius, lowerLen, 22),
    mats.refractoryDark
  );
  stackLower.position.y = stackBaseY + lowerLen * 0.5;
  group.add(stackLower);

  const stackUpper = new THREE.Mesh(
    new THREE.CylinderGeometry(stackRadius * 0.9, stackRadius * 0.95, upperLen, 22),
    mats.aviationStripes
  );
  stackUpper.position.y = stackBaseY + lowerLen + upperLen * 0.5;
  group.add(stackUpper);

  // Sampling platform near top of stack
  const sampPlat = createMaintenancePlatform(mats, stackRadius * 0.96, stackRadius * 1.55);
  sampPlat.position.y = stackBaseY + cylLen * 0.72;
  group.add(sampPlat);

  // Safety ladder climbing furnace front + stack
  const ladder = createSafetyLadder(mats, stackBaseY + cylLen * 0.74, true);
  ladder.position.set(width * 0.42, 0.28, depth * 0.5 + 0.35);
  group.add(ladder);

  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), mats.beaconRed);
  beacon.position.set(stackRadius + 0.14, stackBaseY + cylLen + 0.1, 0);
  group.add(beacon);

  return group;
}

/**
 * Builds an orthogonal-routed industrial process pipe using TubeGeometry + optional bolted flanges & valve wheel.
 */
export function createIndustrialPipe(
  waypoints: [number, number, number][],
  radius: number,
  material: THREE.Material,
  flangeMaterial?: THREE.Material,
  withMidFlanges = true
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
      0.11,
      12
    );
    const up = new THREE.Vector3(0, 1, 0);

    const addCollarAt = (t: number) => {
      const p = path.getPointAt(t);
      const tan = path.getTangentAt(t).normalize();
      const f = new THREE.Mesh(collarGeo, flangeMaterial);
      f.position.copy(p);
      f.quaternion.setFromUnitVectors(up, tan);
      group.add(f);
    };

    addCollarAt(0);
    addCollarAt(1);

    if (withMidFlanges && length > 16) {
      const count = Math.min(10, Math.floor(length / 14));
      for (let i = 1; i <= count; i++) {
        addCollarAt(i / (count + 1));
      }
    }
  }

  return group;
}

/**
 * Builds a realistic white industrial refinery safety pickup truck (for control room, gatehouse & site roads).
 */
export function createPickupTruckMesh(mats: RefineryMaterials, bodyColor: 'white' | 'yellow' = 'white'): THREE.Group {
  const truck = new THREE.Group();
  const bodyMat = bodyColor === 'yellow' ? mats.safetyYellow : mats.tankWhite;

  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 0.34, 1.9),
    mats.structuralDark
  );
  chassis.position.y = 0.56;
  truck.add(chassis);

  // Cab
  const cab = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 1.28, 1.85),
    bodyMat
  );
  cab.position.set(0.55, 1.32, 0);
  truck.add(cab);

  // Hood
  const hood = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.72, 1.82),
    bodyMat
  );
  hood.position.set(1.9, 1.04, 0);
  truck.add(hood);

  // Pickup bed side walls
  const bed = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 0.72, 1.86),
    bodyMat
  );
  bed.position.set(-1.35, 1.04, 0);
  truck.add(bed);

  // Windows
  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.58, 1.65),
    mats.controlGlass
  );
  windshield.position.set(1.58, 1.48, 0);
  windshield.rotation.z = -0.22;
  truck.add(windshield);

  // Safety amber beacon bar on roof
  const bar = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.14, 0.9),
    mats.safetyYellow
  );
  bar.position.set(0.55, 2.04, 0);
  truck.add(bar);

  // Headlights
  for (const lz of [-0.65, 0.65]) {
    const hl = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.16, 0.28),
      mats.floodLamp
    );
    hl.position.set(2.49, 0.98, lz);
    truck.add(hl);
  }

  // 4 wheels
  const wheelGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.28, 12);
  wheelGeo.rotateX(Math.PI / 2);
  for (const wx of [-1.45, 1.65]) {
    for (const wz of [-0.92, 0.92]) {
      const wheel = new THREE.Mesh(wheelGeo, mats.refractoryDark);
      wheel.position.set(wx, 0.4, wz);
      truck.add(wheel);
    }
  }

  return truck;
}
