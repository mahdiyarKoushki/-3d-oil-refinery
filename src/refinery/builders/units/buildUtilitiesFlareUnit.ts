import * as THREE from 'three';
import type { RefineryMaterials } from '../../materials';
import { createIndustrialPipe, enableShadows } from '../commonParts';

export interface SteamPlumeSeed {
  x: number;
  y: number;
  z: number;
  phase: number;
  speed: number;
  driftX: number;
  driftZ: number;
}

export interface UtilitiesAnimations {
  fanRotors: THREE.Object3D[];
  flareFlameGroups: THREE.Group[];
  flareLights: THREE.PointLight[];
  steamPuffs: THREE.InstancedMesh;
  steamSeeds: SteamPlumeSeed[];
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

  const basin = new THREE.Mesh(
    new THREE.BoxGeometry(ctW + 1.4, 0.9, ctD + 1.4),
    mats.concreteCurb
  );
  basin.position.y = 0.45;
  ctGroup.add(basin);

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(ctW, ctH, ctD),
    mats.corrugatedSteel
  );
  body.position.y = 0.9 + ctH * 0.5;
  body.userData.isShell = true;
  ctGroup.add(body);

  const slatGeo = new THREE.BoxGeometry(ctW + 0.18, 0.18, ctD + 0.24);
  for (let ly = 1.7; ly <= 4.7; ly += 0.68) {
    const slat = new THREE.Mesh(slatGeo, mats.structuralDark);
    slat.position.y = ly;
    ctGroup.add(slat);
  }

  const topY = 0.9 + ctH;
  for (const rz of [-ctD * 0.49, ctD * 0.49]) {
    const r = new THREE.Mesh(
      new THREE.BoxGeometry(ctW, 0.08, 0.08),
      mats.safetyYellow
    );
    r.position.set(0, topY + 1.05, rz);
    ctGroup.add(r);
  }

  const shroudGeo = new THREE.CylinderGeometry(2.15, 1.85, 2.0, 20, 1, true);
  const shroudMat = mats.tankGrey.clone();
  shroudMat.side = THREE.DoubleSide;
  const bladeGeo = new THREE.BoxGeometry(3.45, 0.09, 0.38);

  for (let i = 0; i < 4; i++) {
    const fx = -8.4 + i * 5.6;
    const shroud = new THREE.Mesh(shroudGeo, shroudMat);
    shroud.position.set(fx, topY + 1.0, 0);
    ctGroup.add(shroud);

    const rotor = new THREE.Group();
    rotor.position.set(fx, topY + 0.5, 0);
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
      y: worldY + topY + 1.8,
      z: worldZ,
    });
  }

  ctGroup.add(
    createIndustrialPipe(
      [
        [-ctW * 0.5 - 1.5, 1.5, -ctD * 0.32],
        [-ctW * 0.5 - 1.5, topY - 0.5, -ctD * 0.32],
        [ctW * 0.45, topY - 0.5, -ctD * 0.32],
      ],
      0.36,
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
  }
): {
  group: THREE.Group;
  flameGroup: THREE.Group;
  flameLight: THREE.PointLight;
} {
  const { mastHeight, riserHeight, baseR, topR, flameScale, lightRange } = opts;
  const derrickGroup = new THREE.Group();
  const cornerAngles = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3];
  const legMat = mats.structuralSteel;

  for (const a of cornerAngles) {
    const p0 = new THREE.Vector3(Math.cos(a) * baseR, 0, Math.sin(a) * baseR);
    const p1 = new THREE.Vector3(Math.cos(a) * topR, mastHeight, Math.sin(a) * topR);
    const dir = new THREE.Vector3().subVectors(p1, p0);
    const len = dir.length();

    const legGeo = new THREE.CylinderGeometry(0.15, 0.24, len, 8);
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.copy(p0).addScaledVector(dir, 0.5);
    leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    derrickGroup.add(leg);
  }

  const bayCount = Math.round(mastHeight / 4.6);
  const bayH = mastHeight / bayCount;
  for (let b = 0; b < bayCount; b++) {
    const y0 = b * bayH;
    const y1 = (b + 1) * bayH;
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
        new THREE.CylinderGeometry(r1 * 1.15, r1 * 1.15, 0.16, 6),
        mats.gratingSteel
      );
      plat.position.y = y1;
      derrickGroup.add(plat);
    }
  }

  const riser = new THREE.Mesh(
    new THREE.CylinderGeometry(0.44, 0.52, riserHeight, 16),
    mats.refractoryDark
  );
  riser.position.y = riserHeight * 0.5;
  derrickGroup.add(riser);

  const sealDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(1.0, 1.0, 3.4, 16),
    mats.cladDark
  );
  sealDrum.position.y = riserHeight - 4.8;
  derrickGroup.add(sealDrum);

  const flareTip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.46, 1.9, 16),
    mats.copperCoil
  );
  flareTip.position.y = riserHeight + 0.5;
  derrickGroup.add(flareTip);

  for (const a of [0, Math.PI]) {
    const bMesh = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), mats.beaconRed);
    bMesh.position.set(Math.cos(a) * (topR + 0.1), mastHeight + 0.2, Math.sin(a) * (topR + 0.1));
    derrickGroup.add(bMesh);
  }

  const flameGroup = new THREE.Group();
  flameGroup.position.set(0, riserHeight + 1.4, 0);

  const outerFlame = new THREE.Mesh(
    new THREE.ConeGeometry(1.25 * flameScale, 4.6 * flameScale, 12),
    new THREE.MeshBasicMaterial({
      color: 0xff6b1a,
      transparent: true,
      opacity: 0.88,
    })
  );
  outerFlame.position.y = 2.2 * flameScale;
  outerFlame.castShadow = false;
  flameGroup.add(outerFlame);

  const innerFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.64 * flameScale, 2.8 * flameScale, 10),
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.96,
    })
  );
  innerFlame.position.y = 1.35 * flameScale;
  innerFlame.castShadow = false;
  flameGroup.add(innerFlame);

  const glowHalo = new THREE.Mesh(
    new THREE.SphereGeometry(1.9 * flameScale, 12, 10),
    new THREE.MeshBasicMaterial({
      color: 0xff8c24,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    })
  );
  glowHalo.position.y = 2.0 * flameScale;
  glowHalo.castShadow = false;
  flameGroup.add(glowHalo);

  const flameLight = new THREE.PointLight(0xff7a29, 26, lightRange, 1.5);
  flameLight.position.set(0, 2.5 * flameScale, 0);
  flameGroup.add(flameLight);

  derrickGroup.add(flameGroup);
  return { group: derrickGroup, flameGroup, flameLight };
}

/**
 * Builds UNIT-500: Expanded Utilities, Twin 4-Cell Cooling Towers with Rising Steam Plumes,
 * 69 kV Substation, Blast-Resistant Control Complex, and Twin 60m & 48m Derrick Flares.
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

  // 1. Twin 4-Cell Cooling Towers (CT-501 & CT-502)
  unit.add(createCoolingTower(mats, fanRotors, steamOrigins, 76, padY, 38));
  unit.add(createCoolingTower(mats, fanRotors, steamOrigins, 76, padY, 58));

  // Animated steam plumes (5 soft vapor spheres per fan shroud = 40 total instances)
  const steamSeeds: SteamPlumeSeed[] = [];
  for (let i = 0; i < steamOrigins.length; i++) {
    const o = steamOrigins[i];
    for (let k = 0; k < 5; k++) {
      steamSeeds.push({
        x: o.x,
        y: o.y,
        z: o.z,
        phase: k / 5 + i * 0.13,
        speed: 0.24 + ((i + k) % 3) * 0.04,
        driftX: 1.6 + ((i % 2) * 0.5),
        driftZ: -0.9 + ((k % 3) - 1) * 0.35,
      });
    }
  }
  const steamGeo = new THREE.IcosahedronGeometry(1.45, 1);
  const steamMat = new THREE.MeshBasicMaterial({
    color: 0xf1f5f9,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const steamPuffs = new THREE.InstancedMesh(steamGeo, steamMat, steamSeeds.length);
  steamPuffs.frustumCulled = false;
  steamPuffs.castShadow = false;
  steamPuffs.receiveShadow = false;
  unit.add(steamPuffs);

  // 2. Blast-Resistant Central Control Complex (CCB-501) at (114, padY, 34)
  const ctrlGroup = new THREE.Group();
  const cw = 22.0;
  const cd = 13.0;
  const ch = 5.4;

  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(cw + 1.0, 0.45, cd + 1.0),
    mats.concreteCurb
  );
  plinth.position.y = 0.225;
  ctrlGroup.add(plinth);

  const hull = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, cd), mats.tankGrey);
  hull.position.y = 0.45 + ch * 0.5;
  ctrlGroup.add(hull);

  const roofTrim = new THREE.Mesh(
    new THREE.BoxGeometry(cw + 0.4, 0.38, cd + 0.4),
    mats.structuralDark
  );
  roofTrim.position.y = 0.45 + ch + 0.18;
  ctrlGroup.add(roofTrim);

  const windowBack = new THREE.Mesh(
    new THREE.BoxGeometry(cw * 0.72, 1.35, 0.12),
    mats.windowWarm
  );
  windowBack.position.set(0, 3.0, -cd * 0.5 - 0.02);
  ctrlGroup.add(windowBack);

  const windowGlass = new THREE.Mesh(
    new THREE.BoxGeometry(cw * 0.72, 1.35, 0.08),
    mats.controlGlass
  );
  windowGlass.position.set(0, 3.0, -cd * 0.5 - 0.09);
  ctrlGroup.add(windowGlass);

  for (const hx of [-6.0, 0, 6.0]) {
    const hvac = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.2, 2.4), mats.cladMetal);
    hvac.position.set(hx, 0.45 + ch + 0.9, 0);
    ctrlGroup.add(hvac);
  }
  ctrlGroup.position.set(114, padY, 34);
  unit.add(ctrlGroup);

  // 3. 69 kV Electrical Substation Yard (SUB-501) at (114, padY, 64)
  const subGroup = new THREE.Group();
  for (const tz of [-5.5, 5.5]) {
    for (const tx of [-5.5, 5.5]) {
      const xfmr = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 2.9, 2.5),
        mats.structuralSteel
      );
      xfmr.position.set(tx, 1.45, tz);
      subGroup.add(xfmr);

      for (let f = -1.1; f <= 1.1; f += 0.44) {
        const fin = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 2.1, 2.9),
          mats.structuralDark
        );
        fin.position.set(tx + f, 1.4, tz);
        subGroup.add(fin);
      }

      for (const bx of [-0.7, 0, 0.7]) {
        const bushing = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.16, 1.35, 10),
          mats.tankWhite
        );
        bushing.position.set(tx + bx, 3.5, tz);
        subGroup.add(bushing);
      }
    }
  }

  for (const gx of [-10.5, 10.5]) {
    for (const gz of [-9.0, 9.0]) {
      const col = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 6.6, 0.3),
        mats.pipeGalvanized
      );
      col.position.set(gx, 3.3, gz);
      subGroup.add(col);
    }
  }
  for (const gz of [-9.0, 9.0]) {
    const busBeam = new THREE.Mesh(
      new THREE.BoxGeometry(21.6, 0.28, 0.28),
      mats.pipeGalvanized
    );
    busBeam.position.set(0, 6.5, gz);
    subGroup.add(busBeam);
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
      flameScale: 1.55,
      lightRange: 125,
    },
    {
      koX: 138,
      flareX: 156,
      z: 44,
      mastHeight: 46.0,
      riserHeight: 48.0,
      baseR: 3.4,
      topR: 1.1,
      flameScale: 1.22,
      lightRange: 95,
    },
  ];

  const flareFlameGroups: THREE.Group[] = [];
  const flareLights: THREE.PointLight[] = [];

  for (const fc of flareConfigs) {
    const koGroup = new THREE.Group();
    const koCylGeo = new THREE.CylinderGeometry(1.65, 1.65, 9.2, 20);
    koCylGeo.rotateZ(Math.PI / 2);
    const koBody = new THREE.Mesh(koCylGeo, mats.tankGrey);
    koBody.position.y = 2.55;
    koGroup.add(koBody);
    for (const sx of [-3.2, 3.2]) {
      const saddle = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 1.75, 2.4),
        mats.concreteCurb
      );
      saddle.position.set(sx, 0.875, 0);
      koGroup.add(saddle);
    }
    koGroup.position.set(fc.koX, padY, fc.z);
    unit.add(koGroup);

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
    flareLights.push(derrick.flameLight);
  }

  enableShadows(unit, true, true);
  // Ensure flames and steam don't cast shadows
  for (const fg of flareFlameGroups) {
    fg.traverse((c) => {
      c.castShadow = false;
    });
  }
  steamPuffs.castShadow = false;
  steamPuffs.receiveShadow = false;

  return {
    group: unit,
    animations: {
      fanRotors,
      flareFlameGroups,
      flareLights,
      steamPuffs,
      steamSeeds,
    },
  };
}
