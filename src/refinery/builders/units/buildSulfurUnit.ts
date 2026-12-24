import * as THREE from 'three';
import type { RefineryMaterials } from '../../materials';
import {
  createCentrifugalPumpSkid,
  createContactAoDecal,
  createFlangedColumn,
  createIndustrialPipe,
  createMaintenancePlatform,
  createSafetyLadder,
  enableShadows,
} from '../commonParts';

/**
 * Builds UNIT-600: Sulfur Recovery & Acid Gas Treatment Unit (SRU / Claus).
 * Grounded at pad elevation Y = 0.28 inside X: [+124, +172], Z: [-98, -16].
 */
export function buildSulfurUnit(mats: RefineryMaterials): THREE.Group {
  const unit = new THREE.Group();
  unit.name = 'sulfur-recovery';
  unit.userData.unitId = 'sulfur-recovery';
  const padY = 0.28;

  // 1. Claus Thermal Reactor & Waste Heat Boiler (F-601) at (142, padY, -36)
  const thermalGroup = new THREE.Group();
  thermalGroup.add(createContactAoDecal(mats, 11.5, 3.8, 0.015));

  const bodyGeo = new THREE.CylinderGeometry(1.62, 1.62, 16.0, 24);
  bodyGeo.rotateZ(Math.PI / 2);
  const thermalBody = new THREE.Mesh(bodyGeo, mats.refractoryDark);
  thermalBody.position.y = 3.2;
  thermalBody.userData.isShell = true;
  thermalGroup.add(thermalBody);

  // Attached waste heat boiler barrel + overhead steam drum
  const whbGeo = new THREE.CylinderGeometry(1.32, 1.32, 6.5, 20);
  whbGeo.rotateZ(Math.PI / 2);
  const whb = new THREE.Mesh(whbGeo, mats.cladMetal);
  whb.position.set(11.0, 3.2, 0);
  thermalGroup.add(whb);

  const steamDrumGeo = new THREE.CylinderGeometry(0.68, 0.68, 5.8, 16);
  steamDrumGeo.rotateZ(Math.PI / 2);
  const steamDrum = new THREE.Mesh(steamDrumGeo, mats.tankWhite);
  steamDrum.position.set(11.0, 6.1, 0);
  thermalGroup.add(steamDrum);
  for (const dx of [9.0, 13.0]) {
    const riser = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 2.2, 10),
      mats.pipeGalvanized
    );
    riser.position.set(dx, 4.9, 0);
    thermalGroup.add(riser);
  }

  for (const sx of [-6, -1, 4, 11]) {
    const saddle = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 1.8, 2.9),
      mats.concreteCurb
    );
    saddle.position.set(sx, 0.9, 0);
    thermalGroup.add(saddle);
  }
  thermalGroup.position.set(142, padY, -36);
  unit.add(thermalGroup);

  // 2. Three Horizontal Claus Catalytic Converters (R-601..603) inside structural steel bay
  const convFrame = new THREE.Group();
  for (const fx of [132, 144, 152]) {
    for (const fz of [-49, -62, -75]) {
      const col = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 7.6, 0.28),
        mats.structuralSteel
      );
      col.position.set(fx, 3.8, fz);
      convFrame.add(col);
    }
  }
  const catDeck = new THREE.Mesh(
    new THREE.BoxGeometry(20.6, 0.12, 26.8),
    mats.gratingSteel
  );
  catDeck.position.set(142, 6.2, -62);
  convFrame.add(catDeck);
  const deckRail = new THREE.Mesh(
    new THREE.BoxGeometry(20.6, 0.08, 0.08),
    mats.safetyYellow
  );
  for (const rz of [-48.6, -75.4]) {
    const r = deckRail.clone();
    r.position.set(142, 7.25, rz);
    convFrame.add(r);
  }
  const convLadder = createSafetyLadder(mats, 6.4, true);
  convLadder.position.set(132, 0, -48.6);
  convFrame.add(convLadder);
  convFrame.position.y = padY;
  unit.add(convFrame);

  for (const [idx, cz] of [-52, -62, -72].entries()) {
    const convGroup = new THREE.Group();
    convGroup.add(createContactAoDecal(mats, 6.2, 2.5, 0.015));

    const convGeo = new THREE.CylinderGeometry(1.35, 1.35, 10.5, 22);
    convGeo.rotateZ(Math.PI / 2);
    const conv = new THREE.Mesh(convGeo, mats.cladMetal);
    conv.position.y = 3.0;
    conv.userData.isShell = true;
    convGroup.add(conv);

    for (const sx of [-3.4, 3.4]) {
      const saddle = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 1.65, 2.3),
        mats.concreteCurb
      );
      saddle.position.set(sx, 0.825, 0);
      convGroup.add(saddle);
    }

    const condGeo = new THREE.CylinderGeometry(0.72, 0.72, 6.4, 16);
    condGeo.rotateZ(Math.PI / 2);
    const cond = new THREE.Mesh(condGeo, mats.tankGrey);
    cond.position.set(11.5, 2.6, 0);
    convGroup.add(cond);

    convGroup.position.set(138 + idx * 0.5, padY, cz);
    unit.add(convGroup);
  }

  // 3. Amine Absorber & Tail-Gas Quench Tower (T-601/602)
  const amineCol = createFlangedColumn(mats, {
    baseRadius: 1.15,
    skirtHeight: 2.6,
    totalHeight: 24.0,
    platformElevations: [9.0, 17.0, 22.5],
    withHelicalStairs: true,
    shellMaterial: mats.cladMetal,
  });
  amineCol.position.set(162, padY, -46);
  unit.add(amineCol);

  // 4. 42m Thermal Incinerator Stack (INC-601) with aviation red/white upper section & caged ladder
  const stackGroup = new THREE.Group();
  stackGroup.add(createContactAoDecal(mats, 3.8, 3.8, 0.015));

  const stackPlinth = new THREE.Mesh(
    new THREE.CylinderGeometry(2.3, 2.6, 0.8, 8),
    mats.concreteCurb
  );
  stackPlinth.position.y = 0.4;
  stackGroup.add(stackPlinth);

  const lowerStack = new THREE.Mesh(
    new THREE.CylinderGeometry(1.32, 1.65, 28.0, 24),
    mats.refractoryDark
  );
  lowerStack.position.y = 0.8 + 14.0;
  stackGroup.add(lowerStack);

  const upperStack = new THREE.Mesh(
    new THREE.CylinderGeometry(1.12, 1.32, 14.0, 24),
    mats.aviationStripes
  );
  upperStack.position.y = 0.8 + 28.0 + 7.0;
  stackGroup.add(upperStack);

  for (const py of [15.0, 29.0, 40.0]) {
    const plat = createMaintenancePlatform(mats, 1.3, 2.15);
    plat.position.y = py;
    stackGroup.add(plat);
  }
  const incLadder = createSafetyLadder(mats, 40.2, true);
  incLadder.position.set(0, 0.8, 1.62);
  stackGroup.add(incLadder);

  const stackBeacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 10, 8),
    mats.beaconRed
  );
  stackBeacon.position.set(0, 43.4, 0);
  stackGroup.add(stackBeacon);

  stackGroup.position.set(158, padY, -84);
  unit.add(stackGroup);

  // Transfer duct from converters to Incinerator Stack
  unit.add(
    createIndustrialPipe(
      [
        [149.5, padY + 3.2, -72],
        [158, padY + 3.2, -72],
        [158, padY + 5.0, -82.5],
      ],
      0.42,
      mats.pipeCrudeAmber,
      mats.structuralDark
    )
  );

  // Liquid sulfur storage pit enclosure + roof shelter + pump skid
  const pit = new THREE.Mesh(
    new THREE.BoxGeometry(10.5, 1.35, 7.8),
    mats.concreteCurb
  );
  pit.position.set(134, padY + 0.675, -24);
  unit.add(pit);
  const pitHatch = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 0.25, 6.8),
    mats.safetyYellow
  );
  pitHatch.position.set(134, padY + 1.45, -24);
  unit.add(pitHatch);

  for (const px of [144, 148]) {
    const p = createCentrifugalPumpSkid(mats);
    p.position.set(px, padY, -24);
    unit.add(p);
  }

  enableShadows(unit, true, true);
  return unit;
}
