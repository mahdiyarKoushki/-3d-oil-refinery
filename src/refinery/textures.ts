import * as THREE from 'three';

/**
 * Deterministic PRNG (Mulberry32) so every generated PBR texture is reproducible.
 */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Tileable 2D value noise field with smoothstep interpolation.
 */
function makeTileableNoise(size: number, period: number, seed: number): Float32Array {
  const rand = mulberry32(seed);
  const grid = new Float32Array(period * period);
  for (let i = 0; i < grid.length; i++) grid[i] = rand();

  const out = new Float32Array(size * size);
  const scale = period / size;

  for (let y = 0; y < size; y++) {
    const gy = y * scale;
    const y0 = Math.floor(gy) % period;
    const y1 = (y0 + 1) % period;
    const ty = gy - Math.floor(gy);
    const sy = ty * ty * (3 - 2 * ty);

    for (let x = 0; x < size; x++) {
      const gx = x * scale;
      const x0 = Math.floor(gx) % period;
      const x1 = (x0 + 1) % period;
      const tx = gx - Math.floor(gx);
      const sx = tx * tx * (3 - 2 * tx);

      const v00 = grid[y0 * period + x0];
      const v10 = grid[y0 * period + x1];
      const v01 = grid[y1 * period + x0];
      const v11 = grid[y1 * period + x1];

      const ix0 = v00 + (v10 - v00) * sx;
      const ix1 = v01 + (v11 - v01) * sx;
      out[y * size + x] = ix0 + (ix1 - ix0) * sy;
    }
  }
  return out;
}

/**
 * Multi-octave tileable fBM field in [0, 1].
 */
function makeTileableFbm(
  size: number,
  basePeriod: number,
  octaves: number,
  seed: number
): Float32Array {
  const sum = new Float32Array(size * size);
  let amp = 0.5;
  let norm = 0;
  let period = basePeriod;

  for (let o = 0; o < octaves; o++) {
    const layer = makeTileableNoise(size, Math.min(size, period), seed + o * 101);
    for (let i = 0; i < sum.length; i++) sum[i] += layer[i] * amp;
    norm += amp;
    amp *= 0.5;
    period *= 2;
  }
  for (let i = 0; i < sum.length; i++) sum[i] /= norm;
  return sum;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

/**
 * Converts a normalized [0, 1] tileable heightfield into a tangent-space OpenGL normal map Canvas.
 */
function heightToNormalCanvas(
  height: Float32Array,
  size: number,
  strength: number
): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(size, size);
  const img = ctx.createImageData(size, size);
  const d = img.data;

  const sample = (x: number, y: number): number => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return height[wy * size + wx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Sobel filter for crisp micro-relief
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;

      const invLen = 1.0 / Math.sqrt(dx * dx + dy * dy + dz * dz);
      const idx = (y * size + x) * 4;
      d[idx] = Math.round(((-dx * invLen) * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round(((dy * invLen) * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round(((dz * invLen) * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
  wrap: THREE.Wrapping = THREE.RepeatWrapping
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = wrap;
  tex.wrapT = wrap;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

export interface PbrMapSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  metalnessMap?: THREE.CanvasTexture;
  aoMap?: THREE.CanvasTexture;
  alphaMap?: THREE.CanvasTexture;
}

function clampByte(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)));
}

/**
 * Brushed & riveted aluminum thermal insulation jacketing for columns, drums, and insulated pipes.
 */
export function buildCladdingPbr(anisotropy: number, repeatX = 3, repeatY = 6): PbrMapSet {
  const size = 512;
  const fbm = makeTileableFbm(size, 8, 4, 2101);
  const grime = makeTileableFbm(size, 4, 3, 2203);
  const height = new Float32Array(size * size);

  const [aC, aCtx] = makeCanvas(size, size);
  const [rC, rCtx] = makeCanvas(size, size);
  const [mC, mCtx] = makeCanvas(size, size);
  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const mImg = mCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const seamY = y % 64;
    const isHSeam = seamY < 3;
    const isHBevel = seamY === 3 || seamY === 4;
    const rowStreak = Math.sin(y * 1.45) * 0.5 + 0.5;
    const panelShade = ((Math.floor(y / 64) * 37) % 13) - 6;

    for (let x = 0; x < size; x++) {
      const idx = y * size + x;
      const pIdx = idx * 4;
      const seamX = x % 128;
      const isVSeam = seamX < 2;

      const brush = (rowStreak * 0.35 + fbm[idx] * 0.65) - 0.5;
      const dust = Math.max(0, grime[idx] - 0.56) * 1.45;
      const panelVar = ((Math.floor(x / 128) * 19 + panelShade) % 15) - 7;

      // Subtle vertical weathering near seams
      const seamWeather = seamY < 14 ? (1 - seamY / 14) * grime[idx] * 0.22 : 0;

      // Measured PBR: weathered dull industrial aluminum (never mirror-chrome sparkle)
      let hVal = 0.5 + brush * 0.05;
      let baseR = 204 + panelVar + brush * 10 - dust * 36 - seamWeather * 36;
      let baseG = 209 + panelVar + brush * 10 - dust * 33 - seamWeather * 33;
      let baseB = 214 + panelVar + brush * 10 - dust * 28 - seamWeather * 28;
      let rough = 0.42 + fbm[idx] * 0.16 + dust * 0.30 + seamWeather * 0.20;
      let metal = Math.max(0.12, 0.72 - dust * 0.58 - seamWeather * 0.35);

      if (isHSeam || isVSeam) {
        hVal = 0.22;
        baseR *= 0.58;
        baseG *= 0.58;
        baseB *= 0.6;
        rough = 0.82;
        metal = 0.15;
      } else if (isHBevel) {
        hVal = 0.68;
        baseR += 8;
        baseG += 8;
        baseB += 8;
        rough = 0.38;
        metal = 0.76;
      }

      // Rivets along horizontal lap seams
      const rx = (x + 16) % 32 - 16;
      const ry = seamY - 9;
      const rd2 = rx * rx + ry * ry;
      if (rd2 < 6.25) {
        hVal = 0.8;
        baseR = 218;
        baseG = 222;
        baseB = 226;
        rough = 0.38;
        metal = 0.78;
      }

      height[idx] = hVal;
      aImg.data[pIdx] = clampByte(baseR);
      aImg.data[pIdx + 1] = clampByte(baseG);
      aImg.data[pIdx + 2] = clampByte(baseB);
      aImg.data[pIdx + 3] = 255;

      const rb = clampByte(Math.min(1, rough) * 255);
      rImg.data[pIdx] = rb;
      rImg.data[pIdx + 1] = rb;
      rImg.data[pIdx + 2] = rb;
      rImg.data[pIdx + 3] = 255;

      const mb = clampByte(Math.min(1, metal) * 255);
      mImg.data[pIdx] = mb;
      mImg.data[pIdx + 1] = mb;
      mImg.data[pIdx + 2] = mb;
      mImg.data[pIdx + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  mCtx.putImageData(mImg, 0, 0);
  const nC = heightToNormalCanvas(height, size, 2.2);

  return {
    map: finalizeTexture(aC, anisotropy, true, repeatX, repeatY),
    normalMap: finalizeTexture(nC, anisotropy, false, repeatX, repeatY),
    roughnessMap: finalizeTexture(rC, anisotropy, false, repeatX, repeatY),
    metalnessMap: finalizeTexture(mC, anisotropy, false, repeatX, repeatY),
  };
}

/**
 * Welded painted steel plate courses for API 650 storage tanks and Horton spheres.
 */
export function buildTankShellPbr(anisotropy: number): PbrMapSet {
  const size = 512;
  const fbm = makeTileableFbm(size, 6, 4, 3109);
  const rust = makeTileableFbm(size, 10, 4, 3221);
  const height = new Float32Array(size * size);

  const [aC, aCtx] = makeCanvas(size, size);
  const [rC, rCtx] = makeCanvas(size, size);
  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const courseIdx = Math.floor(y / 64);
    const localY = y % 64;
    const isWeldH = localY < 3;
    const baseShade = ((courseIdx * 17) % 10) - 5;

    for (let x = 0; x < size; x++) {
      const idx = y * size + x;
      const pIdx = idx * 4;
      const seamX = (x + courseIdx * 64) % 128;
      const isWeldV = seamX < 2;

      // Subtle vertical rain & dust streaking down tank shell
      const streak = Math.sin(x * 0.14 + courseIdx) * 0.5 + 0.5;
      const weather = Math.max(0, (fbm[idx] * 0.7 + streak * 0.3) - 0.58) * 1.4;
      // Very restrained light rust bleed only right below horizontal welds
      const belowWeld = localY >= 3 && localY < 16 ? (1 - localY / 16) : 0;
      const rustAmt = Math.max(0, rust[idx] - 0.68) * 2.6 * belowWeld;

      // Subtle bottom splash grime
      const bottomGrime = y > size - 56 ? ((y - (size - 56)) / 56) * fbm[idx] * 0.45 : 0;

      let r = 228 + baseShade - weather * 26 - bottomGrime * 46;
      let g = 232 + baseShade - weather * 24 - bottomGrime * 46;
      let b = 236 + baseShade - weather * 20 - bottomGrime * 44;

      if (rustAmt > 0.01) {
        const k = Math.min(0.45, rustAmt);
        r = r * (1 - k) + 128 * k;
        g = g * (1 - k) + 78 * k;
        b = b * (1 - k) + 46 * k;
      }

      let hVal = 0.5 + (fbm[idx] - 0.5) * 0.04;
      let rough = 0.64 + fbm[idx] * 0.14 + weather * 0.14 + bottomGrime * 0.18;

      if (isWeldH || isWeldV) {
        hVal = 0.72;
        r -= 16;
        g -= 16;
        b -= 15;
        rough = 0.78;
      }

      height[idx] = hVal;
      aImg.data[pIdx] = clampByte(r);
      aImg.data[pIdx + 1] = clampByte(g);
      aImg.data[pIdx + 2] = clampByte(b);
      aImg.data[pIdx + 3] = 255;

      const rb = clampByte(rough * 255);
      rImg.data[pIdx] = rb;
      rImg.data[pIdx + 1] = rb;
      rImg.data[pIdx + 2] = rb;
      rImg.data[pIdx + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  const nC = heightToNormalCanvas(height, size, 1.8);

  return {
    map: finalizeTexture(aC, anisotropy, true, 4, 2),
    normalMap: finalizeTexture(nC, anisotropy, false, 4, 2),
    roughnessMap: finalizeTexture(rC, anisotropy, false, 4, 2),
  };
}

/**
 * Painted industrial structural steel with subtle edge wear, micro-pitting, and bolt grime.
 */
export function buildStructuralSteelPbr(anisotropy: number, baseRgb: [number, number, number]): PbrMapSet {
  const size = 256;
  const fbm = makeTileableFbm(size, 6, 4, 4111 + baseRgb[0]);
  const fine = makeTileableFbm(size, 16, 3, 4219);
  const height = new Float32Array(size * size);

  const [aC, aCtx] = makeCanvas(size, size);
  const [rC, rCtx] = makeCanvas(size, size);
  const [mC, mCtx] = makeCanvas(size, size);
  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const mImg = mCtx.createImageData(size, size);

  for (let i = 0; i < size * size; i++) {
    const pIdx = i * 4;
    const mod = (fbm[i] - 0.5) * 28 + (fine[i] - 0.5) * 14;
    const rustSpeck = Math.max(0, fbm[i] - 0.72) * 1.1;
    const exposedChip = Math.max(0, fine[i] - 0.78) * 3.5;

    let r = baseRgb[0] + mod;
    let g = baseRgb[1] + mod;
    let b = baseRgb[2] + mod;
    // Per blender-pbr-materials: painted steel is dielectric (0); bare chips expose metal (~0.88)
    let metal = Math.min(0.9, 0.08 + exposedChip * 0.78);

    if (rustSpeck > 0.01) {
      const k = Math.min(0.32, rustSpeck);
      r = r * (1 - k) + 122 * k;
      g = g * (1 - k) + 74 * k;
      b = b * (1 - k) + 42 * k;
      metal = 0.02;
    }

    height[i] = 0.5 + (fine[i] - 0.5) * 0.16 + (fbm[i] - 0.5) * 0.1;
    const rough = Math.max(0.46, Math.min(0.95, 0.58 + fbm[i] * 0.22 + rustSpeck * 0.22 - exposedChip * 0.12));

    aImg.data[pIdx] = clampByte(r);
    aImg.data[pIdx + 1] = clampByte(g);
    aImg.data[pIdx + 2] = clampByte(b);
    aImg.data[pIdx + 3] = 255;

    const rb = clampByte(rough * 255);
    rImg.data[pIdx] = rb;
    rImg.data[pIdx + 1] = rb;
    rImg.data[pIdx + 2] = rb;
    rImg.data[pIdx + 3] = 255;

    const mb = clampByte(metal * 255);
    mImg.data[pIdx] = mb;
    mImg.data[pIdx + 1] = mb;
    mImg.data[pIdx + 2] = mb;
    mImg.data[pIdx + 3] = 255;
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  mCtx.putImageData(mImg, 0, 0);
  const nC = heightToNormalCanvas(height, size, 1.5);

  return {
    map: finalizeTexture(aC, anisotropy, true, 2, 2),
    normalMap: finalizeTexture(nC, anisotropy, false, 2, 2),
    roughnessMap: finalizeTexture(rC, anisotropy, false, 2, 2),
    metalnessMap: finalizeTexture(mC, anisotropy, false, 2, 2),
  };
}

/**
 * See-through industrial open steel bar grating with alpha cutout + crisp bar normal map.
 */
export function buildGratingPbr(anisotropy: number): PbrMapSet {
  const size = 256;
  const [aC, aCtx] = makeCanvas(size, size);
  const [alC, alCtx] = makeCanvas(size, size);
  const [rC, rCtx] = makeCanvas(size, size);
  const height = new Float32Array(size * size);

  aCtx.fillStyle = '#3b4754';
  aCtx.fillRect(0, 0, size, size);
  alCtx.fillStyle = '#000000';
  alCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#9a9a9a';
  rCtx.fillRect(0, 0, size, size);

  // Bearing bars (dense vertical) + cross rods (spaced horizontal)
  for (let y = 0; y < size; y++) {
    const isCross = y % 32 < 6;
    for (let x = 0; x < size; x++) {
      const isBearing = x % 16 < 5;
      const idx = y * size + x;
      if (isBearing || isCross) {
        height[idx] = isBearing ? 0.9 : 0.72;
        const shade = isBearing ? 86 : 68;
        aCtx.fillStyle = `rgb(${shade},${shade + 8},${shade + 16})`;
        aCtx.fillRect(x, y, 1, 1);
        alCtx.fillStyle = '#ffffff';
        alCtx.fillRect(x, y, 1, 1);
        rCtx.fillStyle = isBearing ? '#6e6e6e' : '#8a8a8a';
        rCtx.fillRect(x, y, 1, 1);
      } else {
        height[idx] = 0.0;
      }
    }
  }

  const nC = heightToNormalCanvas(height, size, 2.8);

  return {
    map: finalizeTexture(aC, anisotropy, true, 6, 6),
    normalMap: finalizeTexture(nC, anisotropy, false, 6, 6),
    roughnessMap: finalizeTexture(rC, anisotropy, false, 6, 6),
    alphaMap: finalizeTexture(alC, anisotropy, false, 6, 6),
  };
}

/**
 * Expansion-jointed industrial reinforced concrete pad with aggregate, oil stains, and joint AO.
 */
export function buildConcretePbr(anisotropy: number, repeatX = 6, repeatY = 6): PbrMapSet {
  const size = 512;
  const fbm = makeTileableFbm(size, 6, 4, 5107);
  const agg = makeTileableFbm(size, 24, 3, 5209);
  const stain = makeTileableFbm(size, 4, 3, 5303);
  const height = new Float32Array(size * size);

  const [aC, aCtx] = makeCanvas(size, size);
  const [rC, rCtx] = makeCanvas(size, size);
  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const jy = y % 128;
    const isJointY = jy < 2 || jy > 126;
    for (let x = 0; x < size; x++) {
      const idx = y * size + x;
      const pIdx = idx * 4;
      const jx = x % 128;
      const isJointX = jx < 2 || jx > 126;

      const slabVar = (((Math.floor(x / 128) * 13 + Math.floor(y / 128) * 29) % 14) - 7);
      const oilStain = Math.max(0, stain[idx] - 0.65) * 1.9;
      const speckle = (agg[idx] - 0.5) * 32;

      let base = 122 + slabVar + (fbm[idx] - 0.5) * 24 + speckle - oilStain * 38;
      let hVal = 0.5 + (agg[idx] - 0.5) * 0.28 + (fbm[idx] - 0.5) * 0.14;
      let rough = 0.84 + (agg[idx] - 0.5) * 0.16 - oilStain * 0.35;

      // Subtle bevel darkening near joints
      const distJoint = Math.min(jx, 128 - jx, jy, 128 - jy);
      if (distJoint < 7) {
        const k = (7 - distJoint) / 7;
        base -= k * 14;
        rough += k * 0.06;
      }

      if (isJointX || isJointY) {
        base = 44 + agg[idx] * 18;
        hVal = 0.08;
        rough = 0.96;
      }

      height[idx] = hVal;
      aImg.data[pIdx] = clampByte(base);
      aImg.data[pIdx + 1] = clampByte(base + 2);
      aImg.data[pIdx + 2] = clampByte(base + 4);
      aImg.data[pIdx + 3] = 255;

      const rb = clampByte(Math.max(0.25, Math.min(1, rough)) * 255);
      rImg.data[pIdx] = rb;
      rImg.data[pIdx + 1] = rb;
      rImg.data[pIdx + 2] = rb;
      rImg.data[pIdx + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  const nC = heightToNormalCanvas(height, size, 2.4);

  return {
    map: finalizeTexture(aC, anisotropy, true, repeatX, repeatY),
    normalMap: finalizeTexture(nC, anisotropy, false, repeatX, repeatY),
    roughnessMap: finalizeTexture(rC, anisotropy, false, repeatX, repeatY),
  };
}

/**
 * Weathered industrial asphalt without stretched painted lines (lines added as crisp decals/ribbons).
 */
export function buildAsphaltPbr(anisotropy: number): PbrMapSet {
  const size = 512;
  const fbm = makeTileableFbm(size, 6, 4, 6113);
  const fine = makeTileableFbm(size, 32, 3, 6229);
  const height = new Float32Array(size * size);

  const [aC, aCtx] = makeCanvas(size, size);
  const [rC, rCtx] = makeCanvas(size, size);
  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = y * size + x;
      const pIdx = idx * 4;
      const agg = (fine[idx] - 0.5) * 16;
      const patch = (fbm[idx] - 0.5) * 14;
      const v = 40 + agg + patch;
      // Matte dry asphalt with very subtle tire-path variation (zero wet glitter)
      const tireTrack = Math.exp(-Math.pow((x / size - 0.3) * 6, 2)) + Math.exp(-Math.pow((x / size - 0.7) * 6, 2));
      const rough = 0.94 - tireTrack * 0.05 + (fine[idx] - 0.5) * 0.06;

      height[idx] = 0.5 + (fine[idx] - 0.5) * 0.22;
      aImg.data[pIdx] = clampByte(v);
      aImg.data[pIdx + 1] = clampByte(v + 2);
      aImg.data[pIdx + 2] = clampByte(v + 4);
      aImg.data[pIdx + 3] = 255;

      const rb = clampByte(Math.max(0.84, Math.min(1, rough)) * 255);
      rImg.data[pIdx] = rb;
      rImg.data[pIdx + 1] = rb;
      rImg.data[pIdx + 2] = rb;
      rImg.data[pIdx + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  const nC = heightToNormalCanvas(height, size, 1.0);

  return {
    map: finalizeTexture(aC, anisotropy, true, 12, 1),
    normalMap: finalizeTexture(nC, anisotropy, false, 12, 1),
    roughnessMap: finalizeTexture(rC, anisotropy, false, 12, 1),
  };
}

/**
 * Crushed gravel / stone ballast / arid coastal terrain PBR generator.
 */
export function buildGroundPbr(
  anisotropy: number,
  baseRgb: [number, number, number],
  repeat: number,
  seed: number,
  roughBase = 0.94,
  normalStrength = 3.0
): PbrMapSet {
  const size = 512;
  const fbm = makeTileableFbm(size, 6, 4, seed);
  const stones = makeTileableFbm(size, 28, 3, seed + 77);
  const height = new Float32Array(size * size);

  const [aC, aCtx] = makeCanvas(size, size);
  const [rC, rCtx] = makeCanvas(size, size);
  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);

  for (let i = 0; i < size * size; i++) {
    const pIdx = i * 4;
    const tone = (fbm[i] - 0.5) * 24 + (stones[i] - 0.5) * 24;
    const rough = Math.max(0.88, Math.min(1, roughBase + (stones[i] - 0.5) * 0.08));

    height[i] = stones[i] * 0.45 + fbm[i] * 0.55;
    aImg.data[pIdx] = clampByte(baseRgb[0] + tone);
    aImg.data[pIdx + 1] = clampByte(baseRgb[1] + tone * 0.96);
    aImg.data[pIdx + 2] = clampByte(baseRgb[2] + tone * 0.9);
    aImg.data[pIdx + 3] = 255;

    const rb = clampByte(rough * 255);
    rImg.data[pIdx] = rb;
    rImg.data[pIdx + 1] = rb;
    rImg.data[pIdx + 2] = rb;
    rImg.data[pIdx + 3] = 255;
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  const nC = heightToNormalCanvas(height, size, Math.min(1.4, normalStrength));

  return {
    map: finalizeTexture(aC, anisotropy, true, repeat, repeat),
    normalMap: finalizeTexture(nC, anisotropy, false, repeat, repeat),
    roughnessMap: finalizeTexture(rC, anisotropy, false, repeat, repeat),
  };
}

/**
 * Corrugated steel roofing & cooling tower louver siding with full normal map.
 */
export function buildCorrugatedPbr(anisotropy: number, baseRgb: [number, number, number]): PbrMapSet {
  const size = 256;
  const fbm = makeTileableFbm(size, 6, 3, 7109);
  const height = new Float32Array(size * size);

  const [aC, aCtx] = makeCanvas(size, size);
  const [rC, rCtx] = makeCanvas(size, size);
  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = y * size + x;
      const pIdx = idx * 4;
      const rib = Math.sin((x / 16) * Math.PI * 2) * 0.5 + 0.5;
      const shade = (rib - 0.5) * 34 + (fbm[idx] - 0.5) * 16;

      height[idx] = rib * 0.88 + fbm[idx] * 0.12;
      aImg.data[pIdx] = clampByte(baseRgb[0] + shade);
      aImg.data[pIdx + 1] = clampByte(baseRgb[1] + shade);
      aImg.data[pIdx + 2] = clampByte(baseRgb[2] + shade);
      aImg.data[pIdx + 3] = 255;

      const rough = clampByte((0.40 + fbm[idx] * 0.18 + (1 - rib) * 0.12) * 255);
      rImg.data[pIdx] = rough;
      rImg.data[pIdx + 1] = rough;
      rImg.data[pIdx + 2] = rough;
      rImg.data[pIdx + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  const nC = heightToNormalCanvas(height, size, 3.6);

  return {
    map: finalizeTexture(aC, anisotropy, true, 5, 2),
    normalMap: finalizeTexture(nC, anisotropy, false, 5, 2),
    roughnessMap: finalizeTexture(rC, anisotropy, false, 5, 2),
  };
}

/**
 * Red/white aviation obstruction stripes for tall flare stacks and chimneys.
 */
export function buildAviationStripeTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const bands = 4;
  const bh = 256 / bands;
  for (let i = 0; i < bands; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#dc2626' : '#f1f5f9';
    ctx.fillRect(0, i * bh, 256, bh);
  }
  return finalizeTexture(c, anisotropy, true, 1, 1);
}

/**
 * Yellow/black diagonal industrial hazard warning stripe texture.
 */
export function buildHazardStripeTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 64);
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#111827';
  for (let x = -64; x < 320; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x + 24, 64);
    ctx.lineTo(x + 56, 0);
    ctx.lineTo(x + 32, 0);
    ctx.closePath();
    ctx.fill();
  }
  return finalizeTexture(c, anisotropy, true, 4, 1);
}

/**
 * Radial soft contact Ambient Occlusion shadow texture placed directly under large tanks,
 * columns, silos, and buildings to eliminate floating appearance.
 */
export function buildContactAoTexture(): THREE.CanvasTexture {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 124);
  grad.addColorStop(0.0, 'rgba(6, 10, 16, 0.72)');
  grad.addColorStop(0.55, 'rgba(6, 10, 16, 0.42)');
  grad.addColorStop(0.85, 'rgba(6, 10, 16, 0.14)');
  grad.addColorStop(1.0, 'rgba(6, 10, 16, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Soft fBM billowing steam cloud puff texture (alpha billboard sprite).
 */
export function buildSteamPuffTexture(): THREE.CanvasTexture {
  const size = 256;
  const fbm = makeTileableFbm(size, 4, 4, 8821);
  const [c, ctx] = makeCanvas(size, size);
  const img = ctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = y * size + x;
      const pIdx = idx * 4;
      const dx = (x - 128) / 128;
      const dy = (y - 128) / 128;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const radial = Math.max(0, 1 - dist * 1.05);
      const cloud = Math.max(0, radial * radial * (0.45 + fbm[idx] * 0.9));

      const shade = 232 + Math.round(fbm[idx] * 22);
      img.data[pIdx] = clampByte(shade);
      img.data[pIdx + 1] = clampByte(shade + 2);
      img.data[pIdx + 2] = clampByte(shade + 6);
      img.data[pIdx + 3] = clampByte(Math.min(1, cloud * 0.9) * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Creates a crisp industrial stencil decal texture (e.g. "TK-401", "AFTAB OIL").
 */
export function createStencilTexture(
  label: string,
  sublabel?: string,
  color = '#0f172a'
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 160);
  ctx.clearRect(0, 0, 512, 160);

  // Subtle horizontal safety band accent
  ctx.fillStyle = 'rgba(217, 119, 6, 0.85)';
  ctx.fillRect(60, 112, 392, 8);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.font = '800 84px "JetBrains Mono", monospace';
  ctx.fillText(label, 256, 62);

  if (sublabel) {
    ctx.fillStyle = '#334155';
    ctx.font = '600 28px "JetBrains Mono", monospace';
    ctx.fillText(sublabel, 256, 138);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Draws the Persian bilingual control room / facility safety sign.
 */
export function createControlSignTexture(title: string, subtitle: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(768, 192);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 768, 192);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 752, 176);

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 54px "Vazirmatn", Tahoma, sans-serif';
  ctx.fillText(title, 384, 72);

  ctx.fillStyle = '#fbbf24';
  ctx.font = '600 28px "JetBrains Mono", "Vazirmatn", sans-serif';
  ctx.fillText(subtitle, 384, 134);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    document.fonts.ready.then(() => {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 768, 192);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 8;
      ctx.strokeRect(8, 8, 752, 176);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 54px "Vazirmatn", Tahoma, sans-serif';
      ctx.fillText(title, 384, 72);
      ctx.fillStyle = '#fbbf24';
      ctx.font = '600 28px "JetBrains Mono", "Vazirmatn", sans-serif';
      ctx.fillText(subtitle, 384, 134);
      tex.needsUpdate = true;
    });
  }
  tex.needsUpdate = true;
  return tex;
}
