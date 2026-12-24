import * as THREE from 'three';

/**
 * Custom GLSL atmospheric sky dome supporting:
 * - High-noon crisp daylight
 * - Golden-hour warm coastal sunset haze
 * - Blue-hour / industrial night shift with subtle horizon light pollution and starfield
 *
 * Used BOTH visually in the scene AND rendered into PMREMGenerator so every metallic tower,
 * pipe, and storage tank reflects the actual sky, sun, and horizon tones!
 */
export function createAtmosphericSkyMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenithColor: { value: new THREE.Color(0x0b1730) },
      uHorizonColor: { value: new THREE.Color(0x1f3654) },
      uGroundColor: { value: new THREE.Color(0x0b1018) },
      uSunDir: { value: new THREE.Vector3(-0.6, 0.25, 0.7).normalize() },
      uSunColor: { value: new THREE.Color(0xffd6a5) },
      uSunIntensity: { value: 0.2 },
      uStarStrength: { value: 0.85 },
      uHorizonGlow: { value: new THREE.Color(0x9a4a1b) },
      uHorizonGlowStrength: { value: 0.22 },
      uCloudOpacity: { value: 0.14 },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uZenithColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uGroundColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uSunIntensity;
      uniform float uStarStrength;
      uniform vec3 uHorizonGlow;
      uniform float uHorizonGlowStrength;
      uniform float uCloudOpacity;
      uniform float uTime;

      varying vec3 vWorldDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.02;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = dir.y;

        // Smooth zenith-to-horizon gradient
        float upMix = pow(clamp(h, 0.0, 1.0), 0.52);
        vec3 col = mix(uHorizonColor, uZenithColor, upMix);

        // Below horizon blends smoothly to dark ground hemisphere bounce
        if (h < 0.0) {
          col = mix(uHorizonColor, uGroundColor, pow(clamp(-h, 0.0, 1.0), 0.55));
        }

        // Subtle industrial horizon glow band (sodium twilight warmth at night / Mie scatter day)
        float horizonBand = exp(-abs(h - 0.02) * 8.5);
        col += uHorizonGlow * horizonBand * uHorizonGlowStrength;

        // Sun disc + soft Mie atmospheric scattering halo
        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        float sunHalo = pow(sunDot, 12.0) * 0.45 + pow(sunDot, 96.0) * 1.1;
        float sunDisc = smoothstep(0.9982, 0.9994, sunDot) * 2.6;
        col += uSunColor * (sunHalo + sunDisc) * uSunIntensity * smoothstep(-0.08, 0.06, h);

        // Soft drifting high-altitude cirrus/stratus cloud wisps
        if (h > 0.02 && uCloudOpacity > 0.01) {
          vec2 cloudUv = dir.xz / (h + 0.16) * 1.35 + vec2(uTime * 0.004, uTime * 0.0015);
          float cl = fbm(cloudUv);
          float cloudMask = smoothstep(0.46, 0.78, cl) * smoothstep(0.02, 0.22, h) * uCloudOpacity;
          vec3 cloudCol = mix(uHorizonColor * 1.25, uSunColor * 1.1, pow(sunDot, 4.0) * uSunIntensity);
          col = mix(col, cloudCol, cloudMask);
        }

        // Restrained crisp night starfield
        if (uStarStrength > 0.01 && h > 0.06) {
          vec2 starUv = floor(dir.xz / (h + 0.35) * 240.0);
          float s = hash(starUv);
          float twinkle = 0.75 + 0.25 * sin(uTime * 2.5 + s * 60.0);
          float star = smoothstep(0.9965, 1.0, s) * twinkle * smoothstep(0.06, 0.32, h);
          col += vec3(0.86, 0.92, 1.0) * star * uStarStrength * 0.9;
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * Custom GLSL volumetric turbulent flare flame shader (black-body heat gradient).
 * Replaces rigid solid cones with organic roaring industrial gas flare flames.
 */
export function createVolumetricFlameMaterial(seed = 0): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uSeed: { value: seed },
      uIntensity: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uSeed;
      varying vec2 vUv;
      varying float vHeight;
      varying float vFacing;

      void main() {
        vUv = uv;
        vHeight = clamp(uv.y, 0.0, 1.0);

        vec3 p = position;
        float sway = sin(uTime * 6.5 + vHeight * 5.0 + uSeed) * 0.32 * vHeight * vHeight;
        float swayZ = cos(uTime * 5.1 + vHeight * 4.2 + uSeed * 1.7) * 0.22 * vHeight * vHeight;
        p.x += sway;
        p.z += swayZ;

        // Slight wind shear leaning flare downstream (+X, -Z)
        p.x += vHeight * vHeight * 0.85;
        p.z -= vHeight * vHeight * 0.35;

        vec4 worldPos = modelMatrix * vec4(p, 1.0);
        vec3 worldNormal = normalize(mat3(modelMatrix) * normal);
        vec3 viewDir = normalize(cameraPosition - worldPos.xyz);
        vFacing = abs(dot(worldNormal, viewDir));

        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uSeed;
      uniform float uIntensity;
      varying vec2 vUv;
      varying float vHeight;
      varying float vFacing;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        vec2 uv = vec2(vUv.x * 4.0, vUv.y * 2.8 - uTime * 3.8 + uSeed);
        float n = noise(uv) * 0.65 + noise(uv * 2.2 + vec2(1.7, -uTime * 2.1)) * 0.35;

        // Black-body flame gradient: white-yellow base -> vivid orange -> dark crimson tip
        vec3 core = vec3(1.0, 0.96, 0.68);
        vec3 mid = vec3(1.0, 0.48, 0.06);
        vec3 tip = vec3(0.75, 0.14, 0.02);

        float temp = clamp(1.0 - vHeight * 1.1 + (n - 0.5) * 0.55, 0.0, 1.0);
        vec3 col = mix(tip, mid, smoothstep(0.05, 0.52, temp));
        col = mix(col, core, smoothstep(0.55, 0.92, temp));

        float alpha = smoothstep(0.0, 0.12, vHeight) * smoothstep(1.0, 0.25, vHeight + (n - 0.48) * 0.55);
        alpha *= pow(clamp(vFacing, 0.15, 1.0), 0.75);
        alpha = clamp(alpha * 1.15, 0.0, 1.0);

        gl_FragColor = vec4(col * (1.45 * uIntensity), alpha);
      }
    `,
  });
}

/**
 * Restrained atmospheric volumetric floodlight cone shader for high-mast poles in night shift.
 */
export function createLightConeMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(0xfde68a) },
      uOpacity: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying float vY;
      varying float vFresnel;
      void main() {
        vY = clamp(uv.y, 0.0, 1.0);
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vec3 n = normalize(mat3(modelMatrix) * normal);
        vec3 viewDir = normalize(cameraPosition - worldPos.xyz);
        vFresnel = pow(abs(dot(n, viewDir)), 1.6);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vY;
      varying float vFresnel;
      void main() {
        float fade = pow(vY, 1.8) * smoothstep(0.0, 0.18, vY) * smoothstep(1.0, 0.88, vY);
        float a = fade * vFresnel * uOpacity;
        gl_FragColor = vec4(uColor, a);
      }
    `,
  });
}
