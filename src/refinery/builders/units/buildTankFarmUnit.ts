import * as THREE from 'three';
import { computeHelicalStairTransforms } from '../../geometryMath';
import type { RefineryMaterials } from '../../materials';
import { createStencilTexture } from '../../textures';
import {
  createCentrifugalPumpSkid,
  createContactAoDecal,
  createIndustrialPipe,
  createSafetyLadder,
  createValveAssembly,
  enableShadows,
} from '../commonParts';

const _dummy = new THREE.Object3D();

/**
 * Adds a curved stencil decal hugging the outside of a cylindrical tank shell.
 */
function addTankStencilDecal(
  parent: THREE.Group,
  radius: number,
  height: number,
  label: string,
  sublabel: string,
  disposables: Array<THREE.Texture | THREE.Material>,
  angle = Math.PI * 0.42
): void {
  const tex = createStencilTexture(label, sublabel);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  disposables.push(tex, mat);

  const arcAngle = Math.min(0.95, 7.6 / radius);
  const decalGeo = new THREE.CylinderGeometry(
    radius + 0.045,
    radius + 0.045,
    Math.min(3.0, height * 0.28),
    16,
    1,
    true,
    angle - arcAngle * 0.5,
    arcAngle
  );
  const decal = new THREE.Mesh(decalGeo, mat);
  decal.position.y = 0.35 + height * 0.56;
  decal.userData.noShadow = true;
  parent.add(decal);
}

/**
 * Builds a sloped trapezoidal earthen/concrete containment bund wall segment.
 */
function createSlopedBundWall(
  mats: RefineryMaterials,
  length: number,
  height: number,
  baseWidth: number,
  topWidth: number
): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.moveTo(-baseWidth * 0.5, 0);
  shape.lineTo(baseWidth * 0.5, 0);
  shape.lineTo(topWidth * 0.5, height);
  shape.lineTo(-topWidth * 0.5, height);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: length,
    bevelEnabled: false,
  });
  geo.translate(0, 0, -length * 0.5);
  return new THREE.Mesh(geo, mats.bermEarth);
}

function createStorageTank(
  mats: RefineryMaterials,
  opts: {
    radius: number;
    height: number;
    floatingRoof: boolean;
    tag: string;
    service: string;
    disposables: Array<THREE.Texture | THREE.Material>;
  }
): THREE.Group {
  const { radius, height, floatingRoof, tag, service, disposables } = opts;
  const g = new THREE.Group();

  // Contact AO shadow ring grounding the tank
  g.add(createContactAoDecal(mats, radius * 1.32, radius * 1.32, 0.015));

  // Concrete ringwall foundation + crushed collar (48 segments per blender-hardsurface-modeling error formula)
  const ringWall = new THREE.Mesh(
    new THREE.CylinderGeometry(radius + 0.42, radius + 0.62, 0.38, 48),
    mats.concreteCurb
  );
  ringWall.position.y = 0.19;
  g.add(ringWall);

  // Welded cylindrical tank shell
  const shell = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, height, 48, 1, floatingRoof),
    mats.tankWhite
  );
  shell.position.y = 0.38 + height * 0.5;
  shell.userData.isShell = true;
  g.add(shell);

  // Painted industrial tank ID stencil
  addTankStencilDecal(g, radius, height, tag, service, disposables);

  // Top wind girder ring
  const girderGeo = new THREE.TorusGeometry(radius + 0.18, 0.12, 8, 48);
  girderGeo.rotateX(Math.PI / 2);
  const girder = new THREE.Mesh(girderGeo, mats.tankGrey);
  girder.position.y = 0.38 + height - 0.78;
  g.add(girder);

  // Rim safety yellow guardrails
  for (const ry of [0.55, 1.0]) {
    const rimRailGeo = new THREE.TorusGeometry(radius - 0.06, 0.036, 6, 48);
    rimRailGeo.rotateX(Math.PI / 2);
    const rimRail = new THREE.Mesh(rimRailGeo, mats.safetyYellow);
    rimRail.position.y = 0.38 + height + ry;
    g.add(rimRail);
  }

  if (floatingRoof) {
    // External floating roof pontoon deck + rim seal
    const pontoon = new THREE.Mesh(
      new THREE.CylinderGeometry(radius - 0.35, radius - 0.35, 0.55, 36),
      mats.tankGrey
    );
    pontoon.position.y = 0.38 + height - 1.5;
    g.add(pontoon);

    const pontoonRing = new THREE.Mesh(
      new THREE.TorusGeometry(radius - 0.85, 0.36, 8, 40),
      mats.tankGrey
    );
    pontoonRing.rotateX(Math.PI / 2);
    pontoonRing.position.y = 0.38 + height - 1.25;
    g.add(pontoonRing);

    // Rolling articulated gauge ladder descending onto floating roof
    const ladder = new THREE.Mesh(
      new THREE.BoxGeometry(radius * 0.72, 0.18, 0.72),
      mats.safetyYellow
    );
    ladder.rotation.z = -0.3;
    ladder.position.set(radius * 0.52, 0.38 + height - 0.42, 0);
    g.add(ladder);

    // Rim foam dam & 4 foam pourer chambers around rim
    for (let f = 0; f < 4; f++) {
      const a = (f / 4) * Math.PI * 2 + 0.4;
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 0.9, 0.55),
        mats.pipeFireRed
      );
      box.position.set(
        Math.cos(a) * (radius + 0.2),
        0.38 + height - 0.35,
        Math.sin(a) * (radius + 0.2)
      );
      box.rotation.y = -a;
      g.add(box);
    }

    // Shell-side motorized mixer unit near base
    const mixer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.95, 10),
      mats.pipeGasBlue
    );
    mixer.rotateZ(Math.PI / 2);
    mixer.position.set(radius + 0.55, 1.4, 0.8);
    g.add(mixer);
  } else {
    // Fixed cone roof with structural rafter ribs & central breather vent
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(radius + 0.2, 1.65, 40),
      mats.tankGrey
    );
    cone.position.y = 0.38 + height + 0.82;
    g.add(cone);

    const vent = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.36, 0.75, 12),
      mats.cladDark
    );
    vent.position.y = 0.38 + height + 1.72;
    g.add(vent);

    const hatch = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.35, 0.85),
      mats.safetyYellow
    );
    hatch.position.set(radius * 0.45, 0.38 + height + 1.0, 0.2);
    g.add(hatch);
  }

  // Red fire-suppression foam risers + nozzle stub + isolation valve
  for (const angle of [0.35, Math.PI + 0.35]) {
    const fx = Math.cos(angle) * (radius + 0.24);
    const fz = Math.sin(angle) * (radius + 0.24);
    const riser = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.095, height, 8),
      mats.pipeFireRed
    );
    riser.position.set(fx, 0.38 + height * 0.5, fz);
    g.add(riser);
  }
  const outletPipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 2.2, 12),
    mats.pipeCrudeAmber
  );
  outletPipe.rotateX(Math.PI / 2);
  outletPipe.position.set(0, 1.15, radius + 1.0);
  g.add(outletPipe);
  const outValve = createValveAssembly(mats, 0.24, mats.pipeFireRed);
  outValve.position.set(0, 1.15, radius + 1.85);
  g.add(outValve);

  // External spiral staircase WITH stringer beam + yellow outer handrail + stanchions
  const steps = computeHelicalStairTransforms({
    columnRadius: radius,
    startY: 0.3,
    endY: height,
    stepHeight: 0.38,
    radialOffset: 0.44,
    startAngle: -0.6,
    turnsPer10m: 0.24,
  });
  if (steps.length > 0) {
    const treadGeo = new THREE.BoxGeometry(0.84, 0.06, 0.32);
    const inst = new THREE.InstancedMesh(treadGeo, mats.gratingSteel, steps.length);
    const railPts: THREE.Vector3[] = [];
    const strPts: THREE.Vector3[] = [];

    steps.forEach((s, i) => {
      _dummy.position.set(s.x, 0.38 + s.y, s.z);
      _dummy.rotation.set(0, -s.angle, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      inst.setMatrixAt(i, _dummy.matrix);

      const or = radius + 0.86;
      const ox = Math.cos(s.angle) * or;
      const oz = Math.sin(s.angle) * or;
      railPts.push(new THREE.Vector3(ox, 0.38 + s.y + 1.02, oz));
      strPts.push(new THREE.Vector3(ox, 0.38 + s.y - 0.04, oz));
    });
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    g.add(inst);

    if (railPts.length >= 4) {
      g.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), steps.length, 0.036, 6, false),
          mats.safetyYellow
        )
      );
      g.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(strPts), steps.length, 0.055, 6, false),
          mats.structuralSteel
        )
      );
    }
  }

  return g;
}

function createHortonSphere(mats: RefineryMaterials, radius = 5.0): THREE.Group {
  const g = new THREE.Group();
  const centerY = radius + 3.6;

  g.add(createContactAoDecal(mats, radius * 1.38, radius * 1.38, 0.015));

  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 40, 26),
    mats.tankWhite
  );
  sphere.position.y = centerY;
  sphere.userData.isShell = true;
  g.add(sphere);

  // Welded equatorial band + red water-deluge cooling ring
  const eqBand = new THREE.Mesh(
    new THREE.TorusGeometry(radius + 0.05, 0.075, 8, 40),
    mats.tankGrey
  );
  eqBand.rotateX(Math.PI / 2);
  eqBand.position.y = centerY;
  g.add(eqBand);

  const delugeRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.72, 0.075, 8, 28),
    mats.pipeFireRed
  );
  delugeRing.rotateX(Math.PI / 2);
  delugeRing.position.y = centerY + radius * 0.72;
  g.add(delugeRing);

  // 8 Tubular support legs + diagonal X-bracing tie rods between adjacent legs
  const legCount = 8;
  const legHeight = centerY + 0.4;
  const legGeo = new THREE.CylinderGeometry(0.21, 0.25, legHeight, 10);
  const pierGeo = new THREE.CylinderGeometry(0.5, 0.62, 0.52, 10);
  const legBases: THREE.Vector3[] = [];
  const legTops: THREE.Vector3[] = [];

  for (let i = 0; i < legCount; i++) {
    const a = (i / legCount) * Math.PI * 2;
    const lx = Math.cos(a) * (radius * 0.94);
    const lz = Math.sin(a) * (radius * 0.94);

    const pier = new THREE.Mesh(pierGeo, mats.concreteCurb);
    pier.position.set(lx * 1.05, 0.26, lz * 1.05);
    g.add(pier);

    const leg = new THREE.Mesh(legGeo, mats.structuralSteel);
    leg.position.set(lx * 1.02, legHeight * 0.5, lz * 1.02);
    g.add(leg);

    legBases.push(new THREE.Vector3(lx * 1.02, 0.6, lz * 1.02));
    legTops.push(new THREE.Vector3(lx * 1.02, centerY - 0.6, lz * 1.02));
  }

  const addBrace = (p0: THREE.Vector3, p1: THREE.Vector3) => {
    const dir = new THREE.Vector3().subVectors(p1, p0);
    const len = dir.length();
    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, len, 6),
      mats.structuralDark
    );
    rod.position.copy(p0).addScaledVector(dir, 0.5);
    rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    g.add(rod);
  };
  for (let i = 0; i < legCount; i++) {
    const next = (i + 1) % legCount;
    addBrace(legBases[i], legTops[next]);
    addBrace(legBases[next], legTops[i]);
  }

  // Bottom tie ring + valve manifold drop pipe
  const tieRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.95, 0.09, 6, 28),
    mats.structuralDark
  );
  tieRing.rotateX(Math.PI / 2);
  tieRing.position.y = 2.6;
  g.add(tieRing);

  const dropPipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, centerY - radius + 0.6, 12),
    mats.pipeGasBlue
  );
  dropPipe.position.set(0, (centerY - radius + 0.6) * 0.5, 0);
  g.add(dropPipe);

  // Top crow's nest platform with safety yellow railing & access ladder
  const topPlatform = new THREE.Mesh(
    new THREE.CylinderGeometry(1.55, 1.55, 0.14, 18),
    mats.gratingSteel
  );
  topPlatform.position.y = centerY + radius + 0.28;
  g.add(topPlatform);

  const topRail = new THREE.Mesh(
    new THREE.TorusGeometry(1.5, 0.04, 6, 20),
    mats.safetyYellow
  );
  topRail.rotateX(Math.PI / 2);
  topRail.position.y = centerY + radius + 1.25;
  g.add(topRail);

  const reliefPipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.15, 1.9, 10),
    mats.pipeFireRed
  );
  reliefPipe.position.set(0.4, centerY + radius + 1.15, 0);
  g.add(reliefPipe);

  const ladder = createSafetyLadder(mats, centerY + radius + 0.35, true);
  ladder.position.set(0, 0, radius + 0.45);
  g.add(ladder);

  return g;
}

/**
 * Builds UNIT-400: Expanded Crude & Product Storage Tank Farm.
 * Grounded on gravel pad Y = 0.14 inside X: [-172, -32], Z: [+18, +112].
 */
export function buildTankFarmUnit(mats: RefineryMaterials): THREE.Group {
  const unit = new THREE.Group();
  unit.name = 'tank-farm';
  unit.userData.unitId = 'tank-farm';
  const floorY = 0.14;
  const disposables: Array<THREE.Texture | THREE.Material> = [];

  // 1. Sloped trapezoidal earthen/concrete secondary containment dike (NFPA 30 >= 110%)
  const northBund = createSlopedBundWall(mats, 93.5, 1.65, 3.0, 1.2);
  northBund.rotation.y = Math.PI / 2;
  northBund.position.set(-122, floorY, 21);
  unit.add(northBund);

  const southBund = createSlopedBundWall(mats, 93.5, 1.65, 3.0, 1.2);
  southBund.rotation.y = Math.PI / 2;
  southBund.position.set(-122, floorY, 109);
  unit.add(southBund);

  const westBund = createSlopedBundWall(mats, 89.5, 1.65, 3.0, 1.2);
  westBund.position.set(-168, floorY, 65);
  unit.add(westBund);

  const eastBund = createSlopedBundWall(mats, 89.5, 1.65, 3.0, 1.2);
  eastBund.position.set(-76, floorY, 65);
  unit.add(eastBund);

  // Fire divider dikes between tank rows
  for (const dz of [48, 72]) {
    const mid = createSlopedBundWall(mats, 90.0, 1.15, 2.2, 0.9);
    mid.rotation.y = Math.PI / 2;
    mid.position.set(-122, floorY, dz);
    unit.add(mid);
  }

  // Concrete crossover stairways over north & east bund walls
  for (const [cx, cz, ry] of [
    [-124, 21, 0],
    [-76, 54, Math.PI / 2],
    [-76, 86, Math.PI / 2],
  ] as [number, number, number][]) {
    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.16, 4.2),
      mats.gratingSteel
    );
    bridge.position.set(cx, floorY + 1.8, cz);
    bridge.rotation.y = ry;
    unit.add(bridge);
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.08, 4.2),
      mats.safetyYellow
    );
    rail.position.set(cx, floorY + 2.8, cz);
    rail.rotation.y = ry;
    unit.add(rail);
  }

  // 2. Six External Floating-Roof Crude Storage Tanks (TK-401..406)
  let tankNum = 401;
  for (const tz of [35, 60]) {
    for (const tx of [-152, -124, -96]) {
      const tank = createStorageTank(mats, {
        radius: 10.0,
        height: 12.0,
        floatingRoof: true,
        tag: `TK-${tankNum}`,
        service: 'CRUDE OIL',
        disposables,
      });
      tankNum += 1;
      tank.position.set(tx, floorY, tz);
      unit.add(tank);
    }
  }

  // 3. Six Cone-Roof Refined Product Tanks (TK-407..412)
  const productServices = ['NAPHTHA', 'GASOLINE', 'DIESEL', 'KEROSENE', 'GASOIL', 'FUEL OIL'];
  let prodIdx = 0;
  for (const tz of [82.5, 99.5]) {
    for (const tx of [-152, -124, -96]) {
      const tank = createStorageTank(mats, {
        radius: 6.5,
        height: 10.6,
        floatingRoof: false,
        tag: `TK-${tankNum}`,
        service: productServices[prodIdx % productServices.length],
        disposables,
      });
      tankNum += 1;
      prodIdx += 1;
      tank.position.set(tx, floorY, tz);
      unit.add(tank);
    }
  }

  // 4. Four Pressurized LPG Hortonspheres (SP-401..404) in East pressurized bay
  for (const sz of [31, 51]) {
    for (const sx of [-62, -44]) {
      const sphere = createHortonSphere(mats, 5.0);
      sphere.position.set(sx, floorY, sz);
      unit.add(sphere);
    }
  }

  // 5. Four Horizontal LPG Bullet Vessels (V-401..404)
  for (const bz of [72, 81, 90, 99]) {
    const bulletGroup = new THREE.Group();
    bulletGroup.add(createContactAoDecal(mats, 8.2, 2.9, 0.015));

    const cylGeo = new THREE.CylinderGeometry(1.6, 1.6, 13.5, 22);
    cylGeo.rotateZ(Math.PI / 2);
    const cyl = new THREE.Mesh(cylGeo, mats.tankWhite);
    cyl.position.y = 2.45;
    cyl.userData.isShell = true;
    bulletGroup.add(cyl);

    for (const cx of [-6.75, 6.75]) {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 12), mats.tankGrey);
      cap.position.set(cx, 2.45, 0);
      bulletGroup.add(cap);
    }
    for (const sx of [-4.4, 4.4]) {
      const saddle = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 1.65, 2.6),
        mats.concreteCurb
      );
      saddle.position.set(sx, 0.825, 0);
      bulletGroup.add(saddle);
    }
    bulletGroup.position.set(-53, floorY, bz);
    unit.add(bulletGroup);
  }

  // 6. Booster Transfer Pump Station Manifold (4 centrifugal pump skids)
  for (const pz of [28, 32, 36, 40]) {
    const pump = createCentrifugalPumpSkid(mats);
    pump.position.set(-70, floorY, pz);
    unit.add(pump);
  }

  // Fire water monitors flanking tank basin corners
  for (const [mx, mz] of [
    [-73, 24],
    [-73, 72],
    [-73, 106],
    [-170, 65],
  ] as [number, number][]) {
    const monPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.14, 1.9, 8),
      mats.pipeFireRed
    );
    monPost.position.set(mx, floorY + 0.95, mz);
    unit.add(monPost);
    const monNoz = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.12, 0.85, 8),
      mats.safetyYellow
    );
    monNoz.rotation.z = Math.PI / 3;
    monNoz.position.set(mx - 0.3, floorY + 2.0, mz);
    unit.add(monNoz);
  }

  // 7. Main Transfer Pump Manifold & Pipe Headers
  unit.add(
    createIndustrialPipe(
      [
        [-152, floorY + 1.0, 24],
        [-84, floorY + 1.0, 24],
        [-84, floorY + 2.2, 18.5],
      ],
      0.28,
      mats.pipeCrudeAmber,
      mats.structuralDark
    )
  );
  unit.add(
    createIndustrialPipe(
      [
        [-152, floorY + 1.0, 74.5],
        [-72, floorY + 1.0, 74.5],
        [-72, floorY + 2.4, 68],
        [-34, floorY + 2.4, 68],
      ],
      0.26,
      mats.pipeGreenProduct,
      mats.structuralDark
    )
  );

  // Track custom stencil textures for disposal on engine teardown
  unit.userData.disposables = disposables;

  enableShadows(unit, true, true);
  return unit;
}
