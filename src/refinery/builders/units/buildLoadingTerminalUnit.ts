import * as THREE from 'three';
import type { RefineryMaterials } from '../../materials';
import { enableShadows } from '../commonParts';

/**
 * Reusable detailed multi-part refinery tanker truck (cab + chassis + cylindrical tank + wheels).
 */
export function createTankerTruckMesh(mats: RefineryMaterials): THREE.Group {
  const truck = new THREE.Group();

  // Chassis rails
  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 0.35, 2.2),
    mats.structuralDark
  );
  chassis.position.y = 0.72;
  truck.add(chassis);

  // Tractor cab + windshield
  const cab = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 2.35, 2.35),
    mats.safetyYellow
  );
  cab.position.set(3.4, 2.05, 0);
  truck.add(cab);

  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.95, 2.0),
    mats.controlGlass
  );
  windshield.position.set(4.71, 2.35, 0);
  truck.add(windshield);

  // Cylindrical aluminum/white product tanker trailer
  const tankGeo = new THREE.CylinderGeometry(1.18, 1.18, 6.4, 18);
  tankGeo.rotateZ(Math.PI / 2);
  const tank = new THREE.Mesh(tankGeo, mats.tankWhite);
  tank.position.set(-1.35, 2.15, 0);
  truck.add(tank);

  // Tank safety domes
  for (const dx of [-3.0, -1.35, 0.3]) {
    const dome = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.3, 0.25, 10),
      mats.cladDark
    );
    dome.position.set(dx, 3.35, 0);
    truck.add(dome);
  }

  // 6 Wheels (3 axles)
  const wheelGeo = new THREE.CylinderGeometry(0.52, 0.52, 0.36, 12);
  wheelGeo.rotateX(Math.PI / 2);
  for (const wx of [-3.8, -2.5, 3.5]) {
    for (const wz of [-1.1, 1.1]) {
      const wheel = new THREE.Mesh(wheelGeo, mats.refractoryDark);
      wheel.position.set(wx, 0.52, wz);
      truck.add(wheel);
    }
  }

  return truck;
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

  // 1. Dispatch Weighbridge & Control Office (WB-801) at (-8, padY, 27)
  const office = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(14.0, 4.2, 8.5),
    mats.tankGrey
  );
  body.position.y = 2.1;
  office.add(body);
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(14.6, 0.35, 9.1),
    mats.structuralDark
  );
  roof.position.y = 4.35;
  office.add(roof);
  const win = new THREE.Mesh(
    new THREE.BoxGeometry(9.2, 1.2, 0.12),
    mats.windowWarm
  );
  win.position.set(0, 2.5, 4.3);
  office.add(win);
  office.position.set(-7, padY, 27);
  unit.add(office);

  // 2. Six-Bay Tanker Loading Gantry (LD-801) at (12, padY, 54)
  const gantry = new THREE.Group();
  const gw = 38.0;
  const gd = 22.0;
  const gh = 6.8;

  // Steel support columns
  const colGeo = new THREE.BoxGeometry(0.35, gh, 0.35);
  for (const cx of [-gw * 0.45, -gw * 0.15, gw * 0.15, gw * 0.45]) {
    for (const cz of [-gd * 0.42, 0, gd * 0.42]) {
      const col = new THREE.Mesh(colGeo, mats.structuralSteel);
      col.position.set(cx, gh * 0.5, cz);
      gantry.add(col);
    }
  }

  // Corrugated steel canopy roof
  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(gw + 2.0, 0.45, gd + 2.0),
    mats.corrugatedSteel
  );
  canopy.position.y = gh + 0.2;
  gantry.add(canopy);

  // Loading islands + parked tanker trucks inside bays
  for (const iz of [-6.0, 0, 6.0]) {
    const island = new THREE.Mesh(
      new THREE.BoxGeometry(gw - 4, 0.35, 1.8),
      mats.safetyYellow
    );
    island.position.set(0, 0.175, iz);
    gantry.add(island);
  }

  // Two parked tanker trucks actively loading
  const parked1 = createTankerTruckMesh(mats);
  parked1.position.set(-4, 0, -3.0);
  gantry.add(parked1);

  const parked2 = createTankerTruckMesh(mats);
  parked2.position.set(6, 0, 3.0);
  gantry.add(parked2);

  gantry.position.set(12, padY, 54);
  unit.add(gantry);

  // 3. Dual-Track Rail Loading Spur + 12 Tanker Railcars (RL-801) along Z = 90 & 101
  const railYard = new THREE.Group();
  const trackLen = 58.0;

  for (const tz of [90, 100]) {
    // Twin steel rails
    for (const rz of [-0.75, 0.75]) {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(trackLen, 0.16, 0.14),
        mats.pipeGalvanized
      );
      rail.position.set(11, 0.16, tz + rz);
      railYard.add(rail);
    }

    // 6 Tanker railcars coupled per track
    for (let c = 0; c < 6; c++) {
      const cx = -12 + c * 9.2;
      const car = new THREE.Group();
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(8.2, 0.35, 2.4),
        mats.structuralDark
      );
      frame.position.y = 0.75;
      car.add(frame);

      const tankCyl = new THREE.Mesh(
        new THREE.CylinderGeometry(1.28, 1.28, 7.6, 16),
        mats.refractoryDark
      );
      tankCyl.rotation.z = Math.PI / 2;
      tankCyl.position.y = 2.25;
      car.add(tankCyl);

      car.position.set(cx, 0, tz);
      railYard.add(car);
    }
  }

  // Elevated Rail Loading Catwalk between the two tracks
  const catwalk = new THREE.Mesh(
    new THREE.BoxGeometry(52.0, 0.25, 2.2),
    mats.gratingSteel
  );
  catwalk.position.set(11, 4.1, 95);
  railYard.add(catwalk);

  railYard.position.set(0, padY, 0);
  unit.add(railYard);

  enableShadows(unit, true, true);
  return unit;
}
