import * as THREE from 'three';
import type { RefineryMaterials } from '../../materials';
import { createVolumetricFlameMaterial } from '../../shaders';
import { createControlSignTexture } from '../../textures';
import {
  createCentrifugalPumpSkid,
  createContactAoDecal,
  createIndustrialPipe,
  createPickupTruckMesh,
  createSafetyLadder,
  enableShadows,
} from '../commonParts';

export interface SteamPlumeSeed {
  x: number;
  y: number;
  z: number;
  phase: number;
  speed: number;
  driftX: number;
  driftZ: number;
}

export interface EmberSeed {
  originX: number;
  originY: number;
  originZ: number;
  phase: number;
  speed: number;
  radius: number;
}

export interface UtilitiesAnimations {
  fanRotors: THREE.Object3D[];
  flareFlameGroups: THREE.Group[];
  flareMaterials: THREE.ShaderMaterial[];
  flareLights: THREE.PointLight[];
  steamPuffs: THREE.InstancedMesh;
  steamSeeds: SteamPlumeSeed[];
  embers: THREE.InstancedMesh;
  emberSeeds: EmberSeed[];
}

function createCoolingTower(
  mats: RefineryMaterials,
  fanRotors: THREE.Object3D[],
  steamOrigins: Array<{ x: number; y: number; z: number }>,
  worldX: number,
  worldY: number,
  worldZ: number
): THREE.Group {
  const ctGroup = new THREE.Group();
  const ctW = 24.0;
  const ctD = 10.6;
  const ctH = 7.4;

  ctGroup.add(createContactAoDecal(mats, ctW * 0.62, ctD * 0.72, 0.015));

  // Concrete basin curb + dark reflective cooling water surface inside
  const basin = new THREE.Mesh(
    new THREE.BoxGeometry(ctW + 1.8, 0.9, ctD + 1.8),
    mats.concreteCurb
  );
  basin.position.y = 0.45;
  ctGroup.add(basin);

  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(ctW + 1.0, ctD + 1.0),
    mats.waterBasin
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.92;
  ctGroup.add(water);

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(ctW, ctH, ctD),
    mats.corrugatedSteel
  );
  body.position.y = 1.05 + ctH * 0.5;
  body.userData.isShell = true;
  ctGroup.add(body);

  // Dark angled air-intake louvers
  const slatGeo = new THREE.BoxGeometry(ctW + 0.22, 0.18, ctD + 0.3);
  for (let ly = 1.75; ly <= 4.9; ly += 0.64) {
    const slat = new THREE.Mesh(slatGeo, mats.structuralDark);
    slat.position.y = ly;
    ctGroup.add(slat);
  }

  const topY = 1.05 + ctH;
  for (const rz of [-ctD * 0.49, ctD * 0.49]) {
    const r = new THREE.Mesh(
      new THREE.BoxGeometry(ctW, 0.08, 0.08),
      mats.safetyYellow
    );
    r.position.set(0, topY + 1.05, rz);
    ctGroup.add(r);
  }

  // Side access caged ladder climbing to fan deck
  const ctLadder = createSafetyLadder(mats, topY + 0.1, true);
  ctLadder.position.set(-ctW * 0.5 - 0.18, 0.9, ctD * 0.3);
  ctLadder.rotation.y = -Math.PI / 2;
  ctGroup.add(ctLadder);

  // Flared bellmouth fan stacks with spinning impellers
  const shroudGeo = new THREE.CylinderGeometry(2.25, 1.9, 2.2, 24, 1, true);
  const shroudMat = mats.tankGrey.clone();
  shroudMat.side = THREE.DoubleSide;
  const bladeGeo = new THREE.BoxGeometry(3.45, 0.09, 0.38);

  for (let i = 0; i < 4; i++) {
    const fx = -8.4 + i * 5.6;
    const shroud = new THREE.Mesh(shroudGeo, shroudMat);
    shroud.position.set(fx, topY + 1.1, 0);
    ctGroup.add(shroud);

    const lip = new THREE.Mesh(
      new THREE.TorusGeometry(2.25, 0.08, 6, 24),
      mats.structuralDark
    );
    lip.rotateX(Math.PI / 2);
    lip.position.set(fx, topY + 2.2, 0);
    ctGroup.add(lip);

    const rotor = new THREE.Group();
    rotor.position.set(fx, topY + 0.55, 0);
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.36, 0.38, 12),
      mats.structuralDark
    );
    rotor.add(hub);

    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(bladeGeo, mats.safetyYellow);
      blade.rotation.y = (b / 3) * Math.PI;
      blade.rotation.x = 0.22;
      rotor.add(blade);
    }
    rotor.rotation.y = i * 0.7;
    fanRotors.push(rotor);
    ctGroup.add(rotor);

    steamOrigins.push({
      x: worldX + fx,
      y: worldY + topY + 2.35,
      z: worldZ,
    });
  }

  // Hot water riser distribution headers
  ctGroup.add(
    createIndustrialPipe(
      [
        [-ctW * 0.5 - 1.5, 1.5, -ctD * 0.32],
        [-ctW * 0.5 - 1.5, topY - 0.5, -ctD * 0.32],
        [ctW * 0.45, topY - 0.5, -ctD * 0.32],
      ],
      0.38,
      mats.pipeGasBlue,
      mats.structuralDark
    )
  );

  ctGroup.position.set(worldX, worldY, worldZ);
  return ctGroup;
}

function createDerrickFlare(
  mats: RefineryMaterials,
  opts: {
    mastHeight: number;
    riserHeight: number;
    baseR: number;
    topR: number;
    flameScale: number;
    lightRange: number;
    seed: number;
  }
): {
  group: THREE.Group;
  flameGroup: THREE.Group;
  flameMat: THREE.ShaderMaterial;
  flameLight: THREE.PointLight;
} {
  const { mastHeight, riserHeight, baseR, topR, flameScale, lightRange, seed } = opts;
  const derrickGroup = new THREE.Group();
  const cornerAngles = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3];
  const legMat = mats.structuralSteel;

  derrickGroup.add(createContactAoDecal(mats, baseR * 1.9, baseR * 1.9, 0.015));

  // Concrete foundation mat
  const baseMat = new THREE.Mesh(
    new THREE.CylinderGeometry(baseR * 1.25, baseR * 1.38, 0.65, 6),
    mats.concreteCurb
  );
  baseMat.position.y = 0.325;
  derrickGroup.add(baseMat);

  for (const a of cornerAngles) {
    const p0 = new THREE.Vector3(Math.cos(a) * baseR, 0.6, Math.sin(a) * baseR);
    const p1 = new THREE.Vector3(Math.cos(a) * topR, mastHeight, Math.sin(a) * topR);
    const dir = new THREE.Vector3().subVectors(p1, p0);
    const len = dir.length();

    const legGeo = new THREE.CylinderGeometry(0.15, 0.25, len, 8);
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.copy(p0).addScaledVector(dir, 0.5);
    leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    derrickGroup.add(leg);
  }

  const bayCount = Math.round(mastHeight / 4.6);
  const bayH = (mastHeight - 0.6) / bayCount;
  for (let b = 0; b < bayCount; b++) {
    const y0 = 0.6 + b * bayH;
    const y1 = 0.6 + (b + 1) * bayH;
    const r0 = THREE.MathUtils.lerp(baseR, topR, b / bayCount);
    const r1 = THREE.MathUtils.lerp(baseR, topR, (b + 1) / bayCount);

    for (let c = 0; c < 3; c++) {
      const a0 = cornerAngles[c];
      const a1 = cornerAngles[(c + 1) % 3];

      const bA = new THREE.Vector3(Math.cos(a0) * r0, y0, Math.sin(a0) * r0);
      const bB = new THREE.Vector3(Math.cos(a1) * r0, y0, Math.sin(a1) * r0);
      const tB = new THREE.Vector3(Math.cos(a1) * r1, y1, Math.sin(a1) * r1);

      if (b > 0) {
        const gDir = new THREE.Vector3().subVectors(bB, bA);
        const gMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.07, 0.07, gDir.length(), 6),
          mats.structuralDark
        );
        gMesh.position.copy(bA).addScaledVector(gDir, 0.5);
        gMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), gDir.normalize());
        derrickGroup.add(gMesh);
      }

      const dDir = new THREE.Vector3().subVectors(tB, bA);
      const dMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, dDir.length(), 6),
        mats.structuralDark
      );
      dMesh.position.copy(bA).addScaledVector(dDir, 0.5);
      dMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dDir.normalize());
      derrickGroup.add(dMesh);
    }

    if (b === 3 || b === 6 || b === 9 || b === 11) {
      const plat = new THREE.Mesh(
        new THREE.CylinderGeometry(r1 * 1.18, r1 * 1.18, 0.14, 6),
        mats.gratingSteel
      );
      plat.position.y = y1;
      derrickGroup.add(plat);
    }
  }

  // Central flare gas riser with aviation stripes on upper section
  const lowerH = riserHeight * 0.68;
  const upperH = riserHeight - lowerH;
  const riserLower = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.54, lowerH, 16),
    mats.refractoryDark
  );
  riserLower.position.y = lowerH * 0.5;
  derrickGroup.add(riserLower);

  const riserUpper = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.46, upperH, 16),
    mats.aviationStripes
  );
  riserUpper.position.y = lowerH + upperH * 0.5;
  derrickGroup.add(riserUpper);

  // Pilot gas ignition lines running alongside riser
  for (const px of [-0.62, 0.62]) {
    const pilotLine = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, riserHeight, 6),
      mats.pipeCrudeAmber
    );
    pilotLine.position.set(px, riserHeight * 0.5, 0);
    derrickGroup.add(pilotLine);
  }

  const sealDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(1.02, 1.02, 3.4, 16),
    mats.cladDark
  );
  sealDrum.position.y = riserHeight - 4.8;
  derrickGroup.add(sealDrum);

  const flareTip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.48, 2.0, 16),
    mats.copperCoil
  );
  flareTip.position.y = riserHeight + 0.55;
  derrickGroup.add(flareTip);

  for (const a of [0, Math.PI]) {
    const bMesh = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), mats.beaconRed);
    bMesh.position.set(Math.cos(a) * (topR + 0.12), mastHeight + 0.2, Math.sin(a) * (topR + 0.12));
    derrickGroup.add(bMesh);
  }

  // GLSL Volumetric Turbulent Flame Plume (multi-shell crossed organic cone + inner core)
  const flameGroup = new THREE.Group();
  flameGroup.position.set(0, riserHeight + 1.35, 0);

  const flameMat = createVolumetricFlameMaterial(seed);

  const outerGeo = new THREE.CylinderGeometry(0.18 * flameScale, 1.25 * flameScale, 6.2 * flameScale, 20, 18, true);
  outerGeo.translate(0, 3.1 * flameScale, 0);
  const outerFlame = new THREE.Mesh(outerGeo, flameMat);
  outerFlame.userData.noShadow = true;
  flameGroup.add(outerFlame);

  const innerGeo = new THREE.CylinderGeometry(0.08 * flameScale, 0.72 * flameScale, 4.2 * flameScale, 16, 12, true);
  innerGeo.translate(0, 2.1 * flameScale, 0);
  const innerFlame = new THREE.Mesh(innerGeo, flameMat);
  innerFlame.rotation.y = Math.PI * 0.35;
  innerFlame.userData.noShadow = true;
  flameGroup.add(innerFlame);

  const flameLight = new THREE.PointLight(0xff7a29, 32, lightRange, 1.45);
  flameLight.position.set(0, 3.2 * flameScale, 0);
  flameGroup.add(flameLight);

  derrickGroup.add(flameGroup);
  return { group: derrickGroup, flameGroup, flameMat, flameLight };
}

/**
 * Builds UNIT-500: Expanded Utilities, Twin 4-Cell Cooling Towers with Textured Steam Plumes,
 * 69 kV Substation with Catenary Wires, Blast-Resistant Control Complex with Parking & Comms Mast,
 * and Twin 60m & 48m Derrick Flares with GLSL Volumetric Flame Shaders & Rising Embers.
 * Grounded at pad elevation Y = 0.28 inside X: [+54, +172], Z: [+18, +112].
 */
export function buildUtilitiesFlareUnit(mats: RefineryMaterials): {
  group: THREE.Group;
  animations: UtilitiesAnimations;
} {
  const unit = new THREE.Group();
  unit.name = 'utilities-flare';
  unit.userData.unitId = 'utilities-flare';
  const padY = 0.28;
  const fanRotors: THREE.Object3D[] = [];
  const steamOrigins: Array<{ x: number; y: number; z: number }> = [];
  const disposables: Array<THREE.Texture | THREE.Material> = [];

  // 1. Twin 4-Cell Cooling Towers (CT-501 & CT-502) + Circulation Pump Station
  unit.add(createCoolingTower(mats, fanRotors, steamOrigins, 76, padY, 38));
  unit.add(createCoolingTower(mats, fanRotors, steamOrigins, 76, padY, 58));

  for (const px of [68, 73, 78, 83]) {
    const p = createCentrifugalPumpSkid(mats);
    p.position.set(px, padY, 72);
    p.rotation.y = Math.PI / 2;
    unit.add(p);
  }

  // Soft fBM billboard steam plumes (6 clouds per fan stack = 48 total)
  const steamSeeds: SteamPlumeSeed[] = [];
  for (let i = 0; i < steamOrigins.length; i++) {
    const o = steamOrigins[i];
    for (let k = 0; k < 6; k++) {
      steamSeeds.push({
        x: o.x,
        y: o.y,
        z: o.z,
        phase: k / 6 + i * 0.17,
        speed: 0.18 + ((i + k) % 3) * 0.035,
        driftX: 2.0 + (i % 2) * 0.55,
        driftZ: -0.9 + ((k % 3) - 1) * 0.4,
      });
    }
  }
  const steamGeo = new THREE.PlaneGeometry(3.8, 3.8);
  const steamPuffs = new THREE.InstancedMesh(steamGeo, mats.steamPuff, steamSeeds.length);
  steamPuffs.frustumCulled = false;
  steamPuffs.userData.noShadow = true;
  steamPuffs.castShadow = false;
  steamPuffs.receiveShadow = false;
  unit.add(steamPuffs);

  // 2. Blast-Resistant Central Control Complex (CCB-501) at (114, padY, 34)
  const ctrlGroup = new THREE.Group();
  const cw = 22.0;
  const cd = 13.0;
  const ch = 5.6;

  ctrlGroup.add(createContactAoDecal(mats, cw * 0.65, cd * 0.72, 0.015));

  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(cw + 1.4, 0.5, cd + 1.4),
    mats.concreteCurb
  );
  plinth.position.y = 0.25;
  ctrlGroup.add(plinth);

  const hull = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, cd), mats.tankGrey);
  hull.position.y = 0.5 + ch * 0.5;
  ctrlGroup.add(hull);

  // Architectural roof parapet + overhanging concrete sunshade canopy
  const roofTrim = new THREE.Mesh(
    new THREE.BoxGeometry(cw + 0.6, 0.42, cd + 0.6),
    mats.structuralDark
  );
  roofTrim.position.y = 0.5 + ch + 0.2;
  ctrlGroup.add(roofTrim);

  const sunshade = new THREE.Mesh(
    new THREE.BoxGeometry(cw * 0.8, 0.24, 1.5),
    mats.concreteCurb
  );
  sunshade.position.set(0, 4.15, -cd * 0.5 - 0.65);
  ctrlGroup.add(sunshade);

  // Control building Persian signage fascia
  const ctrlSignTex = createControlSignTexture('اتاق کنترل مرکزی', 'CCR-501 · DCS & ESD');
  const ctrlSignMat = new THREE.MeshStandardMaterial({
    map: ctrlSignTex,
    emissiveMap: ctrlSignTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.45,
    roughness: 0.8,
  });
  disposables.push(ctrlSignTex, ctrlSignMat);
  const ctrlSign = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.65), ctrlSignMat);
  ctrlSign.position.set(0, 5.15, -cd * 0.5 - 0.06);
  ctrlSign.rotation.y = Math.PI;
  ctrlGroup.add(ctrlSign);

  // Recessed observation window wall + vertical aluminum mullions
  const windowBack = new THREE.Mesh(
    new THREE.BoxGeometry(cw * 0.74, 1.45, 0.12),
    mats.windowWarm
  );
  windowBack.position.set(0, 3.05, -cd * 0.5 - 0.02);
  ctrlGroup.add(windowBack);

  const windowGlass = new THREE.Mesh(
    new THREE.BoxGeometry(cw * 0.74, 1.45, 0.08),
    mats.controlGlass
  );
  windowGlass.position.set(0, 3.05, -cd * 0.5 - 0.09);
  ctrlGroup.add(windowGlass);

  for (let mx = -cw * 0.36; mx <= cw * 0.36; mx += 2.65) {
    const mullion = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 1.55, 0.18),
      mats.structuralDark
    );
    mullion.position.set(mx, 3.05, -cd * 0.5 - 0.09);
    ctrlGroup.add(mullion);
  }

  // Rooftop HVAC chillers + communications antenna mast & parabolic dish
  for (const hx of [-6.0, 0, 6.0]) {
    const hvac = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.25, 2.4), mats.cladMetal);
    hvac.position.set(hx, 0.5 + ch + 0.95, 0);
    ctrlGroup.add(hvac);
  }
  const mast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.16, 7.2, 8),
    mats.pipeGalvanized
  );
  mast.position.set(8.2, 0.5 + ch + 3.8, 3.8);
  ctrlGroup.add(mast);
  const mastBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), mats.beaconRed);
  mastBeacon.position.set(8.2, 0.5 + ch + 7.4, 3.8);
  ctrlGroup.add(mastBeacon);

  const dish = new THREE.Mesh(
    new THREE.SphereGeometry(1.1, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.45),
    mats.tankWhite
  );
  dish.rotation.x = Math.PI * 0.32;
  dish.position.set(-8.2, 0.5 + ch + 1.3, 3.4);
  ctrlGroup.add(dish);

  ctrlGroup.position.set(114, padY, 34);
  unit.add(ctrlGroup);

  // Marked service vehicle parking area beside control room (2 pickup trucks)
  for (const [vx, vz, col] of [
    [108, 22.8, 'white'],
    [114, 22.8, 'yellow'],
    [120, 22.8, 'white'],
  ] as [number, number, 'white' | 'yellow'][]) {
    const p = createPickupTruckMesh(mats, col);
    p.position.set(vx, padY, vz);
    p.rotation.y = Math.PI / 2;
    unit.add(p);
  }

  // 3. 69 kV Electrical Substation Yard (SUB-501) at (114, padY, 64)
  const subGroup = new THREE.Group();
  const switchGravel = new THREE.Mesh(
    new THREE.BoxGeometry(24.0, 0.08, 21.0),
    mats.railBallast
  );
  switchGravel.position.y = 0.04;
  subGroup.add(switchGravel);

  for (const tz of [-5.5, 5.5]) {
    for (const tx of [-5.5, 5.5]) {
      const xfmr = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 2.9, 2.5),
        mats.structuralSteel
      );
      xfmr.position.set(tx, 1.49, tz);
      subGroup.add(xfmr);

      for (let f = -1.1; f <= 1.1; f += 0.44) {
        const fin = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 2.1, 2.95),
          mats.structuralDark
        );
        fin.position.set(tx + f, 1.42, tz);
        subGroup.add(fin);
      }

      // Ceramic high-voltage porcelain bushings
      for (const bx of [-0.7, 0, 0.7]) {
        const bushing = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.18, 1.55, 10),
          mats.ceramicInsulator
        );
        bushing.position.set(tx + bx, 3.65, tz);
        subGroup.add(bushing);
      }
    }
  }

  for (const gx of [-10.5, 10.5]) {
    for (const gz of [-9.0, 9.0]) {
      const col = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 7.2, 0.32),
        mats.pipeGalvanized
      );
      col.position.set(gx, 3.6, gz);
      subGroup.add(col);
    }
  }
  for (const gz of [-9.0, 9.0]) {
    const busBeam = new THREE.Mesh(
      new THREE.BoxGeometry(21.6, 0.3, 0.3),
      mats.pipeGalvanized
    );
    busBeam.position.set(0, 7.1, gz);
    subGroup.add(busBeam);
  }
  // Overhead catenary transmission wires spanning substation gantry
  for (const wx of [-6.5, 0, 6.5]) {
    const sag = new THREE.CatmullRomCurve3([
      new THREE.Vector3(wx, 7.0, -9.0),
      new THREE.Vector3(wx, 6.15, 0),
      new THREE.Vector3(wx, 7.0, 9.0),
    ]);
    subGroup.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(sag, 14, 0.045, 5, false),
        mats.refractoryDark
      )
    );
  }
  subGroup.position.set(114, padY, 64);
  unit.add(subGroup);

  // 4. Twin Flare KO Drums + Twin Derrick Flare Stacks (FL-501 60m & FL-502 48m)
  const flareConfigs = [
    {
      koX: 136,
      flareX: 156,
      z: 94,
      mastHeight: 58.0,
      riserHeight: 60.0,
      baseR: 4.1,
      topR: 1.25,
      flameScale: 1.65,
      lightRange: 135,
      seed: 0.0,
    },
    {
      koX: 138,
      flareX: 156,
      z: 44,
      mastHeight: 46.0,
      riserHeight: 48.0,
      baseR: 3.4,
      topR: 1.1,
      flameScale: 1.32,
      lightRange: 105,
      seed: 2.7,
    },
  ];

  const flareFlameGroups: THREE.Group[] = [];
  const flareMaterials: THREE.ShaderMaterial[] = [];
  const flareLights: THREE.PointLight[] = [];
  const emberSeeds: EmberSeed[] = [];

  for (const fc of flareConfigs) {
    const koGroup = new THREE.Group();
    koGroup.add(createContactAoDecal(mats, 5.8, 2.8, 0.015));

    const koCylGeo = new THREE.CylinderGeometry(1.65, 1.65, 9.2, 22);
    koCylGeo.rotateZ(Math.PI / 2);
    const koBody = new THREE.Mesh(koCylGeo, mats.tankGrey);
    koBody.position.y = 2.55;
    koGroup.add(koBody);
    for (const sx of [-3.2, 3.2]) {
      const saddle = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 1.75, 2.4),
        mats.concreteCurb
      );
      saddle.position.set(sx, 0.875, 0);
      koGroup.add(saddle);
    }
    koGroup.position.set(fc.koX, padY, fc.z);
    unit.add(koGroup);

    // KO condensate pump skid
    const koPump = createCentrifugalPumpSkid(mats);
    koPump.position.set(fc.koX, padY, fc.z - 3.6);
    unit.add(koPump);

    unit.add(
      createIndustrialPipe(
        [
          [fc.koX + 4.6, padY + 2.55, fc.z],
          [fc.flareX - 3.0, padY + 2.55, fc.z],
          [fc.flareX, padY + 4.6, fc.z],
        ],
        0.46,
        mats.pipeGalvanized,
        mats.structuralDark
      )
    );

    const derrick = createDerrickFlare(mats, fc);
    derrick.group.position.set(fc.flareX, padY, fc.z);
    unit.add(derrick.group);
    flareFlameGroups.push(derrick.flameGroup);
    flareMaterials.push(derrick.flameMat);
    flareLights.push(derrick.flameLight);

    // Rising glowing ember sparks from each flare stack
    for (let e = 0; e < 14; e++) {
      emberSeeds.push({
        originX: fc.flareX,
        originY: padY + fc.riserHeight + 3.2 * fc.flameScale,
        originZ: fc.z,
        phase: e / 14 + fc.seed * 0.1,
        speed: 0.35 + (e % 4) * 0.08,
        radius: 1.2 + (e % 3) * 0.7,
      });
    }
  }

  const emberGeo = new THREE.OctahedronGeometry(0.18, 0);
  const embers = new THREE.InstancedMesh(emberGeo, mats.emberGlow, emberSeeds.length);
  embers.frustumCulled = false;
  embers.userData.noShadow = true;
  embers.castShadow = false;
  embers.receiveShadow = false;
  unit.add(embers);

  unit.userData.disposables = [...disposables, ...flareMaterials];

  enableShadows(unit, true, true);
  steamPuffs.castShadow = false;
  steamPuffs.receiveShadow = false;
  embers.castShadow = false;
  embers.receiveShadow = false;

  return {
    group: unit,
    animations: {
      fanRotors,
      flareFlameGroups,
      flareMaterials,
      flareLights,
      steamPuffs,
      steamSeeds,
      embers,
      emberSeeds,
    },
  };
}
