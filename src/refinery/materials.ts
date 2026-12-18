import * as THREE from 'three';

export interface RefineryMaterials {
  cladMetal: THREE.MeshStandardMaterial;
  cladDark: THREE.MeshStandardMaterial;
  tankWhite: THREE.MeshStandardMaterial;
  tankGrey: THREE.MeshStandardMaterial;
  structuralSteel: THREE.MeshStandardMaterial;
  structuralDark: THREE.MeshStandardMaterial;
  safetyYellow: THREE.MeshStandardMaterial;
  gratingSteel: THREE.MeshStandardMaterial;
  pipeGalvanized: THREE.MeshStandardMaterial;
  pipeCrudeAmber: THREE.MeshStandardMaterial;
  pipeGasBlue: THREE.MeshStandardMaterial;
  pipeFireRed: THREE.MeshStandardMaterial;
  pipeGreenProduct: THREE.MeshStandardMaterial;
  refractoryDark: THREE.MeshStandardMaterial;
  corrugatedSteel: THREE.MeshStandardMaterial;
  concretePad: THREE.MeshStandardMaterial;
  concreteCurb: THREE.MeshStandardMaterial;
  asphaltRoad: THREE.MeshStandardMaterial;
  gravelBed: THREE.MeshStandardMaterial;
  terrainGround: THREE.MeshStandardMaterial;
  bermEarth: THREE.MeshStandardMaterial;
  copperCoil: THREE.MeshStandardMaterial;
  controlGlass: THREE.MeshPhysicalMaterial;
  beaconRed: THREE.MeshStandardMaterial;
  floodLamp: THREE.MeshStandardMaterial;
  windowWarm: THREE.MeshStandardMaterial;
  xrayShell: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function createCladdingTextures(anisotropy: number) {
  const [albedoC, aCtx] = makeCanvas(512, 512);
  const [bumpC, bCtx] = makeCanvas(512, 512);

  aCtx.fillStyle = '#bcc6d1';
  aCtx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 512);

  // Subtle brushed metal streaks
  for (let y = 0; y < 512; y += 2) {
    const delta = ((y * 17) % 19) - 9;
    const v = 185 + delta;
    aCtx.fillStyle = `rgb(${v},${v + 6},${v + 12})`;
    aCtx.fillRect(0, y, 512, 1);
  }

  // Horizontal aluminum jacketing panel seams & rivets
  for (let y = 0; y < 512; y += 64) {
    aCtx.fillStyle = 'rgba(45, 55, 72, 0.45)';
    aCtx.fillRect(0, y, 512, 3);
    bCtx.fillStyle = '#303030';
    bCtx.fillRect(0, y, 512, 3);

    aCtx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    aCtx.fillRect(0, y + 3, 512, 2);
    bCtx.fillStyle = '#c8c8c8';
    bCtx.fillRect(0, y + 3, 512, 2);

    for (let x = 16; x < 512; x += 32) {
      bCtx.fillStyle = '#e5e5e5';
      bCtx.beginPath();
      bCtx.arc(x, y + 8, 2, 0, Math.PI * 2);
      bCtx.fill();
    }
  }

  // Vertical lap joints
  for (let x = 0; x < 512; x += 128) {
    aCtx.fillStyle = 'rgba(30, 41, 59, 0.3)';
    aCtx.fillRect(x, 0, 2, 512);
    bCtx.fillStyle = '#404040';
    bCtx.fillRect(x, 0, 2, 512);
  }

  return {
    map: configureTexture(albedoC, anisotropy, true, 3, 6),
    bumpMap: configureTexture(bumpC, anisotropy, false, 3, 6),
  };
}

function createTankTextures(anisotropy: number) {
  const [albedoC, aCtx] = makeCanvas(512, 512);
  const [bumpC, bCtx] = makeCanvas(512, 512);

  aCtx.fillStyle = '#dfe5ec';
  aCtx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 512);

  // Subtle vertical weathering streaks
  for (let i = 0; i < 120; i++) {
    const x = (i * 43) % 512;
    const h = 80 + ((i * 29) % 240);
    const y = (i * 61) % 512;
    aCtx.fillStyle = 'rgba(100, 116, 139, 0.08)';
    aCtx.fillRect(x, y, 2, h);
  }

  // Welded steel course rings
  for (let y = 0; y < 512; y += 64) {
    aCtx.fillStyle = 'rgba(71, 85, 105, 0.25)';
    aCtx.fillRect(0, y, 512, 2);
    bCtx.fillStyle = '#b4b4b4';
    bCtx.fillRect(0, y, 512, 3);
  }

  return {
    map: configureTexture(albedoC, anisotropy, true, 4, 2),
    bumpMap: configureTexture(bumpC, anisotropy, false, 4, 2),
  };
}

function createConcreteTextures(anisotropy: number, repeatX: number, repeatY: number) {
  const [albedoC, aCtx] = makeCanvas(512, 512);
  const [bumpC, bCtx] = makeCanvas(512, 512);

  aCtx.fillStyle = '#6f7782';
  aCtx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 512);

  // Aggregate speckle (deterministic pseudo-random)
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 4000; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const s = 1 + rand() * 3;
    const shade = 95 + Math.floor(rand() * 45);
    aCtx.fillStyle = `rgb(${shade},${shade + 3},${shade + 6})`;
    aCtx.fillRect(x, y, s, s);
    const b = 100 + Math.floor(rand() * 55);
    bCtx.fillStyle = `rgb(${b},${b},${b})`;
    bCtx.fillRect(x, y, s, s);
  }

  // Concrete expansion slab joints
  aCtx.strokeStyle = 'rgba(30, 35, 42, 0.55)';
  aCtx.lineWidth = 3;
  bCtx.strokeStyle = '#383838';
  bCtx.lineWidth = 4;
  for (let k = 0; k <= 512; k += 128) {
    aCtx.beginPath();
    aCtx.moveTo(k, 0);
    aCtx.lineTo(k, 512);
    aCtx.stroke();
    aCtx.beginPath();
    aCtx.moveTo(0, k);
    aCtx.lineTo(512, k);
    aCtx.stroke();

    bCtx.beginPath();
    bCtx.moveTo(k, 0);
    bCtx.lineTo(k, 512);
    bCtx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(0, k);
    bCtx.lineTo(512, k);
    bCtx.stroke();
  }

  return {
    map: configureTexture(albedoC, anisotropy, true, repeatX, repeatY),
    bumpMap: configureTexture(bumpC, anisotropy, false, repeatX, repeatY),
  };
}

function createAsphaltTexture(anisotropy: number) {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#2b3038';
  ctx.fillRect(0, 0, 512, 512);

  let seed = 4242;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 3200; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const v = 35 + Math.floor(rand() * 28);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Edge safety stripes
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 22, 512, 10);
  ctx.fillRect(0, 480, 512, 10);

  // Dashed center lane divider
  ctx.fillStyle = '#e2e8f0';
  for (let x = 20; x < 512; x += 96) {
    ctx.fillRect(x, 252, 48, 8);
  }

  return configureTexture(c, anisotropy, true, 16, 1);
}

function createGravelTexture(anisotropy: number, baseHex: string, repeat: number) {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  let seed = 9876;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 5000; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const s = 1 + rand() * 3.5;
    const v = Math.floor((rand() - 0.5) * 32);
    ctx.fillStyle = v > 0 ? `rgba(255,248,235,0.14)` : `rgba(20,18,15,0.18)`;
    ctx.fillRect(x, y, s, s);
  }

  return configureTexture(c, anisotropy, true, repeat, repeat);
}

function createCorrugatedBump(anisotropy: number) {
  const [c, ctx] = makeCanvas(256, 256);
  for (let x = 0; x < 256; x++) {
    const wave = Math.floor(128 + Math.sin((x / 16) * Math.PI * 2) * 90);
    ctx.fillStyle = `rgb(${wave},${wave},${wave})`;
    ctx.fillRect(x, 0, 1, 256);
  }
  return configureTexture(c, anisotropy, false, 6, 2);
}

export function createRefineryMaterials(
  anisotropy: number,
  isSoftwareGl: boolean
): RefineryMaterials {
  const textures: THREE.Texture[] = [];
  const materials: THREE.Material[] = [];

  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const cladTex = createCladdingTextures(anisotropy);
  trackTex(cladTex.map);
  trackTex(cladTex.bumpMap);

  const tankTex = createTankTextures(anisotropy);
  trackTex(tankTex.map);
  trackTex(tankTex.bumpMap);

  const concreteTex = createConcreteTextures(anisotropy, 6, 6);
  trackTex(concreteTex.map);
  trackTex(concreteTex.bumpMap);

  const asphaltMap = trackTex(createAsphaltTexture(anisotropy));
  const gravelMap = trackTex(createGravelTexture(anisotropy, '#5f5b53', 10));
  const terrainMap = trackTex(createGravelTexture(anisotropy, '#7e6e58', 28));
  const corrugatedBump = trackTex(createCorrugatedBump(anisotropy));

  const cladMetal = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: cladTex.map,
      bumpMap: cladTex.bumpMap,
      bumpScale: 0.03,
      metalness: 0.78,
      roughness: 0.30,
    })
  );

  const cladDark = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x64748b,
      bumpMap: cladTex.bumpMap,
      bumpScale: 0.025,
      metalness: 0.72,
      roughness: 0.36,
    })
  );

  const tankWhite = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tankTex.map,
      bumpMap: tankTex.bumpMap,
      bumpScale: 0.025,
      metalness: 0.25,
      roughness: 0.54,
    })
  );

  const tankGrey = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      bumpMap: tankTex.bumpMap,
      bumpScale: 0.02,
      metalness: 0.32,
      roughness: 0.50,
    })
  );

  const structuralSteel = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x475569,
      metalness: 0.65,
      roughness: 0.44,
    })
  );

  const structuralDark = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.60,
      roughness: 0.52,
    })
  );

  const safetyYellow = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xeab308,
      metalness: 0.18,
      roughness: 0.42,
    })
  );

  const gratingSteel = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.55,
      roughness: 0.62,
    })
  );

  const pipeGalvanized = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb6c2cf,
      metalness: 0.82,
      roughness: 0.26,
    })
  );

  const pipeCrudeAmber = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc27829,
      metalness: 0.45,
      roughness: 0.42,
    })
  );

  const pipeGasBlue = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2b6cb0,
      metalness: 0.42,
      roughness: 0.40,
    })
  );

  const pipeFireRed = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb91c1c,
      metalness: 0.25,
      roughness: 0.38,
    })
  );

  const pipeGreenProduct = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2f855a,
      metalness: 0.38,
      roughness: 0.44,
    })
  );

  const refractoryDark = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x272a30,
      metalness: 0.35,
      roughness: 0.72,
    })
  );

  const corrugatedSteel = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6b7b8c,
      bumpMap: corrugatedBump,
      bumpScale: 0.08,
      metalness: 0.62,
      roughness: 0.44,
    })
  );

  const concretePad = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: concreteTex.map,
      bumpMap: concreteTex.bumpMap,
      bumpScale: 0.04,
      metalness: 0.04,
      roughness: 0.88,
    })
  );

  const concreteCurb = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8b939e,
      metalness: 0.05,
      roughness: 0.85,
    })
  );

  const asphaltRoad = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: asphaltMap,
      metalness: 0.04,
      roughness: 0.90,
    })
  );

  const gravelBed = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: gravelMap,
      metalness: 0.02,
      roughness: 0.95,
    })
  );

  const terrainGround = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: terrainMap,
      metalness: 0.02,
      roughness: 0.96,
    })
  );

  const bermEarth = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8a7d6b,
      metalness: 0.02,
      roughness: 0.92,
    })
  );

  const copperCoil = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb87333,
      metalness: 0.88,
      roughness: 0.24,
    })
  );

  const controlGlass = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      metalness: 0.1,
      roughness: 0.08,
      transmission: isSoftwareGl ? 0 : 0.72,
      transparent: true,
      opacity: isSoftwareGl ? 0.5 : 1.0,
      ior: 1.52,
      thickness: 0.25,
      clearcoat: 1.0,
    })
  );

  const beaconRed = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff2b2b,
      emissive: 0xff1e1e,
      emissiveIntensity: 2.2,
      roughness: 0.25,
      metalness: 0.1,
    })
  );

  const floodLamp = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfde68a,
      emissiveIntensity: 1.6,
      roughness: 0.2,
      metalness: 0.1,
    })
  );

  const windowWarm = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.1,
    })
  );

  const xrayShell = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.25,
      transparent: true,
      opacity: 0.22,
      roughness: 0.25,
      metalness: 0.5,
      depthWrite: false,
    })
  );

  return {
    cladMetal,
    cladDark,
    tankWhite,
    tankGrey,
    structuralSteel,
    structuralDark,
    safetyYellow,
    gratingSteel,
    pipeGalvanized,
    pipeCrudeAmber,
    pipeGasBlue,
    pipeFireRed,
    pipeGreenProduct,
    refractoryDark,
    corrugatedSteel,
    concretePad,
    concreteCurb,
    asphaltRoad,
    gravelBed,
    terrainGround,
    bermEarth,
    copperCoil,
    controlGlass,
    beaconRed,
    floodLamp,
    windowWarm,
    xrayShell,
    dispose: () => {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
