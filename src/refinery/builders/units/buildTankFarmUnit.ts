import * as THREE from 'three';
import { computeHelicalStairTransforms } from '../../geometryMath';
import type { RefineryMaterials } from '../../materials';
import { createIndustrialPipe, enableShadows } from '../commonParts';

const _dummy = new THREE.Object3D();

function createStorageTank(
  mats: RefineryMaterials,
  opts: {
    radius: number;
    height: number;
    floatingRoof: boolean;
  }
): THREE.Group {
  const { radius, height, floatingRoof } = opts;
  const g = new THREE.Group();

  const ringWall = new THREE.Mesh(
    new THREE.CylinderGeometry(radius + 0.35, radius + 0.5, 0.35, 36),
    mats.concreteCurb
  );
  ringWall.position.y = 0.175;
  g.add(ringWall);

  const shell = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, height, 36, 1, floatingRoof),
    mats.tankWhite
  );
  shell.position.y = 0.35 + height * 0.5;
  shell.userData.isShell = true;
  g.add(shell);

  const girderGeo = new THREE.TorusGeometry(radius + 0.16, 0.11, 8, 36);
  girderGeo.rotateX(Math.PI / 2);
  const girder = new THREE.Mesh(girderGeo, mats.tankGrey);
  girder.position.y = 0.35 + height - 0.75;
  g.add(girder);

  const rimRailGeo = new THREE.TorusGeometry(radius - 0.06, 0.04, 6, 36);
  rimRailGeo.rotateX(Math.PI / 2);
  const rimRail = new THREE.Mesh(rimRailGeo, mats.safetyYellow);
  rimRail.position.y = 0.35 + height + 0.95;
  g.add(rimRail);

  if (floatingRoof) {
    const pontoon = new THREE.Mesh(
      new THREE.CylinderGeometry(radius - 0.35, radius - 0.35, 0.55, 32),
      mats.tankGrey
    );
    pontoon.position.y = 0.35 + height - 1.5;
    g.add(pontoon);

    const pontoonRing = new THREE.Mesh(
      new THREE.TorusGeometry(radius - 0.85, 0.35, 8, 32),
      mats.cladMetal
    );
    pontoonRing.rotateX(Math.PI / 2);
    pontoonRing.position.y = 0.35 + height - 1.25;
    g.add(pontoonRing);

    const ladder = new THREE.Mesh(
      new THREE.BoxGeometry(radius * 0.72, 0.18, 0.65),
      mats.safetyYellow
    );
    ladder.rotation.z = -0.32;
    ladder.position.set(radius * 0.52, 0.35 + height - 0.45, 0);
    g.add(ladder);
  } else {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(radius + 0.18, 1.55, 36),
      mats.tankGrey
    );
    cone.position.y = 0.35 + height + 0.77;
    g.add(cone);

    const vent = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.34, 0.7, 12),
      mats.cladDark
    );
    vent.position.y = 0.35 + height + 1.65;
    g.add(vent);
  }

  for (const angle of [0.35, Math.PI + 0.35]) {
    const fx = Math.cos(angle) * (radius + 0.22);
    const fz = Math.sin(angle) * (radius + 0.22);
    const riser = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, height, 8),
      mats.pipeFireRed
    );
    riser.position.set(fx, 0.35 + height * 0.5, fz);
    g.add(riser);
  }

  const steps = computeHelicalStairTransforms({
    columnRadius: radius,
    startY: 0.3,
    endY: height,
    stepHeight: 0.38,
    radialOffset: 0.42,
    startAngle: -0.6,
    turnsPer10m: 0.25,
  });
  if (steps.length > 0) {
    const treadGeo = new THREE.BoxGeometry(0.82, 0.06, 0.32);
    const inst = new THREE.InstancedMesh(treadGeo, mats.gratingSteel, steps.length);
    steps.forEach((s, i) => {
      _dummy.position.set(s.x, 0.35 + s.y, s.z);
      _dummy.rotation.set(0, -s.angle, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      inst.setMatrixAt(i, _dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    g.add(inst);
  }

  return g;
}

function createHortonSphere(mats: RefineryMaterials, radius = 5.0): THREE.Group {
  const g = new THREE.Group();
  const centerY = radius + 3.6;

  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 28, 20),
    mats.tankWhite
  );
  sphere.position.y = centerY;
  sphere.userData.isShell = true;
  g.add(sphere);

  const eqBand = new THREE.Mesh(
    new THREE.TorusGeometry(radius + 0.04, 0.07, 8, 28),
    mats.tankGrey
  );
  eqBand.rotateX(Math.PI / 2);
  eqBand.position.y = centerY;
  g.add(eqBand);

  const legCount = 8;
  const legHeight = centerY + 0.5;
  const legGeo = new THREE.CylinderGeometry(0.2, 0.24, legHeight, 10);
  const pierGeo = new THREE.CylinderGeometry(0.48, 0.58, 0.48, 10);

  for (let i = 0; i < legCount; i++) {
    const a = (i / legCount) * Math.PI * 2;
    const lx = Math.cos(a) * (radius * 0.92);
    const lz = Math.sin(a) * (radius * 0.92);

    const pier = new THREE.Mesh(pierGeo, mats.concreteCurb);
    pier.position.set(lx * 1.06, 0.24, lz * 1.06);
    g.add(pier);

    const leg = new THREE.Mesh(legGeo, mats.structuralSteel);
    leg.position.set(lx * 1.02, legHeight * 0.5, lz * 1.02);
    g.add(leg);
  }

  const tieRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.94, 0.1, 6, 24),
    mats.structuralDark
  );
  tieRing.rotateX(Math.PI / 2);
  tieRing.position.y = 2.8;
  g.add(tieRing);

  const topPlatform = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 1.4, 0.16, 16),
    mats.gratingSteel
  );
  topPlatform.position.y = centerY + radius + 0.28;
  g.add(topPlatform);

  const reliefPipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.15, 1.8, 10),
    mats.pipeFireRed
  );
  reliefPipe.position.set(0.35, centerY + radius + 1.1, 0);
  g.add(reliefPipe);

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

  // 1. Secondary Containment Dike / Bund Walls around atmospheric tank basin
  // Basin bounds: X [-168, -76], Z [21, 109]
  const bundHeight = 1.55;
  const bundWallSegments: Array<{ pos: [number, number, number]; size: [number, number, number] }> = [
    { pos: [-122, floorY + bundHeight * 0.5, 21], size: [93.5, bundHeight, 1.8] },
    { pos: [-122, floorY + bundHeight * 0.5, 109], size: [93.5, bundHeight, 1.8] },
    { pos: [-168, floorY + bundHeight * 0.5, 65], size: [1.8, bundHeight, 89.5] },
    { pos: [-76, floorY + bundHeight * 0.5, 65], size: [1.8, bundHeight, 89.5] },
    // Fire divider dikes between Crude rows & Product basins
    { pos: [-122, floorY + 0.6, 72], size: [90.5, 1.2, 1.1] },
    { pos: [-122, floorY + 0.55, 48], size: [90.5, 1.1, 0.9] },
  ];
  for (const seg of bundWallSegments) {
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(...seg.size),
      mats.bermEarth
    );
    wall.position.set(...seg.pos);
    unit.add(wall);
  }

  // 2. Six External Floating-Roof Crude Storage Tanks (TK-401..406)
  for (const tz of [35, 60]) {
    for (const tx of [-152, -124, -96]) {
      const tank = createStorageTank(mats, {
        radius: 10.0,
        height: 12.0,
        floatingRoof: true,
      });
      tank.position.set(tx, floorY, tz);
      unit.add(tank);
    }
  }

  // 3. Six Cone-Roof Refined Product Tanks (TK-407..412)
  for (const tz of [82.5, 99.5]) {
    for (const tx of [-152, -124, -96]) {
      const tank = createStorageTank(mats, {
        radius: 6.5,
        height: 10.6,
        floatingRoof: false,
      });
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
    const cylGeo = new THREE.CylinderGeometry(1.6, 1.6, 13.5, 20);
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
        new THREE.BoxGeometry(0.65, 1.65, 2.6),
        mats.concreteCurb
      );
      saddle.position.set(sx, 0.825, 0);
      bulletGroup.add(saddle);
    }
    bulletGroup.position.set(-53, floorY, bz);
    unit.add(bulletGroup);
  }

  // 6. Main Transfer Pump Manifold & Pipe Headers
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

  enableShadows(unit, true, true);
  return unit;
}
