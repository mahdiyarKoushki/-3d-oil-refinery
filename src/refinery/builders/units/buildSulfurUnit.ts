import * as THREE from 'three';
import type { RefineryMaterials } from '../../materials';
import {
  createFlangedColumn,
  createIndustrialPipe,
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

  // 1. Claus Thermal Reactor & Waste Heat Boiler (F-601) at (142, padY, -38)
  const thermalGroup = new THREE.Group();
  const bodyGeo = new THREE.CylinderGeometry(1.6, 1.6, 16.0, 22);
  bodyGeo.rotateZ(Math.PI / 2);
  const thermalBody = new THREE.Mesh(bodyGeo, mats.refractoryDark);
  thermalBody.position.y = 3.2;
  thermalBody.userData.isShell = true;
  thermalGroup.add(thermalBody);

  // Attached waste heat boiler barrel
  const whbGeo = new THREE.CylinderGeometry(1.3, 1.3, 6.5, 20);
  whbGeo.rotateZ(Math.PI / 2);
  const whb = new THREE.Mesh(whbGeo, mats.cladMetal);
  whb.position.set(11.0, 3.2, 0);
  thermalGroup.add(whb);

  for (const sx of [-6, -1, 4, 11]) {
    const saddle = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 1.8, 2.8),
      mats.concreteCurb
    );
    saddle.position.set(sx, 0.9, 0);
    thermalGroup.add(saddle);
  }
  thermalGroup.position.set(142, padY, -36);
  unit.add(thermalGroup);

  // 2. Three Horizontal Claus Catalytic Converters (R-601..603) at Z = -58
  for (const [idx, cz] of [-52, -62, -72].entries()) {
    const convGroup = new THREE.Group();
    const convGeo = new THREE.CylinderGeometry(1.35, 1.35, 10.5, 20);
    convGeo.rotateZ(Math.PI / 2);
    const conv = new THREE.Mesh(convGeo, mats.cladMetal);
    conv.position.y = 3.0;
    conv.userData.isShell = true;
    convGroup.add(conv);

    for (const sx of [-3.4, 3.4]) {
      const saddle = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 1.65, 2.2),
        mats.concreteCurb
      );
      saddle.position.set(sx, 0.825, 0);
      convGroup.add(saddle);
    }

    // Overhead steam condenser drum beside each converter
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

  // 4. 42m Thermal Incinerator Stack (INC-601) at (158, padY, -84)
  const stack = createFlangedColumn(mats, {
    baseRadius: 1.45,
    topRadius: 1.15,
    skirtHeight: 3.5,
    totalHeight: 42.0,
    transitionY: 18.0,
    platformElevations: [14.0, 28.0, 39.5],
    withHelicalStairs: false,
    shellMaterial: mats.refractoryDark,
  });
  stack.position.set(158, padY, -84);
  unit.add(stack);

  const stackBeacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 10, 8),
    mats.beaconRed
  );
  stackBeacon.position.set(158, padY + 43.8, -84);
  unit.add(stackBeacon);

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

  // Liquid sulfur storage pit enclosure at South-West corner
  const pit = new THREE.Mesh(
    new THREE.BoxGeometry(10.0, 1.3, 7.5),
    mats.concreteCurb
  );
  pit.position.set(134, padY + 0.65, -24);
  unit.add(pit);

  enableShadows(unit, true, true);
  return unit;
}
