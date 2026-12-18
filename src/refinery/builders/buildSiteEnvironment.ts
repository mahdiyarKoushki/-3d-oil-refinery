import * as THREE from 'three';
import { buildOrthogonalPipeCurve } from '../geometryMath';
import type { RefineryMaterials } from '../materials';
import {
  createIndustrialPipe,
  createPipeRackBent,
  enableShadows,
} from './commonParts';
import { buildPersonnel, type PersonnelSystem } from './buildPersonnel';
import { createTankerTruckMesh } from './units/buildLoadingTerminalUnit';

const _dummy = new THREE.Object3D();

export interface MovingTankerTrack {
  mesh: THREE.Group;
  phase: number;
  speed: number;
}

export interface SiteGroups {
  pipesGroup: THREE.Group;
  siteGroup: THREE.Group;
  nightLights: THREE.PointLight[];
  truckLoopCurve: THREE.CurvePath<THREE.Vector3>;
  movingTrucks: MovingTankerTrack[];
  personnel: PersonnelSystem;
  signMaterial: THREE.MeshStandardMaterial;
  disposeExtra: () => void;
}

/**
 * Draws the high-contrast Persian & bilingual signboard for Aftab Oil Refinery (پالایشگاه نفت آفتاب).
 * Re-invoked once Vazirmatn finishes loading so Persian typography renders cleanly.
 */
function paintEntranceSignCanvas(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;

  // Deep brushed-navy backdrop
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#091322');
  bg.addColorStop(0.5, '#102036');
  bg.addColorStop(1, '#091322');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Outer & inner amber metallic frame
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  // Golden rising sun emblem ("آفتاب") on both flanks
  for (const cx of [118, w - 118]) {
    const cy = h * 0.5;
    ctx.save();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 4;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 34, cy + Math.sin(a) * 34);
      ctx.lineTo(cx + Math.cos(a) * 52, cy + Math.sin(a) * 52);
      ctx.stroke();
    }
    const sunGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 30);
    sunGrad.addColorStop(0, '#fef08a');
    sunGrad.addColorStop(1, '#d97706');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 27, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Primary Persian Title: پالایشگاه نفت آفتاب
  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(245, 158, 11, 0.4)';
  ctx.shadowBlur = 6;
  ctx.font = '800 84px "Vazirmatn", Tahoma, sans-serif';
  ctx.fillText('پالایشگاه نفت آفتاب', w * 0.5, h * 0.41);

  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fbbf24';
  ctx.font = '700 32px "Vazirmatn", Tahoma, sans-serif';
  ctx.fillText('AFTAB OIL REFINERY · مجتمع پالایش و فرآوری ۳۰۵٬۰۰۰ بشکه/روز', w * 0.5, h * 0.77);
  ctx.restore();
}

function buildEntranceGatehouse(
  mats: RefineryMaterials,
  nightLights: THREE.PointLight[]
): {
  group: THREE.Group;
  signMaterial: THREE.MeshStandardMaterial;
  signTexture: THREE.CanvasTexture;
} {
  const gate = new THREE.Group();
  gate.name = 'aftab-entrance-gate';

  // Gate spans X: [-35, -17] at Z = 127.5 (opening in south perimeter fence)
  const gateX = -26;
  const gateZ = 127.5;

  // Monumental Steel Portal Pillars
  for (const px of [-9.2, 9.2]) {
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 1.4, 2.2),
      mats.concreteCurb
    );
    base.position.set(px, 0.7, 0);
    gate.add(base);

    const col = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 9.4, 1.5),
      mats.structuralDark
    );
    col.position.set(px, 4.7, 0);
    gate.add(col);

    // Amber architectural accent stripe on columns
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(1.56, 0.35, 1.56),
      mats.safetyYellow
    );
    stripe.position.set(px, 6.3, 0);
    gate.add(stripe);
  }

  // Overhead Portal Fascia Beam carrying the Illuminated Signboard
  const fascia = new THREE.Mesh(
    new THREE.BoxGeometry(20.6, 3.3, 1.4),
    mats.structuralDark
  );
  fascia.position.set(0, 8.3, 0);
  gate.add(fascia);

  const capTrim = new THREE.Mesh(
    new THREE.BoxGeometry(21.0, 0.28, 1.65),
    mats.safetyYellow
  );
  capTrim.position.set(0, 10.05, 0);
  gate.add(capTrim);

  // Canvas2D Illuminated Persian Signboard Texture
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 280;
  paintEntranceSignCanvas(canvas);

  const signTexture = new THREE.CanvasTexture(canvas);
  signTexture.colorSpace = THREE.SRGBColorSpace;
  signTexture.anisotropy = 4;

  // Redraw automatically once Vazirmatn finishes loading from Google Fonts
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    document.fonts.ready.then(() => {
      paintEntranceSignCanvas(canvas);
      signTexture.needsUpdate = true;
    });
  }

  const signMaterial = new THREE.MeshStandardMaterial({
    map: signTexture,
    emissiveMap: signTexture,
    emissive: 0xffffff,
    emissiveIntensity: 0.98,
    roughness: 0.95,
    metalness: 0.0,
  });

  const signGeo = new THREE.PlaneGeometry(18.8, 2.85);
  const frontSign = new THREE.Mesh(signGeo, signMaterial);
  frontSign.position.set(0, 8.3, 0.72);
  gate.add(frontSign);

  const backSign = new THREE.Mesh(signGeo, signMaterial);
  backSign.position.set(0, 8.3, -0.72);
  backSign.rotation.y = Math.PI;
  gate.add(backSign);

  // Central Security Guardhouse Booth & Median Island
  const median = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.25, 8.2),
    mats.concreteCurb
  );
  median.position.set(0, 0.125, 0);
  gate.add(median);

  const booth = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 3.2, 4.4),
    mats.tankGrey
  );
  booth.position.set(0, 1.85, 0);
  gate.add(booth);

  const boothRoof = new THREE.Mesh(
    new THREE.BoxGeometry(2.9, 0.25, 5.0),
    mats.structuralDark
  );
  boothRoof.position.set(0, 3.55, 0);
  gate.add(boothRoof);

  const boothWindow = new THREE.Mesh(
    new THREE.BoxGeometry(2.48, 1.15, 2.8),
    mats.windowWarm
  );
  boothWindow.position.set(0, 2.15, 0);
  gate.add(boothWindow);

  // Entry & Exit Barrier Boom Gates
  for (const bx of [-4.6, 4.6]) {
    const pedestal = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 1.15, 0.45),
      mats.safetyYellow
    );
    pedestal.position.set(bx < 0 ? -1.7 : 1.7, 0.58, 0);
    gate.add(pedestal);

    const boom = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 0.12, 0.12),
      mats.pipeFireRed
    );
    boom.position.set(bx, 1.05, 0);
    gate.add(boom);
  }

  // Dedicated Warm Gatehouse Portal Lighting (positioned away from signboard face to avoid glare)
  for (const lx of [-5.8, 5.8]) {
    const gateLight = new THREE.PointLight(0xfde68a, 0, 26, 1.5);
    gateLight.position.set(lx, 3.8, 4.6);
    gateLight.userData.nightIntensity = 52;
    gate.add(gateLight);
    nightLights.push(gateLight);
  }

  gate.position.set(gateX, 0, gateZ);
  enableShadows(gate, true, true);
  frontSign.castShadow = false;
  backSign.castShadow = false;

  return { group: gate, signMaterial, signTexture };
}

/**
 * Builds the expanded 380m × 260m Aftab Oil Refinery environmental foundation:
 * - Horizon-extending terrain ground plane (2400m × 2400m at Y = 0)
 * - 8 raised engineered concrete & gravel pads
 * - Full asphalt boulevard & perimeter ring road network + Entrance Spur
 * - Main Entrance Archway with Illuminated "پالایشگاه نفت آفتاب" Signboard
 * - 340m East-West & North-South multi-tier steel Pipe Racks + color-coded pipelines
 * - Perimeter security fence (InstancedMesh) cleanly opened at the Main Gate
 * - 12 high-mast area floodlights for Night Shift
 * - 3 active tanker trucks driving along the paved refinery ring road
 * - 18 articulated walking & working refinery personnel
 */
export function buildSiteEnvironment(mats: RefineryMaterials): SiteGroups {
  const siteGroup = new THREE.Group();
  siteGroup.name = 'site-environment';

  const pipesGroup = new THREE.Group();
  pipesGroup.name = 'pipe-racks';

  const nightLights: THREE.PointLight[] = [];

  // 1. Continuous Ground Terrain extending into horizon fog (Y = 0)
  const terrainGeo = new THREE.PlaneGeometry(2400, 2400);
  terrainGeo.rotateX(-Math.PI / 2);
  const terrain = new THREE.Mesh(terrainGeo, mats.terrainGround);
  terrain.receiveShadow = true;
  siteGroup.add(terrain);

  // 2. All 8 Engineered Unit Pads
  const padSpecs: Array<{
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    topY: number;
    mat: THREE.Material;
  }> = [
    { minX: -168, maxX: -94, minZ: -102, maxZ: -16, topY: 0.28, mat: mats.concretePad },
    { minX: -82, maxX: -26, minZ: -98, maxZ: -16, topY: 0.28, mat: mats.concretePad },
    { minX: -14, maxX: 46, minZ: -98, maxZ: -16, topY: 0.28, mat: mats.concretePad },
    { minX: 58, maxX: 112, minZ: -98, maxZ: -16, topY: 0.28, mat: mats.concretePad },
    { minX: 124, maxX: 172, minZ: -98, maxZ: -16, topY: 0.28, mat: mats.concretePad },
    { minX: -172, maxX: -32, minZ: 18, maxZ: 112, topY: 0.14, mat: mats.gravelBed },
    { minX: -20, maxX: 42, minZ: 18, maxZ: 112, topY: 0.25, mat: mats.concretePad },
    { minX: 54, maxX: 172, minZ: 18, maxZ: 112, topY: 0.28, mat: mats.concretePad },
  ];

  for (const p of padSpecs) {
    const w = p.maxX - p.minX;
    const d = p.maxZ - p.minZ;
    const cx = (p.minX + p.maxX) * 0.5;
    const cz = (p.minZ + p.maxZ) * 0.5;

    const pad = new THREE.Mesh(new THREE.BoxGeometry(w, p.topY, d), p.mat);
    pad.position.set(cx, p.topY * 0.5, cz);
    pad.receiveShadow = true;
    siteGroup.add(pad);
  }

  // 3. Paved Asphalt Boulevard & Cross-Street Network (Y = 0.04)
  const addRoad = (x: number, z: number, len: number, width: number, alongZ = false) => {
    const road = new THREE.Mesh(
      new THREE.BoxGeometry(len, 0.08, width),
      mats.asphaltRoad
    );
    road.position.set(x, 0.04, z);
    if (alongZ) {
      road.rotation.y = Math.PI / 2;
    }
    road.receiveShadow = true;
    siteGroup.add(road);
  };

  addRoad(0, -8.5, 364, 5.0, false);
  addRoad(0, 10.5, 364, 5.0, false);
  addRoad(0, -108.5, 364, 5.0, false);
  addRoad(0, 119.5, 364, 5.0, false);
  addRoad(-179.5, 5.5, 233, 5.0, true);
  addRoad(179.5, 5.5, 233, 5.0, true);
  for (const cx of [-88, -20, 52, 118]) {
    addRoad(cx, -57, 96, 4.5, true);
  }
  for (const cx of [-26, 48]) {
    addRoad(cx, 65, 104, 4.5, true);
  }
  // Main Aftab Refinery Entrance Approach Road extending south from Z = 119.5 to Z = 160
  addRoad(-26, 139, 42, 14.0, true);

  // 4. Perimeter Security Fence (opened cleanly around Gatehouse X: [-36, -16] at Z = 126)
  const fencePosts: [number, number][] = [];
  for (let x = -186; x <= 186; x += 8) {
    fencePosts.push([x, -116]);
    if (x < -36 || x > -16) {
      fencePosts.push([x, 126]);
    }
  }
  for (let z = -108; z <= 118; z += 8) {
    fencePosts.push([-186, z], [186, z]);
  }
  const postGeo = new THREE.CylinderGeometry(0.07, 0.07, 2.5, 6);
  const postInst = new THREE.InstancedMesh(postGeo, mats.pipeGalvanized, fencePosts.length);
  fencePosts.forEach(([fx, fz], idx) => {
    _dummy.position.set(fx, 1.25, fz);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    postInst.setMatrixAt(idx, _dummy.matrix);
  });
  postInst.instanceMatrix.needsUpdate = true;
  postInst.computeBoundingSphere();
  siteGroup.add(postInst);

  // North perimeter top rail
  const northRail = new THREE.Mesh(
    new THREE.BoxGeometry(372, 0.08, 0.08),
    mats.pipeGalvanized
  );
  northRail.position.set(0, 2.35, -116);
  siteGroup.add(northRail);

  // South perimeter top rails split left & right of the Main Entrance Gatehouse
  const southRailLeft = new THREE.Mesh(
    new THREE.BoxGeometry(150, 0.08, 0.08),
    mats.pipeGalvanized
  );
  southRailLeft.position.set(-111, 2.35, 126);
  siteGroup.add(southRailLeft);

  const southRailRight = new THREE.Mesh(
    new THREE.BoxGeometry(202, 0.08, 0.08),
    mats.pipeGalvanized
  );
  southRailRight.position.set(85, 2.35, 126);
  siteGroup.add(southRailRight);

  for (const rx of [-186, 186]) {
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.08, 242),
      mats.pipeGalvanized
    );
    rail.position.set(rx, 2.35, 5);
    siteGroup.add(rail);
  }

  // 5. Aftab Oil Refinery Main Entrance Gatehouse & Illuminated Signboard
  const entrance = buildEntranceGatehouse(mats, nightLights);
  siteGroup.add(entrance.group);

  // 6. High-Mast Area Floodlight Poles across boulevards
  const lightPoles: [number, number][] = [
    [-142, -12],
    [-68, -12],
    [-4, -12],
    [66, -12],
    [136, -12],
    [-142, 14.5],
    [-78, 14.5],
    [10, 14.5],
    [78, 14.5],
    [146, 14.5],
    [12, 114],
    [118, 114],
  ];
  for (const [lx, lz] of lightPoles) {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.2, 18.0, 8),
      mats.structuralSteel
    );
    pole.position.set(lx, 9.0, lz);
    siteGroup.add(pole);

    const head = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.28, 0.72),
      mats.floodLamp
    );
    head.position.set(lx, 18.0, lz);
    siteGroup.add(head);

    const ptLight = new THREE.PointLight(0xfde68a, 0, 82, 1.4);
    ptLight.position.set(lx, 17.4, lz);
    siteGroup.add(ptLight);
    nightLights.push(ptLight);
  }

  // 7. Active Tanker Trucks Driving Continuously on the Asphalt Ring Road
  const truckLoopCurve = buildOrthogonalPipeCurve(
    [
      [-179.5, 0.08, 119.5],
      [179.5, 0.08, 119.5],
      [179.5, 0.08, -8.5],
      [-179.5, 0.08, -8.5],
      [-179.5, 0.08, 119.5],
    ],
    4.5
  );

  const movingTrucks: MovingTankerTrack[] = [0.08, 0.42, 0.76].map((phase, idx) => {
    const truck = createTankerTruckMesh(mats);
    truck.name = `active-tanker-${idx + 1}`;
    enableShadows(truck, true, true);
    siteGroup.add(truck);
    return {
      mesh: truck,
      phase,
      speed: 0.015 + idx * 0.002,
    };
  });

  // 8. Active Refinery Personnel (18 Engineers & Operators walking and inspecting)
  const personnel = buildPersonnel();
  siteGroup.add(personnel.group);

  // ---------------------------------------------------------------------------
  // 9. 340m East-West & North-South Multi-Tier Steel Pipe Rack Spine
  // ---------------------------------------------------------------------------
  const rackTiers = [5.0, 6.8, 8.6];

  for (let x = -168; x <= 168; x += 7.0) {
    const bent = createPipeRackBent(mats, 6.0, rackTiers);
    bent.position.set(x, 0, 0.8);
    pipesGroup.add(bent);
  }

  for (let z = 6; z <= 22; z += 5.0) {
    const bent = createPipeRackBent(mats, 4.4, [5.0, 6.8]);
    bent.rotation.y = Math.PI / 2;
    bent.position.set(-88, 0, z);
    pipesGroup.add(bent);
  }

  for (let z = 6; z <= 32; z += 5.2) {
    const bent = createPipeRackBent(mats, 4.4, [5.0, 6.8]);
    bent.rotation.y = Math.PI / 2;
    bent.position.set(12, 0, z);
    pipesGroup.add(bent);
  }

  for (let z = 6; z <= 88; z += 6.8) {
    const bent = createPipeRackBent(mats, 4.4, [5.0, 6.8]);
    bent.rotation.y = Math.PI / 2;
    bent.position.set(68, 0, z);
    pipesGroup.add(bent);
  }

  for (const sz of [-2.2, 3.8]) {
    for (const ty of [5.0, 8.6]) {
      const stringer = new THREE.Mesh(
        new THREE.BoxGeometry(336, 0.24, 0.24),
        mats.structuralSteel
      );
      stringer.position.set(0, ty, sz);
      pipesGroup.add(stringer);
    }
  }

  const rackPipes: Array<{
    pts: [number, number, number][];
    radius: number;
    mat: THREE.Material;
  }> = [
    {
      pts: [
        [-84, 2.2, 18.5],
        [-88, 5.2, 16],
        [-88, 5.2, 2.0],
        [-132, 5.2, 2.0],
        [-132, 3.6, -24],
      ],
      radius: 0.3,
      mat: mats.pipeCrudeAmber,
    },
    {
      pts: [
        [-112, 6.8, -42],
        [-104, 6.8, -1.5],
        [-56, 6.8, -1.5],
        [-56, 6.8, -32],
      ],
      radius: 0.28,
      mat: mats.pipeCrudeAmber,
    },
    {
      pts: [
        [-136, 8.6, -50],
        [-118, 8.6, 0.2],
        [14, 8.6, 0.2],
        [14, 5.8, -30],
      ],
      radius: 0.26,
      mat: mats.pipeGalvanized,
    },
    {
      pts: [
        [-42, 6.8, -34],
        [-42, 6.8, 1.4],
        [82, 6.8, 1.4],
        [82, 5.5, -28],
      ],
      radius: 0.24,
      mat: mats.pipeGalvanized,
    },
    {
      pts: [
        [26, 8.6, -42],
        [26, 8.6, -2.0],
        [144, 8.6, -2.0],
        [144, 5.0, -34],
      ],
      radius: 0.24,
      mat: mats.pipeFireRed,
    },
    {
      pts: [
        [86, 5.2, -26],
        [86, 5.2, -0.5],
        [12, 5.2, -0.5],
        [12, 4.2, 34],
        [-55, 2.5, 68],
      ],
      radius: 0.28,
      mat: mats.pipeGreenProduct,
    },
    {
      pts: [
        [63, 5.2, 38],
        [68, 5.2, 38],
        [68, 5.2, 2.8],
        [-138, 5.2, 2.8],
        [-138, 2.8, -20],
      ],
      radius: 0.34,
      mat: mats.pipeGasBlue,
    },
    {
      pts: [
        [69.5, 6.8, 58],
        [69.5, 6.8, 3.2],
        [140, 6.8, 3.2],
        [140, 3.0, -20],
      ],
      radius: 0.3,
      mat: mats.pipeGasBlue,
    },
    {
      pts: [
        [-128, 8.6, -40],
        [-128, 8.6, 2.2],
        [68, 8.6, 2.2],
        [68, 7.2, 88],
        [136, 4.6, 94],
      ],
      radius: 0.38,
      mat: mats.pipeFireRed,
    },
  ];

  for (const rp of rackPipes) {
    pipesGroup.add(createIndustrialPipe(rp.pts, rp.radius, rp.mat, mats.structuralDark));
  }

  enableShadows(pipesGroup, true, true);
  return {
    pipesGroup,
    siteGroup,
    nightLights,
    truckLoopCurve,
    movingTrucks,
    personnel,
    signMaterial: entrance.signMaterial,
    disposeExtra: () => {
      personnel.dispose();
      entrance.signMaterial.dispose();
      entrance.signTexture.dispose();
    },
  };
}
