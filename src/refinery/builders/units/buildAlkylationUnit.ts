import * as THREE from 'three';
import type { RefineryMaterials } from '../../materials';
import {
  createFlangedColumn,
  createIndustrialPipe,
  enableShadows,
} from '../commonParts';

/**
 * Builds UNIT-700: Alkylation & Isomerization Complex.
 * Grounded at pad elevation Y = 0.28 inside X: [+58, +112], Z: [-98, -16].
 */
export function buildAlkylationUnit(mats: RefineryMaterials): {
  group: THREE.Group;
  airCoolerFans: THREE.Object3D[];
} {
  const unit = new THREE.Group();
  unit.name = 'alkylation';
  unit.userData.unitId = 'alkylation';
  const padY = 0.28;
  const airCoolerFans: THREE.Object3D[] = [];

  // 1. Tall Isostripper Fractionator (T-701) — 36m tall at (74, padY, -54)
  const isostripper = createFlangedColumn(mats, {
    baseRadius: 1.5,
    skirtHeight: 3.4,
    totalHeight: 36.0,
    platformElevations: [8.5, 16.0, 23.5, 31.0, 35.0],
    withHelicalStairs: true,
    shellMaterial: mats.cladMetal,
  });
  isostripper.position.set(74, padY, -54);
  unit.add(isostripper);

  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), mats.beaconRed);
  beacon.position.set(74, padY + 37.6, -54);
  unit.add(beacon);

  // 2. Deisobutanizer Column (T-702) — 26m tall at (88, padY, -54)
  const dibCol = createFlangedColumn(mats, {
    baseRadius: 1.15,
    skirtHeight: 2.8,
    totalHeight: 26.0,
    platformElevations: [8.0, 16.0, 24.0],
    withHelicalStairs: true,
    shellMaterial: mats.cladMetal,
  });
  dibCol.position.set(88, padY, -54);
  unit.add(dibCol);

  // 3. Depropanizer Tower (T-703) — 20m tall at (100, padY, -54)
  const depropCol = createFlangedColumn(mats, {
    baseRadius: 0.95,
    skirtHeight: 2.4,
    totalHeight: 20.0,
    platformElevations: [9.0, 18.0],
    withHelicalStairs: false,
    shellMaterial: mats.cladDark,
  });
  depropCol.position.set(100, padY, -54);
  unit.add(depropCol);

  // 4. Three Horizontal Acid Settler & Contactor Vessels (V-701..703) along North bay (Z = -78)
  for (const vx of [72, 86, 100]) {
    const vesselGroup = new THREE.Group();
    const cylGeo = new THREE.CylinderGeometry(1.2, 1.2, 11.0, 20);
    cylGeo.rotateZ(Math.PI / 2);
    const body = new THREE.Mesh(cylGeo, mats.tankWhite);
    body.position.y = 2.6;
    body.userData.isShell = true;
    vesselGroup.add(body);

    for (const sx of [-5.5, 5.5]) {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(1.2, 14, 10), mats.tankGrey);
      cap.scale.set(0.55, 1, 1);
      cap.position.set(sx, 2.6, 0);
      vesselGroup.add(cap);
    }
    for (const sx of [-3.6, 3.6]) {
      const saddle = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 1.6, 2.0),
        mats.concreteCurb
      );
      saddle.position.set(sx, 0.8, 0);
      vesselGroup.add(saddle);
    }
    vesselGroup.position.set(vx, padY, -78);
    unit.add(vesselGroup);
  }

  // 5. Elevated Fin-Fan Air-Cooled Condenser Bank (AC-701) with 6 active propeller fans
  const bankGroup = new THREE.Group();
  const bw = 20.0;
  const bd = 8.4;
  const deckY = 5.4;

  const legGeo = new THREE.BoxGeometry(0.32, deckY, 0.32);
  for (const lx of [-bw * 0.46, 0, bw * 0.46]) {
    for (const lz of [-bd * 0.45, bd * 0.45]) {
      const leg = new THREE.Mesh(legGeo, mats.structuralSteel);
      leg.position.set(lx, deckY * 0.5, lz);
      bankGroup.add(leg);
    }
  }

  const finPlenum = new THREE.Mesh(
    new THREE.BoxGeometry(bw, 1.0, bd),
    mats.cladDark
  );
  finPlenum.position.y = deckY + 0.5;
  bankGroup.add(finPlenum);

  const ringGeo = new THREE.CylinderGeometry(1.35, 1.35, 0.55, 16, 1, true);
  const ringMat = mats.structuralDark.clone();
  ringMat.side = THREE.DoubleSide;
  const bladeGeo = new THREE.BoxGeometry(2.3, 0.06, 0.24);

  for (let i = 0; i < 6; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const fx = -6.2 + col * 6.2;
    const fz = row === 0 ? -2.1 : 2.1;

    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(fx, deckY + 1.25, fz);
    bankGroup.add(ring);

    const rotor = new THREE.Group();
    rotor.position.set(fx, deckY + 1.2, fz);
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.28, 10),
      mats.structuralDark
    );
    rotor.add(hub);
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(bladeGeo, mats.safetyYellow);
      blade.rotation.y = (b / 3) * Math.PI;
      blade.rotation.x = 0.2;
      rotor.add(blade);
    }
    rotor.rotation.y = i * 0.8;
    airCoolerFans.push(rotor);
    bankGroup.add(rotor);
  }

  bankGroup.position.set(85, padY, -28);
  unit.add(bankGroup);

  // Overhead process lines connecting towers & air-cooler bank
  unit.add(
    createIndustrialPipe(
      [
        [74, padY + 37.2, -54],
        [74, padY + 38.0, -45],
        [85, padY + 38.0, -45],
        [85, padY + 6.5, -28],
      ],
      0.30,
      mats.pipeGalvanized,
      mats.structuralDark
    )
  );
  unit.add(
    createIndustrialPipe(
      [
        [88, padY + 27.2, -54],
        [94, padY + 27.2, -54],
        [94, padY + 8.0, -54],
        [100, padY + 8.0, -54],
      ],
      0.24,
      mats.pipeGasBlue,
      mats.structuralDark
    )
  );

  enableShadows(unit, true, true);
  return { group: unit, airCoolerFans };
}
