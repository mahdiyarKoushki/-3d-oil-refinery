import * as THREE from 'three';
import type { RefineryMaterials } from '../../materials';
import {
  createCentrifugalPumpSkid,
  createContactAoDecal,
  createFinFanBank,
  createFlangedColumn,
  createIndustrialPipe,
  createValveAssembly,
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

  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), mats.beaconRed);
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
    withLadder: true,
    shellMaterial: mats.cladDark,
  });
  depropCol.position.set(100, padY, -54);
  unit.add(depropCol);

  // 4. Three Horizontal Acid Settler & Contactor Vessels (V-701..703) along North bay (Z = -78)
  for (const vx of [72, 86, 100]) {
    const vesselGroup = new THREE.Group();
    vesselGroup.add(createContactAoDecal(mats, 6.8, 2.8, 0.015));

    const cylGeo = new THREE.CylinderGeometry(1.2, 1.2, 11.0, 22);
    cylGeo.rotateZ(Math.PI / 2);
    const body = new THREE.Mesh(cylGeo, mats.tankWhite);
    body.position.y = 2.6;
    body.userData.isShell = true;
    vesselGroup.add(body);

    // Circumferential weld/stiffening bands
    for (const bx of [-3.2, 0, 3.2]) {
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(1.23, 0.045, 6, 22),
        mats.tankGrey
      );
      band.rotateY(Math.PI / 2);
      band.position.set(bx, 2.6, 0);
      vesselGroup.add(band);
    }

    for (const sx of [-5.5, 5.5]) {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(1.2, 16, 10), mats.tankGrey);
      cap.scale.set(0.55, 1, 1);
      cap.position.set(sx, 2.6, 0);
      vesselGroup.add(cap);
    }
    for (const sx of [-3.6, 3.6]) {
      const saddle = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 1.6, 2.1),
        mats.concreteCurb
      );
      saddle.position.set(sx, 0.8, 0);
      vesselGroup.add(saddle);
    }
    vesselGroup.position.set(vx, padY, -78);
    unit.add(vesselGroup);

    // Acid feed manifold drop with valve
    unit.add(
      createIndustrialPipe(
        [
          [vx, padY + 3.8, -78],
          [vx, padY + 5.1, -78],
          [vx, padY + 5.1, -68],
          [vx, padY + 2.5, -68],
        ],
        0.18,
        mats.safetyYellow,
        mats.structuralDark
      )
    );
  }

  // 5. Elevated Fin-Fan Air-Cooled Condenser Bank (AC-701) with 6 active propeller fans
  const bankGroup = createFinFanBank(mats, {
    cols: 3,
    rows: 2,
    deckY: 5.4,
    fanRotors: airCoolerFans,
  });
  bankGroup.position.set(85, padY, -28);
  unit.add(bankGroup);

  // 6. Centrifugal pump row beneath air-cooler deck
  for (const px of [75, 81, 87, 93]) {
    const pump = createCentrifugalPumpSkid(mats);
    pump.position.set(px, padY, -28);
    pump.rotation.y = Math.PI / 2;
    unit.add(pump);
  }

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

  // Safety isolation valves on feed headers
  for (const vx of [74, 88, 100]) {
    const v = createValveAssembly(mats, 0.24, mats.pipeFireRed);
    v.position.set(vx, padY + 2.2, -46);
    unit.add(v);
  }

  enableShadows(unit, true, true);
  return { group: unit, airCoolerFans };
}
