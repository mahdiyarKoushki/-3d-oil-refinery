import * as THREE from 'three';
import type { RefineryMaterials } from '../../materials';
import {
  createCentrifugalPumpSkid,
  createContactAoDecal,
  createFlangedColumn,
  createHeatExchangerBank,
  createIndustrialPipe,
  createProcessFurnace,
  createSafetyLadder,
  createValveAssembly,
  enableShadows,
} from '../commonParts';

/**
 * Builds UNIT-300: Hydrotreater & Continuous Catalytic Reformer Complex (CCR).
 * Grounded at pad elevation Y = 0.28 inside X: [-14, +46], Z: [-98, -16].
 */
export function buildHydroReformerUnit(mats: RefineryMaterials): THREE.Group {
  const unit = new THREE.Group();
  unit.name = 'hydro-reformer';
  unit.userData.unitId = 'hydro-reformer';
  const padY = 0.28;

  // 1. Six In-Line Catalytic Reformer & Hydrotreater Reactor Vessels (R-301..R-306) at Z = -56
  const reactorXs = [-5, 1, 7, 13, 19, 25];
  for (const [idx, rx] of reactorXs.entries()) {
    const r = createFlangedColumn(mats, {
      baseRadius: 1.22,
      skirtHeight: 2.8,
      totalHeight: 14.8 - idx * 0.35,
      platformElevations: [12.0],
      withHelicalStairs: false,
      shellMaterial: mats.cladMetal,
    });
    r.position.set(rx, padY, -56);
    unit.add(r);
  }

  // Shared overhead structural gantry connecting all 6 reactors with safety rail & ladder
  const gantry = new THREE.Mesh(
    new THREE.BoxGeometry(34.0, 0.24, 3.8),
    mats.gratingSteel
  );
  gantry.position.set(10, padY + 12.6, -56);
  unit.add(gantry);
  for (const rz of [-57.8, -54.2]) {
    const r = new THREE.Mesh(
      new THREE.BoxGeometry(34.0, 0.08, 0.08),
      mats.safetyYellow
    );
    r.position.set(10, padY + 13.65, rz);
    unit.add(r);
  }
  for (const gx of [-6.5, 26.5]) {
    const leg = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 12.6, 0.28),
      mats.structuralSteel
    );
    leg.position.set(gx, padY + 6.3, -54.3);
    unit.add(leg);
    const legBack = leg.clone();
    legBack.position.set(gx, padY + 6.3, -57.7);
    unit.add(legBack);
  }
  const reactorLadder = createSafetyLadder(mats, 12.8, true);
  reactorLadder.position.set(-7.1, padY, -54.2);
  unit.add(reactorLadder);

  // Hydrogen pump skids along south aisle
  for (const px of [16, 20, 24, 28]) {
    const p = createCentrifugalPumpSkid(mats);
    p.position.set(px, padY, -19.5);
    p.rotation.y = Math.PI / 2;
    unit.add(p);
  }
  const isoValve = createValveAssembly(mats, 0.26, mats.pipeFireRed);
  isoValve.position.set(14, padY + 5.8, -30);
  unit.add(isoValve);

  // Inter-reactor overhead transfer loops
  for (let i = 0; i < reactorXs.length - 1; i++) {
    const x1 = reactorXs[i];
    const x2 = reactorXs[i + 1];
    unit.add(
      createIndustrialPipe(
        [
          [x1, padY + 15.2, -56],
          [x1, padY + 16.4, -56],
          [x2, padY + 16.4, -56],
          [x2, padY + 14.9, -56],
        ],
        0.26,
        mats.pipeGalvanized,
        mats.structuralDark
      )
    );
  }

  // 2. Twin Multi-Cell Fired Charge Heaters (H-301 & H-302) along North bay (Z = -82)
  for (const hx of [2, 22]) {
    const chargeHeater = createProcessFurnace(mats, {
      width: 15.0,
      depth: 6.0,
      boxHeight: 6.5,
      stackHeight: 20.0,
      stackRadius: 1.05,
    });
    chargeHeater.position.set(hx, padY, -82);
    unit.add(chargeHeater);
  }

  // 3. Stabilizer & Reformate Splitter Towers (T-301/302) at East edge
  for (const [idx, tz] of [-48, -64].entries()) {
    const tower = createFlangedColumn(mats, {
      baseRadius: 1.25,
      skirtHeight: 3.0,
      totalHeight: 24.5 - idx * 3.0,
      platformElevations: [8.5, 15.5, 21.5 - idx * 2.0],
      withHelicalStairs: true,
      shellMaterial: mats.cladMetal,
    });
    tower.position.set(37, padY, tz);
    unit.add(tower);
  }

  // High-Pressure Separator Vessel
  const hpSep = createFlangedColumn(mats, {
    baseRadius: 1.2,
    skirtHeight: 2.4,
    totalHeight: 11.2,
    platformElevations: [9.0],
    withHelicalStairs: false,
    shellMaterial: mats.tankGrey,
  });
  hpSep.position.set(37, padY, -82);
  unit.add(hpSep);

  // 4. Open-Bay Hydrogen Recycle Compressor Shelter (K-301/302) with corrugated roof
  const shedGroup = new THREE.Group();
  const shedW = 16.0;
  const shedD = 9.0;
  const shedH = 6.8;

  const shedPad = new THREE.Mesh(
    new THREE.BoxGeometry(shedW + 1.0, 0.45, shedD + 1.0),
    mats.concreteCurb
  );
  shedPad.position.y = 0.225;
  shedGroup.add(shedPad);

  const colGeo = new THREE.BoxGeometry(0.34, shedH, 0.34);
  for (const sx of [-shedW * 0.46, 0, shedW * 0.46]) {
    for (const sz of [-shedD * 0.46, shedD * 0.46]) {
      const col = new THREE.Mesh(colGeo, mats.structuralSteel);
      col.position.set(sx, shedH * 0.5 + 0.45, sz);
      shedGroup.add(col);
    }
  }

  const roofL = new THREE.Mesh(
    new THREE.BoxGeometry(shedW + 1.4, 0.22, shedD * 0.58),
    mats.corrugatedSteel
  );
  roofL.rotation.x = 0.18;
  roofL.position.set(0, shedH + 0.85, -shedD * 0.26);
  shedGroup.add(roofL);

  const roofR = new THREE.Mesh(
    new THREE.BoxGeometry(shedW + 1.4, 0.22, shedD * 0.58),
    mats.corrugatedSteel
  );
  roofR.rotation.x = -0.18;
  roofR.position.set(0, shedH + 0.85, shedD * 0.26);
  shedGroup.add(roofR);

  const craneBeam = new THREE.Mesh(
    new THREE.BoxGeometry(shedW - 0.8, 0.48, 0.44),
    mats.safetyYellow
  );
  craneBeam.position.set(0, shedH - 0.5, 0);
  shedGroup.add(craneBeam);

  for (const cx of [-4.2, 4.2]) {
    const comp = new THREE.Mesh(
      new THREE.CylinderGeometry(1.0, 1.0, 3.6, 16),
      mats.pipeGasBlue
    );
    comp.rotation.z = Math.PI / 2;
    comp.position.set(cx, 1.55, 0);
    shedGroup.add(comp);

    const motor = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 1.45, 1.55),
      mats.structuralDark
    );
    motor.position.set(cx - 2.6, 1.2, 0);
    shedGroup.add(motor);
  }

  shedGroup.add(createContactAoDecal(mats, shedW * 0.65, shedD * 0.72, 0.015));

  // Ridge vent monitor along corrugated roof peak
  const ridgeVent = new THREE.Mesh(
    new THREE.BoxGeometry(shedW * 0.72, 0.68, 1.3),
    mats.structuralDark
  );
  ridgeVent.position.set(0, shedH + 1.55, 0);
  shedGroup.add(ridgeVent);

  // Warm interior work lighting under compressor bay canopy
  const bayLight = new THREE.Mesh(
    new THREE.BoxGeometry(shedW * 0.65, 0.14, 0.5),
    mats.floodLamp
  );
  bayLight.position.set(0, shedH - 0.15, 0);
  shedGroup.add(bayLight);

  shedGroup.position.set(4, padY, -28);
  unit.add(shedGroup);

  // 5. Feed/Effluent Heat Exchanger Banks at (29, padY, -28)
  const exchangers = createHeatExchangerBank(mats, 4);
  exchangers.position.set(29, padY, -28);
  unit.add(exchangers);

  // Process piping between Charge Heaters and Reactors
  unit.add(
    createIndustrialPipe(
      [
        [2, padY + 4.0, -78.5],
        [2, padY + 5.2, -64],
        [1, padY + 14.5, -56],
      ],
      0.26,
      mats.pipeGasBlue,
      mats.structuralDark
    )
  );
  unit.add(
    createIndustrialPipe(
      [
        [22, padY + 4.0, -78.5],
        [22, padY + 5.2, -64],
        [19, padY + 14.0, -56],
      ],
      0.26,
      mats.pipeGasBlue,
      mats.structuralDark
    )
  );

  enableShadows(unit, true, true);
  return unit;
}
