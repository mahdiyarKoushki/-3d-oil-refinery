import * as THREE from 'three';
import type { RefineryMaterials } from '../../materials';
import {
  createCentrifugalPumpSkid,
  createContactAoDecal,
  createFlangedColumn,
  createHeatExchangerBank,
  createIndustrialPipe,
  createProcessFurnace,
  createValveAssembly,
  enableShadows,
} from '../commonParts';

/**
 * Builds UNIT-100: Twin-Train Atmospheric & Vacuum Crude Distillation Complex (CDU/VDU).
 * Grounded at pad elevation Y = 0.28 inside X: [-168, -94], Z: [-102, -16].
 */
export function buildCduVduUnit(mats: RefineryMaterials): THREE.Group {
  const unit = new THREE.Group();
  unit.name = 'cdu-vdu';
  unit.userData.unitId = 'cdu-vdu';
  const padY = 0.28;

  const trains: Array<{
    suffix: string;
    atmX: number;
    vacX: number;
    furnaceX1: number;
    furnaceX2: number;
    desalterX: number;
    refluxX: number;
    vacCondX: number;
    exBankX1: number;
    exBankX2: number;
  }> = [
    {
      suffix: 'A',
      atmX: -148,
      vacX: -135,
      furnaceX1: -155,
      furnaceX2: -137,
      desalterX: -142,
      refluxX: -158,
      vacCondX: -129,
      exBankX1: -156,
      exBankX2: -140,
    },
    {
      suffix: 'B',
      atmX: -116,
      vacX: -103,
      furnaceX1: -121,
      furnaceX2: -105,
      desalterX: -110,
      refluxX: -124,
      vacCondX: -98,
      exBankX1: -122,
      exBankX2: -106,
    },
  ];

  for (const t of trains) {
    // 1. Atmospheric Fractionator Column (T-101A/B) — 36m tall at Z = -54
    const atmColumn = createFlangedColumn(mats, {
      baseRadius: 1.9,
      topRadius: 1.9,
      skirtHeight: 3.8,
      totalHeight: 36.0,
      platformElevations: [8.5, 15.5, 22.5, 29.5, 35.0],
      withHelicalStairs: true,
      shellMaterial: mats.cladMetal,
    });
    atmColumn.position.set(t.atmX, padY, -54);
    unit.add(atmColumn);

    const beacon1 = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), mats.beaconRed);
    beacon1.position.set(t.atmX, padY + 37.8, -54);
    unit.add(beacon1);

    // 2. Stepped Vacuum Distillation Tower (T-102A/B) — 30m tall at Z = -54
    const vacColumn = createFlangedColumn(mats, {
      baseRadius: 2.5,
      topRadius: 1.6,
      skirtHeight: 3.8,
      totalHeight: 30.0,
      transitionY: 17.5,
      platformElevations: [9.0, 16.5, 24.0, 29.0],
      withHelicalStairs: true,
      shellMaterial: mats.cladMetal,
    });
    vacColumn.position.set(t.vacX, padY, -54);
    unit.add(vacColumn);

    // 3. Side Stripper Columns alongside each atmospheric tower
    for (const [idx, sz] of [-49.5, -58.5].entries()) {
      const stripper = createFlangedColumn(mats, {
        baseRadius: 0.82,
        skirtHeight: 2.2,
        totalHeight: 16.0 - idx * 1.6,
        platformElevations: [7.5, 13.0],
        withHelicalStairs: false,
        shellMaterial: mats.cladDark,
      });
      stripper.position.set(t.atmX + 5.2, padY, sz);
      unit.add(stripper);
    }

    // 4. Twin Box Fired Heaters on North side of train (Z = -84)
    const furnace1 = createProcessFurnace(mats, {
      width: 11.8,
      depth: 6.4,
      boxHeight: 6.8,
      stackHeight: 21.0,
      stackRadius: 1.1,
    });
    furnace1.position.set(t.furnaceX1, padY, -84);
    unit.add(furnace1);

    const furnace2 = createProcessFurnace(mats, {
      width: 10.2,
      depth: 5.8,
      boxHeight: 6.2,
      stackHeight: 19.2,
      stackRadius: 1.0,
    });
    furnace2.position.set(t.furnaceX2, padY, -84);
    unit.add(furnace2);

    // 5. Two Preheat Shell-and-Tube Exchanger Banks per train (8 exchangers per train, 16 total)
    const bank1 = createHeatExchangerBank(mats, 4);
    bank1.position.set(t.exBankX1, padY, -26);
    unit.add(bank1);

    const bank2 = createHeatExchangerBank(mats, 4);
    bank2.position.set(t.exBankX2, padY, -26);
    unit.add(bank2);

    // 6. Electrostatic Desalter Drum (Z = -35)
    const desalterGroup = new THREE.Group();
    desalterGroup.add(createContactAoDecal(mats, 6.2, 2.8, 0.015));
    const drumGeo = new THREE.CylinderGeometry(1.5, 1.5, 10.5, 22);
    drumGeo.rotateZ(Math.PI / 2);
    const desalterBody = new THREE.Mesh(drumGeo, mats.tankGrey);
    desalterBody.position.set(0, 3.2, 0);
    desalterGroup.add(desalterBody);
    // Desalter transformer bushings atop vessel
    for (const bx of [-2.4, 2.4]) {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.9, 1.1),
        mats.structuralDark
      );
      box.position.set(bx, 5.0, 0);
      desalterGroup.add(box);
    }
    for (const sx of [-5.25, 5.25]) {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(1.5, 18, 12), mats.cladDark);
      cap.scale.set(0.55, 1, 1);
      cap.position.set(sx, 3.2, 0);
      desalterGroup.add(cap);
    }
    for (const sx of [-3.4, 3.4]) {
      const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.2, 2.2), mats.concreteCurb);
      saddle.position.set(sx, 1.1, 0);
      desalterGroup.add(saddle);
    }
    desalterGroup.position.set(t.desalterX, padY, -35);
    unit.add(desalterGroup);

    // 6b. Row of charge & reflux centrifugal pump skids along south manifold aisle
    for (const pxOffset of [-7, -3.5, 0, 3.5, 7]) {
      const pump = createCentrifugalPumpSkid(mats);
      pump.position.set(t.desalterX + pxOffset, padY, -19.5);
      pump.rotation.y = Math.PI / 2;
      unit.add(pump);
    }

    // Main crude feed isolation valve
    const crudeValve = createValveAssembly(mats, 0.3, mats.pipeFireRed);
    crudeValve.position.set(t.atmX, padY + 3.6, -24);
    unit.add(crudeValve);

    // 7. Elevated Overhead Reflux Drum
    const refluxFrame = new THREE.Group();
    const legGeo = new THREE.BoxGeometry(0.24, 5.8, 0.24);
    for (const lx of [-2.5, 2.5]) {
      for (const lz of [-1.1, 1.1]) {
        const leg = new THREE.Mesh(legGeo, mats.structuralSteel);
        leg.position.set(lx, 2.9, lz);
        refluxFrame.add(leg);
      }
    }
    const refluxGeo = new THREE.CylinderGeometry(1.1, 1.1, 6.6, 20);
    refluxGeo.rotateZ(Math.PI / 2);
    const refluxDrum = new THREE.Mesh(refluxGeo, mats.tankWhite);
    refluxDrum.position.set(0, 6.8, 0);
    refluxFrame.add(refluxDrum);
    refluxFrame.position.set(t.refluxX, padY, -46);
    unit.add(refluxFrame);

    // 8. Vacuum Overhead Condenser Frame
    const vacCondFrame = new THREE.Group();
    for (const lx of [-1.8, 1.8]) {
      for (const lz of [-0.9, 0.9]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 6.4, 0.22), mats.structuralSteel);
        leg.position.set(lx, 3.2, lz);
        vacCondFrame.add(leg);
      }
    }
    const vacCondDrum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.95, 5.2, 18),
      mats.tankGrey
    );
    vacCondDrum.rotation.z = Math.PI / 2;
    vacCondDrum.position.set(0, 7.2, 0);
    vacCondFrame.add(vacCondDrum);
    vacCondFrame.position.set(t.vacCondX, padY, -44);
    unit.add(vacCondFrame);

    // 9. Interconnecting Process Piping for train
    unit.add(
      createIndustrialPipe(
        [
          [t.atmX, padY + 37.3, -54],
          [t.atmX, padY + 38.2, -46],
          [t.refluxX, padY + 38.2, -46],
          [t.refluxX, padY + 7.8, -46],
        ],
        0.35,
        mats.pipeGalvanized,
        mats.structuralDark
      )
    );

    unit.add(
      createIndustrialPipe(
        [
          [t.furnaceX1, padY + 3.4, -80.4],
          [t.furnaceX1, padY + 6.0, -68],
          [t.atmX, padY + 6.0, -56.5],
        ],
        0.3,
        mats.pipeCrudeAmber,
        mats.structuralDark
      )
    );

    unit.add(
      createIndustrialPipe(
        [
          [t.atmX + 2.0, padY + 4.4, -54],
          [t.furnaceX2, padY + 4.4, -76],
          [t.furnaceX2, padY + 7.5, -66],
          [t.vacX, padY + 7.5, -56],
        ],
        0.32,
        mats.pipeCrudeAmber,
        mats.structuralDark
      )
    );

    unit.add(
      createIndustrialPipe(
        [
          [t.vacX, padY + 31.3, -54],
          [t.vacX, padY + 32.2, -44],
          [t.vacCondX, padY + 32.2, -44],
          [t.vacCondX, padY + 8.0, -44],
        ],
        0.36,
        mats.pipeGasBlue,
        mats.structuralDark
      )
    );
  }

  enableShadows(unit, true, true);
  return unit;
}
