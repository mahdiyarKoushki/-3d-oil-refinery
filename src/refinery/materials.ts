import * as THREE from 'three';
import {
  buildAsphaltPbr,
  buildAviationStripeTexture,
  buildCladdingPbr,
  buildConcretePbr,
  buildContactAoTexture,
  buildCorrugatedPbr,
  buildGratingPbr,
  buildGroundPbr,
  buildHazardStripeTexture,
  buildSteamPuffTexture,
  buildStructuralSteelPbr,
  buildTankShellPbr,
} from './textures';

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
  railBallast: THREE.MeshStandardMaterial;
  terrainGround: THREE.MeshStandardMaterial;
  distantRidge: THREE.MeshStandardMaterial;
  bermEarth: THREE.MeshStandardMaterial;
  copperCoil: THREE.MeshStandardMaterial;
  controlGlass: THREE.MeshPhysicalMaterial;
  aviationStripes: THREE.MeshStandardMaterial;
  hazardStripes: THREE.MeshStandardMaterial;
  beaconRed: THREE.MeshStandardMaterial;
  floodLamp: THREE.MeshStandardMaterial;
  windowWarm: THREE.MeshStandardMaterial;
  steamPuff: THREE.MeshBasicMaterial;
  contactAo: THREE.MeshBasicMaterial;
  roadMarkingWhite: THREE.MeshStandardMaterial;
  roadMarkingYellow: THREE.MeshStandardMaterial;
  waterBasin: THREE.MeshStandardMaterial;
  xrayShell: THREE.MeshStandardMaterial;
  ceramicInsulator: THREE.MeshStandardMaterial;
  timberSleeper: THREE.MeshStandardMaterial;
  emberGlow: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export function createRefineryMaterials(
  anisotropy: number,
  isSoftwareGl: boolean
): RefineryMaterials {
  const textures: THREE.Texture[] = [];
  const materials: THREE.Material[] = [];

  const trackSet = (set: {
    map: THREE.CanvasTexture;
    normalMap: THREE.CanvasTexture;
    roughnessMap: THREE.CanvasTexture;
    metalnessMap?: THREE.CanvasTexture;
    aoMap?: THREE.CanvasTexture;
    alphaMap?: THREE.CanvasTexture;
  }) => {
    textures.push(set.map, set.normalMap, set.roughnessMap);
    if (set.metalnessMap) textures.push(set.metalnessMap);
    if (set.aoMap) textures.push(set.aoMap);
    if (set.alphaMap) textures.push(set.alphaMap);
    return set;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Multi-channel procedural PBR sets (Albedo + OpenGL Normal + Roughness + Alpha)
  const cladPbr = trackSet(buildCladdingPbr(anisotropy, 3, 6));
  const tankPbr = trackSet(buildTankShellPbr(anisotropy));
  const steelLightPbr = trackSet(buildStructuralSteelPbr(anisotropy, [86, 102, 118]));
  const steelDarkPbr = trackSet(buildStructuralSteelPbr(anisotropy, [36, 46, 58]));
  const yellowPbr = trackSet(buildStructuralSteelPbr(anisotropy, [222, 168, 16]));
  const refractoryPbr = trackSet(buildStructuralSteelPbr(anisotropy, [46, 49, 56]));
  const gratingPbr = trackSet(buildGratingPbr(anisotropy));
  const concretePbr = trackSet(buildConcretePbr(anisotropy, 6, 6));
  const concreteFinePbr = trackSet(buildConcretePbr(anisotropy, 2, 2));
  const asphaltPbr = trackSet(buildAsphaltPbr(anisotropy));
  const gravelPbr = trackSet(buildGroundPbr(anisotropy, [106, 101, 93], 12, 8111, 0.96, 3.2));
  const ballastPbr = trackSet(buildGroundPbr(anisotropy, [84, 79, 73], 10, 8221, 0.98, 4.0));
  const terrainPbr = trackSet(buildGroundPbr(anisotropy, [142, 124, 98], 36, 8333, 0.97, 2.5));
  const bermPbr = trackSet(buildGroundPbr(anisotropy, [136, 123, 103], 8, 8441, 0.95, 2.8));
  const corrugatedPbr = trackSet(buildCorrugatedPbr(anisotropy, [118, 132, 148]));

  const aviationTex = trackTex(buildAviationStripeTexture(anisotropy));
  const hazardTex = trackTex(buildHazardStripeTexture(anisotropy));
  const contactAoTex = trackTex(buildContactAoTexture());
  const steamTex = trackTex(buildSteamPuffTexture());

  const cladMetal = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd9e0e6,
      map: cladPbr.map,
      normalMap: cladPbr.normalMap,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughnessMap: cladPbr.roughnessMap,
      metalnessMap: cladPbr.metalnessMap,
      metalness: 0.78,
      roughness: 1.0,
      envMapIntensity: 0.72,
    })
  );

  const cladDark = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7b8999,
      map: cladPbr.map,
      normalMap: cladPbr.normalMap,
      normalScale: new THREE.Vector2(0.26, 0.26),
      roughnessMap: cladPbr.roughnessMap,
      metalnessMap: cladPbr.metalnessMap,
      metalness: 0.65,
      roughness: 1.0,
      envMapIntensity: 0.65,
    })
  );

  // Clean matte-satin painted steel storage tanks (zero blinding roof glare)
  const tankWhite = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6ebf0,
      map: tankPbr.map,
      normalMap: tankPbr.normalMap,
      normalScale: new THREE.Vector2(0.2, 0.2),
      roughnessMap: tankPbr.roughnessMap,
      metalness: 0.04,
      roughness: 1.0,
      envMapIntensity: 0.45,
    })
  );

  const tankGrey = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xbcc6d0,
      map: tankPbr.map,
      normalMap: tankPbr.normalMap,
      normalScale: new THREE.Vector2(0.2, 0.2),
      roughnessMap: tankPbr.roughnessMap,
      metalness: 0.06,
      roughness: 1.0,
      envMapIntensity: 0.48,
    })
  );

  const structuralSteel = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: steelLightPbr.map,
      normalMap: steelLightPbr.normalMap,
      normalScale: new THREE.Vector2(0.26, 0.26),
      roughnessMap: steelLightPbr.roughnessMap,
      metalnessMap: steelLightPbr.metalnessMap,
      metalness: 0.55,
      roughness: 1.0,
      envMapIntensity: 0.45,
    })
  );

  const structuralDark = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: steelDarkPbr.map,
      normalMap: steelDarkPbr.normalMap,
      normalScale: new THREE.Vector2(0.26, 0.26),
      roughnessMap: steelDarkPbr.roughnessMap,
      metalnessMap: steelDarkPbr.metalnessMap,
      metalness: 0.5,
      roughness: 1.0,
      envMapIntensity: 0.4,
    })
  );

  const safetyYellow = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: yellowPbr.map,
      normalMap: yellowPbr.normalMap,
      normalScale: new THREE.Vector2(0.18, 0.18),
      roughnessMap: yellowPbr.roughnessMap,
      metalness: 0.02,
      roughness: 1.0,
      envMapIntensity: 0.35,
    })
  );

  const gratingSteel = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: gratingPbr.map,
      normalMap: gratingPbr.normalMap,
      normalScale: new THREE.Vector2(1.0, 1.0),
      roughnessMap: gratingPbr.roughnessMap,
      alphaMap: gratingPbr.alphaMap,
      alphaTest: 0.42,
      side: THREE.DoubleSide,
      metalness: 0.65,
      roughness: 1.0,
    })
  );

  const pipeGalvanized = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc2ccd6,
      normalMap: cladPbr.normalMap,
      normalScale: new THREE.Vector2(0.18, 0.18),
      roughnessMap: cladPbr.roughnessMap,
      metalnessMap: cladPbr.metalnessMap,
      metalness: 0.72,
      roughness: 1.0,
      envMapIntensity: 0.68,
    })
  );

  const pipeCrudeAmber = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xa6692b,
      normalMap: steelLightPbr.normalMap,
      normalScale: new THREE.Vector2(0.18, 0.18),
      roughnessMap: steelLightPbr.roughnessMap,
      metalness: 0.04,
      roughness: 1.0,
      envMapIntensity: 0.35,
    })
  );

  const pipeGasBlue = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x336294,
      normalMap: steelLightPbr.normalMap,
      normalScale: new THREE.Vector2(0.18, 0.18),
      roughnessMap: steelLightPbr.roughnessMap,
      metalness: 0.04,
      roughness: 1.0,
      envMapIntensity: 0.35,
    })
  );

  const pipeFireRed = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xa32626,
      normalMap: steelLightPbr.normalMap,
      normalScale: new THREE.Vector2(0.18, 0.18),
      roughnessMap: steelLightPbr.roughnessMap,
      metalness: 0.03,
      roughness: 1.0,
      envMapIntensity: 0.35,
    })
  );

  const pipeGreenProduct = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x317052,
      normalMap: steelLightPbr.normalMap,
      normalScale: new THREE.Vector2(0.18, 0.18),
      roughnessMap: steelLightPbr.roughnessMap,
      metalness: 0.04,
      roughness: 1.0,
      envMapIntensity: 0.35,
    })
  );

  const ceramicInsulator = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8b4a33,
      roughness: 0.18,
      metalness: 0.0,
      envMapIntensity: 0.5,
    })
  );

  const refractoryDark = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: refractoryPbr.map,
      normalMap: refractoryPbr.normalMap,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughnessMap: refractoryPbr.roughnessMap,
      metalness: 0.22,
      roughness: 1.0,
      envMapIntensity: 0.35,
    })
  );

  const corrugatedSteel = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: corrugatedPbr.map,
      normalMap: corrugatedPbr.normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap: corrugatedPbr.roughnessMap,
      metalness: 0.42,
      roughness: 1.0,
      envMapIntensity: 0.48,
    })
  );

  const concretePad = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: concretePbr.map,
      normalMap: concretePbr.normalMap,
      normalScale: new THREE.Vector2(0.24, 0.24),
      roughnessMap: concretePbr.roughnessMap,
      metalness: 0.0,
      roughness: 1.0,
      envMapIntensity: 0.25,
    })
  );

  const concreteCurb = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc8ccd2,
      map: concreteFinePbr.map,
      normalMap: concreteFinePbr.normalMap,
      normalScale: new THREE.Vector2(0.22, 0.22),
      roughnessMap: concreteFinePbr.roughnessMap,
      metalness: 0.0,
      roughness: 1.0,
      envMapIntensity: 0.25,
    })
  );

  const asphaltRoad = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: asphaltPbr.map,
      normalMap: asphaltPbr.normalMap,
      normalScale: new THREE.Vector2(0.18, 0.18),
      roughnessMap: asphaltPbr.roughnessMap,
      metalness: 0.0,
      roughness: 1.0,
      envMapIntensity: 0.2,
    })
  );

  const gravelBed = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: gravelPbr.map,
      normalMap: gravelPbr.normalMap,
      normalScale: new THREE.Vector2(0.25, 0.25),
      roughnessMap: gravelPbr.roughnessMap,
      metalness: 0.0,
      roughness: 1.0,
      envMapIntensity: 0.18,
    })
  );

  const railBallast = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: ballastPbr.map,
      normalMap: ballastPbr.normalMap,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughnessMap: ballastPbr.roughnessMap,
      metalness: 0.0,
      roughness: 1.0,
      envMapIntensity: 0.18,
    })
  );

  const terrainGround = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: terrainPbr.map,
      normalMap: terrainPbr.normalMap,
      normalScale: new THREE.Vector2(0.2, 0.2),
      roughnessMap: terrainPbr.roughnessMap,
      metalness: 0.0,
      roughness: 1.0,
      envMapIntensity: 0.18,
    })
  );

  const distantRidge = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7a6c59,
      roughness: 0.98,
      metalness: 0.0,
      envMapIntensity: 0.12,
    })
  );

  const bermEarth = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: bermPbr.map,
      normalMap: bermPbr.normalMap,
      normalScale: new THREE.Vector2(0.22, 0.22),
      roughnessMap: bermPbr.roughnessMap,
      metalness: 0.0,
      roughness: 1.0,
      envMapIntensity: 0.18,
    })
  );

  const copperCoil = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc27a38,
      metalness: 0.92,
      roughness: 0.24,
    })
  );

  const controlGlass = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x7db8da,
      metalness: 0.15,
      roughness: 0.06,
      transmission: isSoftwareGl ? 0 : 0.68,
      transparent: true,
      opacity: isSoftwareGl ? 0.55 : 0.96,
      ior: 1.52,
      thickness: 0.25,
      clearcoat: 1.0,
      envMapIntensity: 1.35,
    })
  );

  const aviationStripes = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: aviationTex,
      roughness: 0.52,
      metalness: 0.18,
    })
  );

  const hazardStripes = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: hazardTex,
      roughness: 0.55,
      metalness: 0.1,
    })
  );

  const beaconRed = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff3b30,
      emissive: 0xff2218,
      emissiveIntensity: 2.8,
      roughness: 0.2,
      metalness: 0.05,
    })
  );

  const floodLamp = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff3d0,
      emissive: 0xfde293,
      emissiveIntensity: 2.2,
      roughness: 0.15,
      metalness: 0.1,
    })
  );

  const windowWarm = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.2,
      roughness: 0.18,
      metalness: 0.1,
    })
  );

  const steamPuff = trackMat(
    new THREE.MeshBasicMaterial({
      map: steamTex,
      color: 0xeef3f8,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    })
  );

  const contactAo = trackMat(
    new THREE.MeshBasicMaterial({
      map: contactAoTex,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );

  const roadMarkingWhite = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdce2ea,
      roughness: 0.85,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
  );

  const roadMarkingYellow = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6ad14,
      roughness: 0.82,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
  );

  const waterBasin = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e4d6b,
      metalness: 0.25,
      roughness: 0.14,
      envMapIntensity: 1.3,
    })
  );

  const xrayShell = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.28,
      transparent: true,
      opacity: 0.2,
      roughness: 0.22,
      metalness: 0.55,
      depthWrite: false,
    })
  );

  const timberSleeper = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x4d3f34,
      roughness: 0.94,
      metalness: 0.02,
    })
  );

  const emberGlow = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffa73b,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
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
    railBallast,
    terrainGround,
    distantRidge,
    bermEarth,
    copperCoil,
    controlGlass,
    aviationStripes,
    hazardStripes,
    beaconRed,
    floodLamp,
    windowWarm,
    steamPuff,
    contactAo,
    roadMarkingWhite,
    roadMarkingYellow,
    waterBasin,
    xrayShell,
    ceramicInsulator,
    timberSleeper,
    emberGlow,
    dispose: () => {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
