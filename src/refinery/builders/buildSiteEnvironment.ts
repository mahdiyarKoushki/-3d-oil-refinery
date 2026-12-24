import * as THREE from 'three';
import { buildOrthogonalPipeCurve } from '../geometryMath';
import type { RefineryMaterials } from '../materials';
import { createLightConeMaterial } from '../shaders';
import {
  createContactAoDecal,
  createIndustrialPipe,
  createPickupTruckMesh,
  createPipeRackBent,
  createValveAssembly,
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
  lightConeMaterial: THREE.ShaderMaterial;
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

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#091322');
  bg.addColorStop(0.5, '#102036');
  bg.addColorStop(1, '#091322');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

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

function buildDistantHorizonRidges(mats: RefineryMaterials): THREE.Group {
  const ridges = new THREE.Group();
  ridges.name = 'distant-horizon-ridges';

  // Ring of low arid hills inspired by southern Iran coastal plain (radius ~560m - 880m)
  const segments = 96;
  const innerR = 460;
  const outerR = 1080;
  const positions: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    // Keep southern coastal direction flatter & lower than northern mountain backdrop
    const northWeight = Math.max(0.2, -sa * 0.65 + 0.55);
    const peak =
      (Math.sin(a * 5.0 + 0.7) * 0.45 +
        Math.sin(a * 11.0 + 2.1) * 0.3 +
        Math.cos(a * 19.0) * 0.25 +
        0.95) *
      38 *
      northWeight;

    // Inner toe (Y = 0)
    positions.push(ca * innerR, -0.5, sa * innerR);
    // Mid crest
    positions.push(ca * 740, peak, sa * 740);
    // Outer slope
    positions.push(ca * outerR, peak * 0.35, sa * outerR);
  }

  for (let i = 0; i < segments; i++) {
    const base = i * 3;
    // Inner face
    indices.push(base, base + 3, base + 1);
    indices.push(base + 1, base + 3, base + 4);
    // Outer face
    indices.push(base + 1, base + 4, base + 2);
    indices.push(base + 2, base + 4, base + 5);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, mats.distantRidge);
  mesh.receiveShadow = false;
  mesh.castShadow = false;
  ridges.add(mesh);

  return ridges;
}

function buildTransmissionLine(mats: RefineryMaterials): THREE.Group {
  const grp = new THREE.Group();
  grp.name = 'external-transmission-line';

  // Steel lattice power pylons marching east from the 69kV substation boundary
  const pylonXs = [196, 280, 368, 460];
  const pylonZ = 64;

  const wirePtsA: THREE.Vector3[] = [new THREE.Vector3(124.5, 7.2, 55)];
  const wirePtsB: THREE.Vector3[] = [new THREE.Vector3(124.5, 7.2, 73)];

  for (const px of pylonXs) {
    const pylon = new THREE.Group();
    const h = 24.0;

    // 4 tapered steel corner legs
    const baseS = 2.6;
    const topS = 0.7;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const p0 = new THREE.Vector3(sx * baseS, 0, sz * baseS);
        const p1 = new THREE.Vector3(sx * topS, h, sz * topS);
        const dir = new THREE.Vector3().subVectors(p1, p0);
        const leg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.18, dir.length(), 6),
          mats.pipeGalvanized
        );
        leg.position.copy(p0).addScaledVector(dir, 0.5);
        leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
        pylon.add(leg);
      }
    }

    // Cross arms
    for (const cy of [17.5, 22.0]) {
      const arm = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.42, cy > 20 ? 11.0 : 14.0),
        mats.pipeGalvanized
      );
      arm.position.set(0, cy, 0);
      pylon.add(arm);
    }

    pylon.position.set(px, 0, pylonZ);
    grp.add(pylon);

    wirePtsA.push(new THREE.Vector3(px, 21.8, pylonZ - 5.2));
    wirePtsB.push(new THREE.Vector3(px, 21.8, pylonZ + 5.2));
  }

  // Sagging catenary power cables connecting pylons
  const addCatenarySpans = (pts: THREE.Vector3[]) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
      mid.y -= 2.6;
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
      const wire = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 16, 0.055, 5, false),
        mats.refractoryDark
      );
      grp.add(wire);
    }
  };
  addCatenarySpans(wirePtsA);
  addCatenarySpans(wirePtsB);

  return grp;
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

  const gateX = -26;
  const gateZ = 127.5;

  gate.add(createContactAoDecal(mats, 13.5, 5.5, 0.02));

  // Monumental Steel Portal Pillars + hazard base curbs
  for (const px of [-9.4, 9.4]) {
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 1.45, 2.4),
      mats.concreteCurb
    );
    base.position.set(px, 0.725, 0);
    gate.add(base);

    const hazard = new THREE.Mesh(
      new THREE.BoxGeometry(2.44, 0.34, 2.44),
      mats.hazardStripes
    );
    hazard.position.set(px, 0.45, 0);
    gate.add(hazard);

    const col = new THREE.Mesh(
      new THREE.BoxGeometry(1.55, 9.6, 1.55),
      mats.structuralDark
    );
    col.position.set(px, 4.8, 0);
    gate.add(col);

    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(1.62, 0.38, 1.62),
      mats.safetyYellow
    );
    stripe.position.set(px, 6.3, 0);
    gate.add(stripe);
  }

  // Cantilevered Steel Canopy & Fascia Beam
  const fascia = new THREE.Mesh(
    new THREE.BoxGeometry(21.2, 3.4, 1.6),
    mats.structuralDark
  );
  fascia.position.set(0, 8.35, 0);
  gate.add(fascia);

  const canopyRoof = new THREE.Mesh(
    new THREE.BoxGeometry(22.2, 0.28, 7.6),
    mats.corrugatedSteel
  );
  canopyRoof.position.set(0, 6.65, 0);
  gate.add(canopyRoof);

  const capTrim = new THREE.Mesh(
    new THREE.BoxGeometry(21.8, 0.3, 1.85),
    mats.safetyYellow
  );
  capTrim.position.set(0, 10.18, 0);
  gate.add(capTrim);

  // Canvas2D Illuminated Persian Signboard Texture
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 280;
  paintEntranceSignCanvas(canvas);

  const signTexture = new THREE.CanvasTexture(canvas);
  signTexture.colorSpace = THREE.SRGBColorSpace;
  signTexture.anisotropy = 4;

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
    roughness: 0.92,
    metalness: 0.0,
  });

  const signGeo = new THREE.PlaneGeometry(19.0, 2.9);
  const frontSign = new THREE.Mesh(signGeo, signMaterial);
  frontSign.position.set(0, 8.35, 0.82);
  frontSign.userData.noShadow = true;
  gate.add(frontSign);

  const backSign = new THREE.Mesh(signGeo, signMaterial);
  backSign.position.set(0, 8.35, -0.82);
  backSign.rotation.y = Math.PI;
  backSign.userData.noShadow = true;
  gate.add(backSign);

  // Central Security Guardhouse Booth & Median Island
  const median = new THREE.Mesh(
    new THREE.BoxGeometry(2.9, 0.25, 8.6),
    mats.concreteCurb
  );
  median.position.set(0, 0.125, 0);
  gate.add(median);

  const booth = new THREE.Mesh(
    new THREE.BoxGeometry(2.45, 3.25, 4.5),
    mats.tankGrey
  );
  booth.position.set(0, 1.88, 0);
  gate.add(booth);

  const boothRoof = new THREE.Mesh(
    new THREE.BoxGeometry(3.0, 0.25, 5.1),
    mats.structuralDark
  );
  boothRoof.position.set(0, 3.6, 0);
  gate.add(boothRoof);

  const boothWindow = new THREE.Mesh(
    new THREE.BoxGeometry(2.52, 1.2, 2.9),
    mats.windowWarm
  );
  boothWindow.position.set(0, 2.18, 0);
  gate.add(boothWindow);

  // Entry & Exit Barrier Boom Gates + protective yellow bollards
  for (const bx of [-4.6, 4.6]) {
    const pedestal = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 1.15, 0.45),
      mats.safetyYellow
    );
    pedestal.position.set(bx < 0 ? -1.75 : 1.75, 0.58, 0);
    gate.add(pedestal);

    const boom = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 0.13, 0.13),
      mats.pipeFireRed
    );
    boom.position.set(bx, 1.05, 0);
    gate.add(boom);
  }
  for (const bx of [-1.2, 1.2]) {
    for (const bz of [-4.4, 4.4]) {
      const bollard = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.95, 8),
        mats.safetyYellow
      );
      bollard.position.set(bx, 0.475, bz);
      gate.add(bollard);
    }
  }

  // Corporate flagpoles flanking entrance plaza
  for (const [idx, fx] of [-14.0, -12.2, 12.2, 14.0].entries()) {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.1, 10.5, 8),
      mats.pipeGalvanized
    );
    pole.position.set(fx, 5.25, 4.2);
    gate.add(pole);
    const flag = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 1.2, 0.04),
      idx % 2 === 0 ? mats.safetyYellow : mats.pipeGasBlue
    );
    flag.position.set(fx + 1.1, 9.6, 4.2);
    gate.add(flag);
  }

  // Warm Gatehouse Portal Lighting (physically accurate inverse-square decay)
  for (const lx of [-5.8, 5.8]) {
    const gateLight = new THREE.PointLight(0xffebc2, 0, 26, 2.0);
    gateLight.position.set(lx, 4.4, 4.8);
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
 * Builds the expanded 380m × 260m Aftab Oil Refinery environmental foundation & infrastructure.
 */
export function buildSiteEnvironment(mats: RefineryMaterials): SiteGroups {
  const siteGroup = new THREE.Group();
  siteGroup.name = 'site-environment';

  const pipesGroup = new THREE.Group();
  pipesGroup.name = 'pipe-racks';

  const nightLights: THREE.PointLight[] = [];
  const lightConeMaterial = createLightConeMaterial();

  // 1. Continuous Ground Terrain extending into horizon fog (Y = 0)
  const terrainGeo = new THREE.PlaneGeometry(2400, 2400);
  terrainGeo.rotateX(-Math.PI / 2);
  const terrain = new THREE.Mesh(terrainGeo, mats.terrainGround);
  terrain.receiveShadow = true;
  siteGroup.add(terrain);

  // Subtle distant arid hills ring for realistic geographic depth
  siteGroup.add(buildDistantHorizonRidges(mats));

  // External high-voltage transmission pylons marching away from substation
  siteGroup.add(buildTransmissionLine(mats));

  // 2. All 8 Engineered Unit Pads + Perimeter Concrete Curbing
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

    // Subtle safety yellow perimeter edge stripe on process concrete pads
    if (p.mat === mats.concretePad) {
      const curbH = p.topY + 0.025;
      for (const sz of [p.minZ + 0.25, p.maxZ - 0.25]) {
        const stripe = new THREE.Mesh(
          new THREE.BoxGeometry(w - 0.4, 0.03, 0.26),
          mats.roadMarkingYellow
        );
        stripe.position.set(cx, curbH, sz);
        stripe.receiveShadow = true;
        siteGroup.add(stripe);
      }
    }
  }

  // 3. Paved Asphalt Boulevard & Cross-Street Network with clean markings & center dividers
  const addRoad = (x: number, z: number, len: number, width: number, alongZ = false) => {
    const roadGroup = new THREE.Group();
    const road = new THREE.Mesh(
      new THREE.BoxGeometry(len, 0.08, width),
      mats.asphaltRoad
    );
    road.position.y = 0.04;
    road.receiveShadow = true;
    roadGroup.add(road);

    // Crisp painted yellow shoulder stripes
    for (const sz of [-width * 0.44, width * 0.44]) {
      const edge = new THREE.Mesh(
        new THREE.BoxGeometry(len, 0.015, 0.14),
        mats.roadMarkingYellow
      );
      edge.position.set(0, 0.085, sz);
      edge.receiveShadow = true;
      roadGroup.add(edge);
    }

    // Crisp white dashed center lane divider (properly proportioned, never squished)
    const dashLen = 3.2;
    const gap = 3.2;
    const count = Math.floor(len / (dashLen + gap));
    const dashGeo = new THREE.BoxGeometry(dashLen, 0.015, 0.14);
    const dashInst = new THREE.InstancedMesh(dashGeo, mats.roadMarkingWhite, count);
    for (let i = 0; i < count; i++) {
      const px = -len * 0.5 + (i + 0.5) * (dashLen + gap);
      _dummy.position.set(px, 0.086, 0);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      dashInst.setMatrixAt(i, _dummy.matrix);
    }
    dashInst.instanceMatrix.needsUpdate = true;
    dashInst.computeBoundingSphere();
    roadGroup.add(dashInst);

    roadGroup.position.set(x, 0, z);
    if (alongZ) {
      roadGroup.rotation.y = Math.PI / 2;
    }
    siteGroup.add(roadGroup);
  };

  addRoad(0, -8.5, 364, 5.2, false);
  addRoad(0, 10.5, 364, 5.2, false);
  addRoad(0, -108.5, 364, 5.2, false);
  addRoad(0, 119.5, 364, 5.2, false);
  addRoad(-179.5, 5.5, 233, 5.2, true);
  addRoad(179.5, 5.5, 233, 5.2, true);
  for (const cx of [-88, -20, 52, 118]) {
    addRoad(cx, -57, 96, 4.6, true);
  }
  for (const cx of [-26, 48]) {
    addRoad(cx, 65, 104, 4.6, true);
  }
  // Main Entrance Approach Road extending south
  addRoad(-26, 155, 72, 14.0, true);

  // 4. Perimeter Security Fence with corner watch-masts (opened cleanly around Gatehouse)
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
  const postGeo = new THREE.CylinderGeometry(0.075, 0.075, 2.7, 6);
  const postInst = new THREE.InstancedMesh(postGeo, mats.pipeGalvanized, fencePosts.length);
  fencePosts.forEach(([fx, fz], idx) => {
    _dummy.position.set(fx, 1.35, fz);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    postInst.setMatrixAt(idx, _dummy.matrix);
  });
  postInst.instanceMatrix.needsUpdate = true;
  postInst.computeBoundingSphere();
  siteGroup.add(postInst);

  for (const [rx, rz, rw, rd] of [
    [0, -116, 372, 0.08],
    [-111, 126, 150, 0.08],
    [85, 126, 202, 0.08],
    [-186, 5, 0.08, 242],
    [186, 5, 0.08, 242],
  ] as [number, number, number, number][]) {
    for (const ry of [1.2, 2.5]) {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(rw, 0.08, rd),
        mats.pipeGalvanized
      );
      rail.position.set(rx, ry, rz);
      siteGroup.add(rail);
    }
  }

  // Red boulevard fire hydrants spaced along main access roads
  const hydrantPositions: [number, number][] = [
    [-160, -13], [-92, -13], [-24, -13], [48, -13], [114, -13],
    [-160, 15], [-82, 15], [-22, 15], [52, 15], [122, 15],
  ];
  const hydGeo = new THREE.CylinderGeometry(0.14, 0.17, 0.85, 8);
  const hydInst = new THREE.InstancedMesh(hydGeo, mats.pipeFireRed, hydrantPositions.length);
  hydrantPositions.forEach(([hx, hz], idx) => {
    _dummy.position.set(hx, 0.425, hz);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    hydInst.setMatrixAt(idx, _dummy.matrix);
  });
  hydInst.instanceMatrix.needsUpdate = true;
  hydInst.computeBoundingSphere();
  siteGroup.add(hydInst);

  // 5. Aftab Oil Refinery Main Entrance Gatehouse & Illuminated Signboard
  const entrance = buildEntranceGatehouse(mats, nightLights);
  siteGroup.add(entrance.group);

  // Security pickup truck parked neatly off the ring road shoulder by the entrance gate
  const gatePickup = createPickupTruckMesh(mats, 'yellow');
  gatePickup.position.set(-11.5, 0.08, 123.8);
  gatePickup.rotation.y = Math.PI;
  siteGroup.add(gatePickup);

  // 6. High-Mast Area Floodlight Towers with Multi-Lamp Heads & Soft Night Volumetric Cones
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
    [-124, 114],
    [-60, 114],
  ];
  const coneGeo = new THREE.ConeGeometry(13.5, 19.0, 20, 1, true);
  coneGeo.translate(0, -9.5, 0);

  for (const [lx, lz] of lightPoles) {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.24, 19.0, 8),
      mats.structuralSteel
    );
    pole.position.set(lx, 9.5, lz);
    siteGroup.add(pole);

    const head = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.34, 0.85),
      mats.floodLamp
    );
    head.position.set(lx, 19.0, lz);
    siteGroup.add(head);

    const ptLight = new THREE.PointLight(0xffe7b8, 0, 74, 2.0);
    ptLight.position.set(lx, 18.2, lz);
    ptLight.userData.nightIntensity = 240;
    siteGroup.add(ptLight);
    nightLights.push(ptLight);

    // Subtle dusty volumetric light cone visible only at night
    const cone = new THREE.Mesh(coneGeo, lightConeMaterial);
    cone.position.set(lx, 18.8, lz);
    cone.userData.noShadow = true;
    cone.castShadow = false;
    cone.receiveShadow = false;
    siteGroup.add(cone);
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
      speed: 0.014 + idx * 0.002,
    };
  });

  // 8. Active Refinery Personnel (18 Engineers & Operators walking and inspecting)
  const personnel = buildPersonnel();
  siteGroup.add(personnel.group);

  // ---------------------------------------------------------------------------
  // 9. 340m East-West & North-South Multi-Tier Steel Pipe Rack Spine
  //    Upgraded with dense parallel pipelines, cable trays, thermal expansion U-loops & valves
  // ---------------------------------------------------------------------------
  const rackTiers = [5.0, 6.8, 8.6];

  for (let x = -168; x <= 168; x += 7.0) {
    const bent = createPipeRackBent(mats, 6.4, rackTiers);
    bent.position.set(x, 0, 0.8);
    pipesGroup.add(bent);
  }

  // Longitudinal diagonal sway bracing every 6th bay
  for (let x = -154; x <= 140; x += 42) {
    const br = new THREE.Mesh(
      new THREE.BoxGeometry(8.6, 0.14, 0.14),
      mats.structuralDark
    );
    br.position.set(x + 3.5, 2.8, -2.4);
    br.rotation.z = 0.62;
    pipesGroup.add(br);
    const br2 = br.clone();
    br2.position.z = 4.0;
    br2.rotation.z = -0.62;
    pipesGroup.add(br2);
  }

  for (let z = 6; z <= 22; z += 5.0) {
    const bent = createPipeRackBent(mats, 4.6, [5.0, 6.8]);
    bent.rotation.y = Math.PI / 2;
    bent.position.set(-88, 0, z);
    pipesGroup.add(bent);
  }
  for (let z = 6; z <= 32; z += 5.2) {
    const bent = createPipeRackBent(mats, 4.6, [5.0, 6.8]);
    bent.rotation.y = Math.PI / 2;
    bent.position.set(12, 0, z);
    pipesGroup.add(bent);
  }
  for (let z = 6; z <= 88; z += 6.8) {
    const bent = createPipeRackBent(mats, 4.6, [5.0, 6.8]);
    bent.rotation.y = Math.PI / 2;
    bent.position.set(68, 0, z);
    pipesGroup.add(bent);
  }

  for (const sz of [-2.4, 4.0]) {
    for (const ty of [5.0, 8.6]) {
      const stringer = new THREE.Mesh(
        new THREE.BoxGeometry(336, 0.24, 0.24),
        mats.structuralSteel
      );
      stringer.position.set(0, ty, sz);
      pipesGroup.add(stringer);
    }
  }

  // Overhead galvanized electrical cable tray running along top tier north side
  const cableTray = new THREE.Mesh(
    new THREE.BoxGeometry(332, 0.14, 0.9),
    mats.gratingSteel
  );
  cableTray.position.set(0, 9.0, -1.9);
  pipesGroup.add(cableTray);

  // Additional dense parallel continuous header lines along all 3 tiers (gives unmistakable refinery density!)
  const continuousHeaders: Array<{ y: number; z: number; r: number; mat: THREE.Material }> = [
    { y: 5.38, z: -1.8, r: 0.24, mat: mats.cladMetal },
    { y: 5.35, z: -0.9, r: 0.2, mat: mats.pipeCrudeAmber },
    { y: 5.32, z: 0.1, r: 0.16, mat: mats.pipeGalvanized },
    { y: 5.38, z: 1.1, r: 0.22, mat: mats.pipeGasBlue },
    { y: 5.32, z: 3.1, r: 0.18, mat: mats.pipeGreenProduct },
    { y: 7.18, z: -1.4, r: 0.22, mat: mats.cladMetal },
    { y: 7.14, z: -0.2, r: 0.16, mat: mats.pipeGalvanized },
    { y: 7.18, z: 2.3, r: 0.2, mat: mats.cladMetal },
    { y: 8.95, z: 0.8, r: 0.18, mat: mats.pipeGalvanized },
    { y: 8.98, z: 1.6, r: 0.22, mat: mats.pipeGasBlue },
  ];
  for (const h of continuousHeaders) {
    const line = new THREE.Mesh(
      new THREE.CylinderGeometry(h.r, h.r, 336, 10),
      h.mat
    );
    line.rotateZ(Math.PI / 2);
    line.position.set(0, h.y, h.z);
    pipesGroup.add(line);
  }

  // Classic thermal expansion U-loops arching upward over central pipe rack
  for (const lx of [-102, -30, 38, 104]) {
    pipesGroup.add(
      createIndustrialPipe(
        [
          [lx - 4.5, 8.95, 0.8],
          [lx - 4.5, 11.4, 0.8],
          [lx + 4.5, 11.4, 0.8],
          [lx + 4.5, 8.95, 0.8],
        ],
        0.19,
        mats.cladMetal,
        mats.structuralDark,
        false
      )
    );
  }

  // Main interconnecting process rack runs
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

  // Isolation gate valve stations at primary pipe rack junctions
  for (const [vx, vy, vz] of [
    [-88, 5.2, 2.0],
    [12, 5.2, -0.5],
    [68, 7.2, 2.2],
    [-42, 6.8, 1.4],
  ] as [number, number, number][]) {
    const v = createValveAssembly(mats, 0.28, mats.pipeFireRed);
    v.position.set(vx, vy, vz);
    pipesGroup.add(v);
  }

  // External 3-line Export Pipeline Corridor exiting east fence toward distant horizon
  // (Inspired by Aftab's real-world straight export pipelines on low sleepers)
  for (const pz of [28, 29.3, 30.6]) {
    const exportLine = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 290, 12),
      pz === 29.3 ? mats.pipeCrudeAmber : mats.pipeGreenProduct
    );
    exportLine.rotateZ(Math.PI / 2);
    exportLine.position.set(330, 0.72, pz);
    pipesGroup.add(exportLine);
  }
  const sleeperGeo = new THREE.BoxGeometry(0.65, 0.44, 4.2);
  const expSleepers = new THREE.InstancedMesh(sleeperGeo, mats.concreteCurb, 20);
  for (let i = 0; i < 20; i++) {
    _dummy.position.set(192 + i * 14, 0.22, 29.3);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    expSleepers.setMatrixAt(i, _dummy.matrix);
  }
  expSleepers.instanceMatrix.needsUpdate = true;
  expSleepers.computeBoundingSphere();
  pipesGroup.add(expSleepers);

  enableShadows(pipesGroup, true, true);
  return {
    pipesGroup,
    siteGroup,
    nightLights,
    lightConeMaterial,
    truckLoopCurve,
    movingTrucks,
    personnel,
    signMaterial: entrance.signMaterial,
    disposeExtra: () => {
      personnel.dispose();
      entrance.signMaterial.dispose();
      entrance.signTexture.dispose();
      lightConeMaterial.dispose();
    },
  };
}
