import * as THREE from 'three';
import type { RefineryMaterials } from '../../materials';
import {
  createContactAoDecal,
  createIndustrialPipe,
  createPickupTruckMesh,
  enableShadows,
} from '../commonParts';

const _dummy = new THREE.Object3D();

/**
 * Reusable detailed multi-part refinery tanker truck (cab + chassis + cylindrical tank + wheels + lights).
 */
export function createTankerTruckMesh(mats: RefineryMaterials): THREE.Group {
  const truck = new THREE.Group();

  // Chassis rails
  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 0.36, 2.24),
    mats.structuralDark
  );
  chassis.position.y = 0.72;
  truck.add(chassis);

  // Tractor cab + sloped windshield + amber roof beacon
  const cab = new THREE.Mesh(
    new THREE.BoxGeometry(2.65, 2.4, 2.38),
    mats.safetyYellow
  );
  cab.position.set(3.4, 2.08, 0);
  truck.add(cab);

  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.96, 2.04),
    mats.controlGlass
  );
  windshield.position.set(4.74, 2.38, 0);
  truck.add(windshield);

  for (const lz of [-0.8, 0.8]) {
    const headlight = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.22, 0.34),
      mats.floodLamp
    );
    headlight.position.set(4.75, 1.25, lz);
    truck.add(headlight);
  }

  // Cylindrical aluminum/white product tanker trailer + front/rear caps
  const tankGeo = new THREE.CylinderGeometry(1.18, 1.18, 6.5, 20);
  tankGeo.rotateZ(Math.PI / 2);
  const tank = new THREE.Mesh(tankGeo, mats.tankWhite);
  tank.position.set(-1.35, 2.18, 0);
  truck.add(tank);

  for (const sx of [-4.6, 1.9]) {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(1.18, 14, 10),
      mats.cladMetal
    );
    cap.scale.set(0.28, 1, 1);
    cap.position.set(sx, 2.18, 0);
    truck.add(cap);
  }

  // Hazard stripe band along tanker flanks
  for (const sz of [-1.2, 1.2]) {
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.22, 0.04),
      mats.hazardStripes
    );
    band.position.set(-1.35, 2.15, sz);
    truck.add(band);
  }

  // Tank safety manway domes
  for (const dx of [-3.0, -1.35, 0.3]) {
    const dome = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.3, 0.26, 10),
      mats.cladDark
    );
    dome.position.set(dx, 3.38, 0);
    truck.add(dome);
  }

  // 6 Wheels (3 axles)
  const wheelGeo = new THREE.CylinderGeometry(0.52, 0.52, 0.38, 14);
  wheelGeo.rotateX(Math.PI / 2);
  for (const wx of [-3.8, -2.5, 3.5]) {
    for (const wz of [-1.14, 1.14]) {
      const wheel = new THREE.Mesh(wheelGeo, mats.refractoryDark);
      wheel.position.set(wx, 0.52, wz);
      truck.add(wheel);
    }
  }

  return truck;
}

function createDieselLocomotive(mats: RefineryMaterials): THREE.Group {
  const loco = new THREE.Group();
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(11.6, 0.55, 2.75),
    mats.structuralDark
  );
  frame.position.y = 0.95;
  loco.add(frame);

  // Main engine hood
  const hood = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 2.4, 2.15),
    mats.pipeCrudeAmber
  );
  hood.position.set(1.3, 2.4, 0);
  loco.add(hood);

  // Elevated driver cab
  const cab = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 3.1, 2.65),
    mats.safetyYellow
  );
  cab.position.set(-3.2, 2.75, 0);
  loco.add(cab);

  const win = new THREE.Mesh(
    new THREE.BoxGeometry(2.9, 0.9, 2.0),
    mats.windowWarm
  );
  win.position.set(-3.2, 3.3, 0);
  loco.add(win);

  const exhaust = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.28, 0.8, 10),
    mats.refractoryDark
  );
  exhaust.position.set(1.4, 3.9, 0);
  loco.add(exhaust);

  // Dual front headlights
  for (const lz of [-0.45, 0.45]) {
    const hl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.12, 10),
      mats.floodLamp
    );
    hl.rotateZ(Math.PI / 2);
    hl.position.set(4.92, 2.15, lz);
    loco.add(hl);
  }

  // Wheel bogies
  const wheelGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.26, 12);
  wheelGeo.rotateX(Math.PI / 2);
  for (const wx of [-4.1, -2.5, 2.5, 4.1]) {
    for (const wz of [-0.9, 0.9]) {
      const w = new THREE.Mesh(wheelGeo, mats.refractoryDark);
      w.position.set(wx, 0.56, wz);
      loco.add(w);
    }
  }
  return loco;
}

/**
 * Builds UNIT-800: Road Tanker Loading Terminal & Dual-Track Railcar Dispatch Yard.
 * Grounded at pad elevation Y = 0.25 inside X: [-20, +42], Z: [+18, +112].
 */
export function buildLoadingTerminalUnit(mats: RefineryMaterials): THREE.Group {
  const unit = new THREE.Group();
  unit.name = 'loading-terminal';
  unit.userData.unitId = 'loading-terminal';
  const padY = 0.25;

  // 1. Dispatch Weighbridge & Control Office (WB-801) at (-7, padY, 27)
  const office = new THREE.Group();
  office.add(createContactAoDecal(mats, 9.2, 6.2, 0.015));

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(14.0, 4.2, 8.5),
    mats.tankGrey
  );
  body.position.y = 2.1;
  office.add(body);
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(14.8, 0.36, 9.2),
    mats.structuralDark
  );
  roof.position.y = 4.38;
  office.add(roof);
  const win = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 1.25, 0.14),
    mats.windowWarm
  );
  win.position.set(0, 2.5, 4.3);
  office.add(win);
  const overhang = new THREE.Mesh(
    new THREE.BoxGeometry(11.0, 0.18, 1.2),
    mats.safetyYellow
  );
  overhang.position.set(0, 3.25, 4.75);
  office.add(overhang);

  office.position.set(-7, padY, 27);
  unit.add(office);

  // Parked industrial pickup truck outside dispatch office
  const pickup = createPickupTruckMesh(mats, 'white');
  pickup.position.set(4.5, padY, 27);
  pickup.rotation.y = Math.PI * 0.5;
  unit.add(pickup);

  // 2. Six-Bay Tanker Loading Gantry (LD-801) at (12, padY, 54)
  const gantry = new THREE.Group();
  const gw = 38.0;
  const gd = 22.0;
  const gh = 6.9;

  gantry.add(createContactAoDecal(mats, gw * 0.56, gd * 0.58, 0.015));

  // Steel support columns + concrete plinths
  const colGeo = new THREE.BoxGeometry(0.36, gh, 0.36);
  const plinthGeo = new THREE.BoxGeometry(0.76, 0.45, 0.76);
  for (const cx of [-gw * 0.45, -gw * 0.15, gw * 0.15, gw * 0.45]) {
    for (const cz of [-gd * 0.42, 0, gd * 0.42]) {
      const p = new THREE.Mesh(plinthGeo, mats.concreteCurb);
      p.position.set(cx, 0.225, cz);
      gantry.add(p);

      const col = new THREE.Mesh(colGeo, mats.structuralSteel);
      col.position.set(cx, gh * 0.5 + 0.25, cz);
      gantry.add(col);
    }
  }

  // Corrugated steel canopy roof + hazard fascia trim
  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(gw + 2.2, 0.48, gd + 2.2),
    mats.corrugatedSteel
  );
  canopy.position.y = gh + 0.35;
  gantry.add(canopy);
  const fascia = new THREE.Mesh(
    new THREE.BoxGeometry(gw + 2.3, 0.28, gd + 2.3),
    mats.safetyYellow
  );
  fascia.position.y = gh + 0.02;
  gantry.add(fascia);

  // Under-canopy warm LED linear light fixtures
  for (const lz of [-6.0, 0, 6.0]) {
    const led = new THREE.Mesh(
      new THREE.BoxGeometry(gw - 6.0, 0.1, 0.38),
      mats.floodLamp
    );
    led.position.set(0, gh - 0.12, lz);
    gantry.add(led);
  }

  // Loading islands, articulated hanging loading arms & safety bollards
  for (const iz of [-6.0, 0, 6.0]) {
    const island = new THREE.Mesh(
      new THREE.BoxGeometry(gw - 4, 0.36, 1.8),
      mats.safetyYellow
    );
    island.position.set(0, 0.18, iz);
    gantry.add(island);

    // Overhead product header pipe running length of island
    const header = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, gw - 5, 10),
      mats.pipeGreenProduct
    );
    header.rotateZ(Math.PI / 2);
    header.position.set(0, gh - 1.0, iz);
    gantry.add(header);

    // Hanging articulated loading arms per island
    for (const ax of [-10, -2, 6, 14]) {
      const drop = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 2.2, 8),
        mats.pipeGalvanized
      );
      drop.position.set(ax, gh - 2.1, iz);
      gantry.add(drop);
      const swivel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.065, 1.4, 8),
        mats.safetyYellow
      );
      swivel.rotation.x = 0.55;
      swivel.position.set(ax, gh - 3.3, iz + 0.45);
      gantry.add(swivel);
    }

    // Yellow safety bollards at island ends
    for (const bx of [-(gw * 0.5 - 2.2), gw * 0.5 - 2.2]) {
      const bollard = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 1.15, 8),
        mats.safetyYellow
      );
      bollard.position.set(bx, 0.575, iz);
      gantry.add(bollard);
    }
  }

  // Two parked tanker trucks actively loading inside bays
  const parked1 = createTankerTruckMesh(mats);
  parked1.position.set(-4, 0, -3.0);
  gantry.add(parked1);

  const parked2 = createTankerTruckMesh(mats);
  parked2.position.set(6, 0, 3.0);
  gantry.add(parked2);

  gantry.position.set(12, padY, 54);
  unit.add(gantry);

  // Supply pipe bridge from Tank Farm / Pipe Rack down into gantry
  unit.add(
    createIndustrialPipe(
      [
        [12, padY + 4.2, 34],
        [12, padY + 5.8, 43],
        [12, padY + 5.8, 54],
      ],
      0.26,
      mats.pipeGreenProduct,
      mats.structuralDark
    )
  );

  // 3. Dual-Track Rail Loading Spur + Crushed Ballast + Timber Sleepers + Locomotive + 10 Tanker Railcars
  const railYard = new THREE.Group();
  const trackLen = 60.0;

  // Crushed stone rail ballast bed beneath both tracks
  const ballastBed = new THREE.Mesh(
    new THREE.BoxGeometry(trackLen + 2.0, 0.16, 17.5),
    mats.railBallast
  );
  ballastBed.position.set(11, 0.08, 95);
  railYard.add(ballastBed);

  // Instanced timber sleepers (ties) for both tracks
  const sleepersPerTrack = 56;
  const sleeperGeo = new THREE.BoxGeometry(0.28, 0.12, 2.35);
  const sleeperInst = new THREE.InstancedMesh(
    sleeperGeo,
    mats.timberSleeper,
    sleepersPerTrack * 2
  );
  let sIdx = 0;
  for (const tz of [90, 100]) {
    for (let i = 0; i < sleepersPerTrack; i++) {
      _dummy.position.set(-17.5 + i * 1.04, 0.16, tz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      sleeperInst.setMatrixAt(sIdx++, _dummy.matrix);
    }
  }
  sleeperInst.instanceMatrix.needsUpdate = true;
  sleeperInst.computeBoundingSphere();
  railYard.add(sleeperInst);

  const carWheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.22, 10);
  carWheelGeo.rotateX(Math.PI / 2);

  for (const tz of [90, 100]) {
    for (const rz of [-0.75, 0.75]) {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(trackLen, 0.18, 0.14),
        mats.pipeGalvanized
      );
      rail.position.set(11, 0.24, tz + rz);
      railYard.add(rail);
    }

    // Lead diesel-electric locomotive on northern track
    if (tz === 90) {
      const loco = createDieselLocomotive(mats);
      loco.position.set(-13.5, 0.16, tz);
      railYard.add(loco);
    }

    const startCar = tz === 90 ? 1 : 0;
    for (let c = startCar; c < 6; c++) {
      const cx = -12 + c * 9.2;
      const car = new THREE.Group();
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(8.2, 0.34, 2.42),
        mats.structuralDark
      );
      frame.position.y = 0.85;
      car.add(frame);

      const tankCyl = new THREE.Mesh(
        new THREE.CylinderGeometry(1.28, 1.28, 7.6, 18),
        mats.refractoryDark
      );
      tankCyl.rotation.z = Math.PI / 2;
      tankCyl.position.y = 2.35;
      car.add(tankCyl);

      // Dome hatch & end wheelsets
      const dome = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, 0.35, 10),
        mats.cladDark
      );
      dome.position.set(0, 3.72, 0);
      car.add(dome);

      for (const wx of [-3.1, -2.1, 2.1, 3.1]) {
        for (const wz of [-0.82, 0.82]) {
          const w = new THREE.Mesh(carWheelGeo, mats.structuralSteel);
          w.position.set(wx, 0.56, wz);
          car.add(w);
        }
      }

      car.position.set(cx, 0.16, tz);
      railYard.add(car);
    }
  }

  // Elevated Rail Loading Catwalk with safety handrails between the two tracks
  const catwalk = new THREE.Mesh(
    new THREE.BoxGeometry(52.0, 0.16, 2.3),
    mats.gratingSteel
  );
  catwalk.position.set(11, 4.25, 95);
  railYard.add(catwalk);
  for (const rz of [93.9, 96.1]) {
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(52.0, 0.07, 0.07),
      mats.safetyYellow
    );
    rail.position.set(11, 5.25, rz);
    railYard.add(rail);
  }
  for (const lx of [-13, 3, 19, 35]) {
    const col = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 4.25, 0.24),
      mats.structuralSteel
    );
    col.position.set(lx, 2.125, 95);
    railYard.add(col);
  }

  railYard.position.set(0, padY, 0);
  unit.add(railYard);

  enableShadows(unit, true, true);
  return unit;
}
