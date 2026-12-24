import * as THREE from 'three';
import type { RefineryMaterials } from '../../materials';
import {
  createCentrifugalPumpSkid,
  createContactAoDecal,
  createFlangedColumn,
  createHeatExchangerBank,
  createIndustrialPipe,
  createSafetyLadder,
  createValveAssembly,
  enableShadows,
} from '../commonParts';

/**
 * Builds UNIT-200: Fluid Catalytic Cracking Complex (FCCU).
 * Grounded at pad elevation Y = 0.28 inside X: [-82, -26], Z: [-98, -16].
 */
export function buildFccUnit(mats: RefineryMaterials): THREE.Group {
  const unit = new THREE.Group();
  unit.name = 'fcc';
  unit.userData.unitId = 'fcc';
  const padY = 0.28;

  // 1. Multi-Tier Braced Steel Converter Structure (STR-200) at (-58, padY, -56)
  const towerFrame = new THREE.Group();
  const fw = 18.0;
  const fd = 16.0;
  const fh = 22.0;

  const colPositions: [number, number][] = [
    [-fw / 2, -fd / 2],
    [0, -fd / 2],
    [fw / 2, -fd / 2],
    [-fw / 2, fd / 2],
    [0, fd / 2],
    [fw / 2, fd / 2],
  ];

  const pierGeo = new THREE.BoxGeometry(0.95, 0.75, 0.95);
  const colGeo = new THREE.BoxGeometry(0.42, fh, 0.42);

  for (const [cx, cz] of colPositions) {
    const pier = new THREE.Mesh(pierGeo, mats.concreteCurb);
    pier.position.set(cx, 0.375, cz);
    towerFrame.add(pier);

    const col = new THREE.Mesh(colGeo, mats.structuralSteel);
    col.position.set(cx, fh * 0.5 + 0.5, cz);
    towerFrame.add(col);
  }

  for (const dy of [7.3, 14.6, 22.0]) {
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(fw + 0.8, 0.3, fd + 0.8),
      mats.gratingSteel
    );
    deck.position.set(0, dy, 0);
    towerFrame.add(deck);

    const railX = new THREE.Mesh(
      new THREE.BoxGeometry(fw + 0.8, 0.09, 0.09),
      mats.safetyYellow
    );
    for (const rz of [-fd / 2 - 0.3, fd / 2 + 0.3]) {
      const r = railX.clone();
      r.position.set(0, dy + 1.05, rz);
      towerFrame.add(r);
    }
    const railZ = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.09, fd + 0.8),
      mats.safetyYellow
    );
    for (const rx of [-fw / 2 - 0.3, fw / 2 + 0.3]) {
      const r = railZ.clone();
      r.position.set(rx, dy + 1.05, 0);
      towerFrame.add(r);
    }
  }

  // Diagonal X-bracing bars along outer bays
  const braceLen = Math.hypot(9.0, 7.3);
  const braceGeo = new THREE.BoxGeometry(0.18, braceLen, 0.18);
  const braceAngle = Math.atan2(9.0, 7.3);
  for (const bayY of [3.8, 11.0, 18.3]) {
    for (const sz of [-fd / 2, fd / 2]) {
      for (const bx of [-fw * 0.25, fw * 0.25]) {
        const b1 = new THREE.Mesh(braceGeo, mats.structuralDark);
        b1.position.set(bx, bayY, sz);
        b1.rotation.z = braceAngle;
        towerFrame.add(b1);

        const b2 = new THREE.Mesh(braceGeo, mats.structuralDark);
        b2.position.set(bx, bayY, sz);
        b2.rotation.z = -braceAngle;
        towerFrame.add(b2);
      }
    }
  }

  towerFrame.add(createContactAoDecal(mats, fw * 0.72, fd * 0.75, 0.015));

  // External vertical caged safety ladder climbing all 3 converter decks
  const fccLadder = createSafetyLadder(mats, fh + 1.1, true);
  fccLadder.position.set(fw * 0.5 + 0.25, 0, fd * 0.35);
  fccLadder.rotation.y = Math.PI / 2;
  towerFrame.add(fccLadder);

  towerFrame.position.set(-58, padY, -56);
  unit.add(towerFrame);

  // 2. Elevated Catalyst Regenerator Vessel (R-202) — large 7.6m diameter pressure vessel
  const regen = createFlangedColumn(mats, {
    baseRadius: 3.8,
    topRadius: 3.0,
    skirtHeight: 1.6,
    totalHeight: 17.5,
    transitionY: 12.0,
    platformElevations: [15.5],
    withHelicalStairs: false,
    shellMaterial: mats.refractoryDark,
    plinthHeight: 0.2,
  });
  regen.position.set(-62.5, padY + 7.5, -56);
  unit.add(regen);

  const flueStack = new THREE.Mesh(
    new THREE.CylinderGeometry(1.05, 1.25, 8.2, 18),
    mats.cladDark
  );
  flueStack.position.set(-62.5, padY + 28.5, -56);
  unit.add(flueStack);

  // 3. Elevated Reactor Disengager & Riser (R-201)
  const reactor = createFlangedColumn(mats, {
    baseRadius: 2.1,
    topRadius: 1.6,
    skirtHeight: 1.5,
    totalHeight: 15.0,
    transitionY: 9.5,
    platformElevations: [12.0],
    withHelicalStairs: false,
    shellMaterial: mats.cladMetal,
    plinthHeight: 0.2,
  });
  reactor.position.set(-53.5, padY + 11.6, -56);
  unit.add(reactor);

  // Vertical Feed Riser pipe ascending from base into Reactor R-201
  unit.add(
    createIndustrialPipe(
      [
        [-53.5, padY + 1.1, -46],
        [-53.5, padY + 4.8, -46],
        [-53.5, padY + 4.8, -56],
        [-53.5, padY + 12.6, -56],
      ],
      0.52,
      mats.pipeCrudeAmber,
      mats.structuralDark
    )
  );

  // Spent & Regenerated Catalyst Standpipe U-Bends + expansion bellows & slide valves
  unit.add(
    createIndustrialPipe(
      [
        [-62.5, padY + 9.2, -56],
        [-62.5, padY + 4.2, -56],
        [-53.5, padY + 4.2, -56],
        [-53.5, padY + 11.8, -56],
      ],
      0.56,
      mats.refractoryDark,
      mats.structuralDark
    )
  );
  const slideValve = createValveAssembly(mats, 0.56, mats.safetyYellow);
  slideValve.position.set(-58, padY + 4.2, -56);
  unit.add(slideValve);
  for (const bx of [-62.5, -53.5]) {
    const bellows = new THREE.Mesh(
      new THREE.CylinderGeometry(0.76, 0.76, 0.9, 16),
      mats.cladMetal
    );
    bellows.position.set(bx, padY + 6.8, -56);
    unit.add(bellows);
  }

  // Wet-gas slurry pump skids along south walkway
  for (const px of [-68, -64, -56, -52]) {
    const p = createCentrifugalPumpSkid(mats);
    p.position.set(px, padY, -19.5);
    p.rotation.y = Math.PI / 2;
    unit.add(p);
  }

  // Reactor overhead vapor line to Main Fractionator T-201
  unit.add(
    createIndustrialPipe(
      [
        [-53.5, padY + 27.6, -56],
        [-38, padY + 27.6, -56],
        [-38, padY + 9.0, -56],
      ],
      0.48,
      mats.pipeGalvanized,
      mats.structuralDark
    )
  );

  // 4. FCC Main Fractionator Tower (T-201) — 32m tall at (-38, padY, -56)
  const mainFrac = createFlangedColumn(mats, {
    baseRadius: 1.8,
    skirtHeight: 3.4,
    totalHeight: 32.0,
    platformElevations: [8.5, 16.0, 23.5, 30.2],
    withHelicalStairs: true,
    shellMaterial: mats.cladMetal,
  });
  mainFrac.position.set(-38, padY, -56);
  unit.add(mainFrac);

  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), mats.beaconRed);
  beacon.position.set(-38, padY + 33.8, -56);
  unit.add(beacon);

  // 5. Three Catalyst Hopper Silos along North edge (Z = -82)
  for (const [idx, sx] of [-70, -64, -58].entries()) {
    const hopper = createFlangedColumn(mats, {
      baseRadius: 1.45,
      skirtHeight: 3.0,
      totalHeight: 13.0 - idx * 1.1,
      platformElevations: [10.8],
      withHelicalStairs: false,
      shellMaterial: mats.tankWhite,
    });
    hopper.position.set(sx, padY, -82);
    unit.add(hopper);
  }

  // Secondary CO Boiler & Electrostatic Precipitator at North-East corner (-40, padY, -82)
  const espBody = new THREE.Mesh(
    new THREE.BoxGeometry(11.0, 6.2, 7.2),
    mats.cladDark
  );
  espBody.position.set(-40, padY + 4.4, -82);
  unit.add(espBody);
  for (const lx of [-44, -36]) {
    for (const lz of [-84.5, -79.5]) {
      const leg = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 2.2, 0.45),
        mats.structuralSteel
      );
      leg.position.set(lx, padY + 1.1, lz);
      unit.add(leg);
    }
  }

  // 6. Gas Concentration & Slurry Heat Exchanger Banks on South pad (Z = -26)
  const exchangers = createHeatExchangerBank(mats, 4);
  exchangers.position.set(-60, padY, -26);
  unit.add(exchangers);

  // Wet Gas Compressor Skid + Main Air Blower Hood at (-37, padY, -26)
  const compSkid = new THREE.Mesh(
    new THREE.BoxGeometry(12.0, 0.6, 6.0),
    mats.concreteCurb
  );
  compSkid.position.set(-37, padY + 0.3, -26);
  unit.add(compSkid);
  for (const cx of [-40, -34]) {
    const compCasing = new THREE.Mesh(
      new THREE.CylinderGeometry(1.25, 1.25, 4.6, 16),
      mats.pipeGasBlue
    );
    compCasing.rotation.z = Math.PI / 2;
    compCasing.position.set(cx, padY + 1.85, -26);
    unit.add(compCasing);
  }

  enableShadows(unit, true, true);
  return unit;
}
