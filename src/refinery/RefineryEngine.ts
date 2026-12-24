import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { SunLight } from 'three/addons/lights/SunLight.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  buildSiteEnvironment,
  type MovingTankerTrack,
} from './builders/buildSiteEnvironment';
import {
  type PersonnelSystem,
  updatePersonnel,
} from './builders/buildPersonnel';
import { buildAlkylationUnit } from './builders/units/buildAlkylationUnit';
import { buildCduVduUnit } from './builders/units/buildCduVduUnit';
import { buildFccUnit } from './builders/units/buildFccUnit';
import { buildHydroReformerUnit } from './builders/units/buildHydroReformerUnit';
import { buildLoadingTerminalUnit } from './builders/units/buildLoadingTerminalUnit';
import { buildSulfurUnit } from './builders/units/buildSulfurUnit';
import { buildTankFarmUnit } from './builders/units/buildTankFarmUnit';
import {
  buildUtilitiesFlareUnit,
  type UtilitiesAnimations,
} from './builders/units/buildUtilitiesFlareUnit';
import {
  getCameraPreset,
  OVERVIEW_CAMERA,
  REFINERY_UNIT_LIST,
  REFINERY_UNITS,
} from './engineeringModel';
import { createRefineryMaterials, type RefineryMaterials } from './materials';
import { ProcessFlowOverlay } from './processFlow';
import { createAtmosphericSkyMaterial } from './shaders';
import type {
  CameraFocusId,
  CameraMode,
  LayerVisibility,
  LightingPreset,
  QualityPreset,
  RefineryUnitId,
} from './types';

export interface ProjectedLabel {
  id: RefineryUnitId;
  code: string;
  shortName: string;
  x: number;
  y: number;
  visible: boolean;
}

export interface EngineCallbacks {
  onSelectUnit: (unitId: RefineryUnitId | null) => void;
  onHoverUnit: (unitId: RefineryUnitId | null) => void;
  onLabelsUpdate: (labels: ProjectedLabel[]) => void;
  onContextLost: (lost: boolean) => void;
  onProgress?: (pct: number, status: string) => void;
}

// Pre-allocated scratch math helpers (zero GC inside animation loop)
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _pointerNdc = new THREE.Vector2();
const _steamPos = new THREE.Vector3();
const _steamScale = new THREE.Vector3();
const _steamMat4 = new THREE.Matrix4();
const _emberPos = new THREE.Vector3();
const _emberScale = new THREE.Vector3();
const _emberMat4 = new THREE.Matrix4();
const _truckPos = new THREE.Vector3();
const _truckTan = new THREE.Vector3();
const _identityQuat = new THREE.Quaternion();
const _moveForward = new THREE.Vector3();
const _moveRight = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);

function detectSoftwareWebGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class RefineryEngine {
  public readonly isSoftwareGl: boolean;
  private readonly container: HTMLElement;
  private readonly callbacks: EngineCallbacks;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly controls: OrbitControls;
  private readonly materials: RefineryMaterials;
  private readonly skyMesh: THREE.Mesh;
  private readonly skyMaterial: THREE.ShaderMaterial;
  private readonly pmremGenerator: THREE.PMREMGenerator;
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly keyLight: SunLight;
  private readonly rimLight: THREE.DirectionalLight;
  private readonly nightLights: THREE.PointLight[];
  private readonly lightConeMaterial: THREE.ShaderMaterial;
  private readonly unitGroups: Record<RefineryUnitId, THREE.Group>;
  private readonly pipesGroup: THREE.Group;
  private readonly siteGroup: THREE.Group;
  private readonly processFlow: ProcessFlowOverlay;
  private readonly utilitiesAnim: UtilitiesAnimations;
  private readonly allFanRotors: THREE.Object3D[] = [];
  private readonly truckLoopCurve: THREE.CurvePath<THREE.Vector3>;
  private readonly movingTrucks: MovingTankerTrack[];
  private readonly personnel: PersonnelSystem;
  private readonly signMaterial: THREE.MeshStandardMaterial;
  private readonly disposeSiteExtra: () => void;
  private readonly raycaster = new THREE.Raycaster();
  private readonly interactables: THREE.Object3D[] = [];
  private readonly shellMeshes: Array<{ mesh: THREE.Mesh; originalMat: THREE.Material }> = [];
  private readonly highlightGroup: THREE.Group;
  private readonly highlightMat: THREE.LineBasicMaterial;
  private readonly composer: EffectComposer;
  private readonly bloomPass: UnrealBloomPass;

  private currentLighting: LightingPreset = 'golden-hour';
  private currentQuality: QualityPreset;
  private cameraMode: CameraMode = 'orbit';
  private readonly keysPressed = new Set<string>();
  private startTime = performance.now();
  private lastTickTime = performance.now();
  private frameCount = 0;
  private frameId = 0;
  private disposed = false;
  private cameraAnimating = false;
  private labelsEnabled = false;
  private lastLabelEmit = 0;
  private lastHoverCheck = 0;
  private pointerDownPos = { x: 0, y: 0 };

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGl();
    this.currentQuality = this.isSoftwareGl ? 'low' : 'high';

    callbacks.onProgress?.(10, 'راه‌اندازی موتور رندر WebGL...');

    // 1. WebGLRenderer configuration
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    // Per threejs-lighting (r182+): PCFSoftShadowMap is deprecated on WebGLRenderer
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    const aspect = width / height;
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.dataset.testid = 'refinery-webgl-canvas';
    this.renderer.domElement.dataset.backend = this.isSoftwareGl ? 'webgl2-software' : 'webgl2-hw';
    container.appendChild(this.renderer.domElement);

    // 2. Scene, Camera & OrbitControls
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b1526);
    this.scene.fog = new THREE.FogExp2(0x0f1d33, 0.00145);

    this.camera = new THREE.PerspectiveCamera(aspect < 1 ? 60 : 44, aspect, 0.5, 2200);
    this.camera.position.set(...OVERVIEW_CAMERA.position);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...OVERVIEW_CAMERA.target);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.maxPolarAngle = Math.PI * 0.492;
    this.controls.minDistance = 8;
    this.controls.maxDistance = 460;
    this.controls.update();

    this.controls.addEventListener('start', () => {
      this.cameraAnimating = false;
    });

    // 3. Atmospheric GLSL Sky Dome + Dynamic PMREM Generator
    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.pmremGenerator.compileCubemapShader();

    this.skyMaterial = createAtmosphericSkyMaterial();
    const skyGeo = new THREE.SphereGeometry(1400, 32, 20);
    this.skyMesh = new THREE.Mesh(skyGeo, this.skyMaterial);
    this.skyMesh.frustumCulled = false;
    this.scene.add(this.skyMesh);

    // 4. Lighting Rig — Native r186+ Cascaded SunLight (CSM) for crisp close-up & wide shadows
    this.hemiLight = new THREE.HemisphereLight(0x88b4e6, 0x262c38, 0.72);
    this.scene.add(this.hemiLight);

    this.keyLight = new SunLight(0xfff1d6, 2.2);
    this.keyLight.position.set(-140, 88, 120);
    this.keyLight.castShadow = !this.isSoftwareGl;
    const cascadeRes = this.currentQuality === 'high' ? 2048 : 1024;
    this.keyLight.shadow.mapSize.set(cascadeRes, cascadeRes);
    this.keyLight.shadow.camera.near = 1.0;
    this.keyLight.shadow.camera.far = 420;
    this.keyLight.shadow.bias = -0.00035;
    this.keyLight.shadow.normalBias = 0.04;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x60a5fa, 0.75);
    this.rimLight.position.set(145, 62, -115);
    this.scene.add(this.rimLight);

    // 5. Crisp MSAA Selective Post-Processing Pipeline (eliminates jagged edges & halo glare)
    const composerTarget = new THREE.WebGLRenderTarget(width, height, {
      type: THREE.HalfFloatType,
      samples: this.isSoftwareGl ? 0 : 4,
    });
    this.composer = new EffectComposer(this.renderer, composerTarget);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.08,
      0.22,
      1.95
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    // 6. Generate multi-channel PBR textures & materials
    callbacks.onProgress?.(32, 'تولید بافت‌های PBR و متریال‌های صنعتی...');
    const maxAniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this.materials = createRefineryMaterials(maxAniso, this.isSoftwareGl);

    // 7. Build site environment & all 8 refinery complexes
    callbacks.onProgress?.(58, 'ساخت زیرساخت سایت، پایپ‌رک و دروازه ورودی...');
    const site = buildSiteEnvironment(this.materials);
    this.siteGroup = site.siteGroup;
    this.pipesGroup = site.pipesGroup;
    this.nightLights = site.nightLights;
    this.lightConeMaterial = site.lightConeMaterial;
    this.truckLoopCurve = site.truckLoopCurve;
    this.movingTrucks = site.movingTrucks;
    this.personnel = site.personnel;
    this.signMaterial = site.signMaterial;
    this.disposeSiteExtra = site.disposeExtra;
    this.scene.add(this.siteGroup);
    this.scene.add(this.pipesGroup);

    callbacks.onProgress?.(78, 'مونتاژ ۸ مجتمع فرآیندی، مخازن و سیستم فلر...');
    const cdu = buildCduVduUnit(this.materials);
    const fcc = buildFccUnit(this.materials);
    const reformer = buildHydroReformerUnit(this.materials);
    const alkylation = buildAlkylationUnit(this.materials);
    const sulfur = buildSulfurUnit(this.materials);
    const tankFarm = buildTankFarmUnit(this.materials);
    const loadingTerminal = buildLoadingTerminalUnit(this.materials);
    const utilities = buildUtilitiesFlareUnit(this.materials);
    this.utilitiesAnim = utilities.animations;

    this.allFanRotors.push(
      ...utilities.animations.fanRotors,
      ...alkylation.airCoolerFans
    );

    this.unitGroups = {
      'cdu-vdu': cdu,
      fcc,
      'hydro-reformer': reformer,
      alkylation: alkylation.group,
      'sulfur-recovery': sulfur,
      'tank-farm': tankFarm,
      'loading-terminal': loadingTerminal,
      'utilities-flare': utilities.group,
    };

    for (const unitSpec of REFINERY_UNIT_LIST) {
      const grp = this.unitGroups[unitSpec.id];
      this.scene.add(grp);

      grp.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const m = child as THREE.Mesh;
          if (m.userData.isShell && !Array.isArray(m.material)) {
            this.shellMeshes.push({ mesh: m, originalMat: m.material });
          }
        }
      });

      const { minX, maxX, minZ, maxZ } = unitSpec.padBounds;
      const proxyGeo = new THREE.BoxGeometry(maxX - minX, 38, maxZ - minZ);
      const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
      const proxy = new THREE.Mesh(proxyGeo, proxyMat);
      proxy.position.set((minX + maxX) * 0.5, 19, (minZ + maxZ) * 0.5);
      proxy.userData.unitId = unitSpec.id;
      this.scene.add(proxy);
      this.interactables.push(proxy);
    }

    // 8. Crisp Rectangular Perimeter Selection Highlight Frame
    this.highlightGroup = new THREE.Group();
    this.highlightMat = new THREE.LineBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.95,
    });
    const rectPts = [
      new THREE.Vector3(-0.5, 0, -0.5),
      new THREE.Vector3(0.5, 0, -0.5),
      new THREE.Vector3(0.5, 0, 0.5),
      new THREE.Vector3(-0.5, 0, 0.5),
      new THREE.Vector3(-0.5, 0, -0.5),
    ];
    const rectGeo = new THREE.BufferGeometry().setFromPoints(rectPts);
    const rectLine = new THREE.Line(rectGeo, this.highlightMat);
    this.highlightGroup.add(rectLine);
    const rectLine2 = rectLine.clone();
    rectLine2.position.y = 0.35;
    this.highlightGroup.add(rectLine2);
    this.highlightGroup.visible = false;
    this.scene.add(this.highlightGroup);

    // 9. Process Flow Overlay (enabled by default)
    this.processFlow = new ProcessFlowOverlay();
    this.scene.add(this.processFlow.group);

    callbacks.onProgress?.(92, 'تنظیم نورپردازی اتمسفریک و بازتاب‌های محیطی...');
    this.setLightingPreset('golden-hour');

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.emitLabels(true);
    callbacks.onProgress?.(100, 'آماده نمایش');
    this.tick();
  }

  /**
   * Bakes the live atmospheric sky dome directly into a PMREM environment map
   * so all metallic jacketing, galvanized pipes, tanks, and glass reflect the true sky.
   */
  private bakeEnvironmentFromSky(): void {
    const envScene = new THREE.Scene();
    const envSky = new THREE.Mesh(
      new THREE.SphereGeometry(50, 24, 16),
      this.skyMaterial
    );
    envScene.add(envSky);

    const nextRt = this.pmremGenerator.fromScene(envScene, 0.04);
    envSky.geometry.dispose();

    if (this.envRenderTarget) {
      this.envRenderTarget.dispose();
    }
    this.envRenderTarget = nextRt;
    this.scene.environment = nextRt.texture;
  }

  private bindEvents(): void {
    const canvas = this.renderer.domElement;
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    canvas.addEventListener('pointerdown', this.handlePointerDown);
    canvas.addEventListener('pointerup', this.handlePointerUp);
    canvas.addEventListener('pointermove', this.handlePointerMove);
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    this.keysPressed.add(e.code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keysPressed.delete(e.code);
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onContextLost(true);
  };

  private handleContextRestored = (): void => {
    this.callbacks.onContextLost(false);
  };

  private handleResize = (): void => {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    const aspect = width / height;
    this.camera.aspect = aspect;
    this.camera.fov = aspect < 1 ? 60 : 44;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.composer.setSize(width, height);
    this.bloomPass.resolution.set(width, height);
    this.renderFrame();
    this.emitLabels(true);
  };

  private updatePointerNdc(e: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private handlePointerDown = (e: PointerEvent): void => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private handlePointerUp = (e: PointerEvent): void => {
    const dist = Math.hypot(
      e.clientX - this.pointerDownPos.x,
      e.clientY - this.pointerDownPos.y
    );
    if (dist > 6) return;

    this.updatePointerNdc(e);
    this.raycaster.setFromCamera(_pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.interactables, false);
    if (hits.length > 0) {
      const unitId = hits[0].object.userData.unitId as RefineryUnitId;
      this.selectUnit(unitId);
      this.focusCamera(unitId);
      this.callbacks.onSelectUnit(unitId);
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    const now = performance.now();
    if (now - this.lastHoverCheck < 60) return;
    this.lastHoverCheck = now;

    this.updatePointerNdc(e);
    this.raycaster.setFromCamera(_pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.interactables, false);
    const hovered =
      hits.length > 0 ? (hits[0].object.userData.unitId as RefineryUnitId) : null;
    this.renderer.domElement.style.cursor = hovered ? 'pointer' : 'grab';
    this.callbacks.onHoverUnit(hovered);
  };

  public selectUnit(unitId: RefineryUnitId | null): void {
    if (!unitId) {
      this.highlightGroup.visible = false;
      return;
    }
    const spec = REFINERY_UNITS[unitId];
    const { minX, maxX, minZ, maxZ } = spec.padBounds;
    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;
    this.highlightGroup.position.set(cx, 0.36, cz);
    this.highlightGroup.scale.set(maxX - minX + 1.6, 1, maxZ - minZ + 1.6);
    this.highlightGroup.visible = true;
  }

  public focusCamera(focusId: CameraFocusId): void {
    const preset = getCameraPreset(focusId);
    _camGoalPos.set(...preset.position);
    _camGoalTarget.set(...preset.target);
    this.cameraAnimating = true;
  }

  public setCameraMode(mode: CameraMode): void {
    this.cameraMode = mode;
    if (mode === 'aerial') {
      this.controls.maxPolarAngle = Math.PI * 0.49;
      this.controls.minDistance = 24;
      this.focusCamera('aerial');
    } else if (mode === 'ground') {
      this.controls.maxPolarAngle = Math.PI * 0.56;
      this.controls.minDistance = 4;
      this.focusCamera('ground');
    } else {
      this.controls.maxPolarAngle = Math.PI * 0.492;
      this.controls.minDistance = 8;
      this.focusCamera('overview');
    }
  }

  public setQualityPreset(quality: QualityPreset): void {
    this.currentQuality = quality;
    const dpr =
      quality === 'high' && !this.isSoftwareGl
        ? Math.min(window.devicePixelRatio, 2)
        : quality === 'medium' && !this.isSoftwareGl
        ? Math.min(window.devicePixelRatio, 1.5)
        : 1;
    this.renderer.setPixelRatio(dpr);

    if (!this.isSoftwareGl) {
      // SunLight uses 2 CSM cascades side-by-side in an atlas (2048 -> 4096×2048 atlas)
      const sSize = quality === 'high' ? 2048 : quality === 'medium' ? 1024 : 512;
      this.keyLight.shadow.mapSize.set(sSize, sSize);
      this.keyLight.shadow.map?.dispose();
      this.keyLight.shadow.map = null;
      this.renderer.shadowMap.needsUpdate = true;
    }

    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.renderer.setSize(width, height);
    this.composer.setSize(width, height);
    this.updateLightConeOpacity();
  }

  private updateLightConeOpacity(): void {
    const showCones =
      this.currentLighting === 'night-shift' && this.currentQuality !== 'low';
    this.lightConeMaterial.uniforms.uOpacity.value = showCones ? 0.022 : 0.0;
  }

  public setLightingPreset(preset: LightingPreset): void {
    this.currentLighting = preset;
    const su = this.skyMaterial.uniforms;

    if (preset === 'golden-hour') {
      su.uZenithColor.value.setHex(0x2a528a);
      su.uHorizonColor.value.setHex(0xe5a972);
      su.uGroundColor.value.setHex(0x4a3b2c);
      su.uSunDir.value.set(-0.68, 0.22, 0.68).normalize();
      su.uSunColor.value.setHex(0xffd292);
      su.uSunIntensity.value = 1.15;
      su.uStarStrength.value = 0.0;
      su.uHorizonGlow.value.setHex(0xd97736);
      su.uHorizonGlowStrength.value = 0.36;
      su.uCloudOpacity.value = 0.22;

      this.keyLight.position.set(-165, 62, 140);
      this.keyLight.color.setHex(0xffd49e);
      this.keyLight.intensity = 2.65;
      this.hemiLight.color.setHex(0xbfd8f5);
      this.hemiLight.groundColor.setHex(0x524536);
      this.hemiLight.intensity = 0.78;
      this.rimLight.color.setHex(0x8ec5fc);
      this.rimLight.intensity = 0.8;
      this.scene.background = new THREE.Color(0xdcb084);
      this.scene.fog = new THREE.FogExp2(0xd6ae87, 0.00105);
      this.scene.environmentIntensity = 0.72;
      this.renderer.toneMappingExposure = 1.02;
      this.bloomPass.strength = 0.05;
      this.bloomPass.radius = 0.18;
      this.bloomPass.threshold = 2.1;

      this.nightLights.forEach((l) => (l.intensity = 0));
      this.materials.floodLamp.emissiveIntensity = 0.3;
      this.materials.windowWarm.emissiveIntensity = 0.65;
      this.signMaterial.emissiveIntensity = 0.55;
      this.personnel.nightHeadlamps.emissiveIntensity = 0.3;
      this.utilitiesAnim.flareLights.forEach((l) => (l.intensity = 32));
      this.utilitiesAnim.flareMaterials.forEach((m) => (m.uniforms.uIntensity.value = 0.95));
      this.materials.steamPuff.opacity = 0.38;
    } else if (preset === 'high-noon') {
      su.uZenithColor.value.setHex(0x286cb8);
      su.uHorizonColor.value.setHex(0xc8dcee);
      su.uGroundColor.value.setHex(0x7c705e);
      su.uSunDir.value.set(-0.38, 0.84, 0.38).normalize();
      su.uSunColor.value.setHex(0xfff7e6);
      su.uSunIntensity.value = 1.0;
      su.uStarStrength.value = 0.0;
      su.uHorizonGlow.value.setHex(0xbfd6ec);
      su.uHorizonGlowStrength.value = 0.2;
      su.uCloudOpacity.value = 0.18;

      this.keyLight.position.set(-88, 170, 98);
      this.keyLight.color.setHex(0xfff9f0);
      this.keyLight.intensity = 2.75;
      this.hemiLight.color.setHex(0xe0f2fe);
      this.hemiLight.groundColor.setHex(0x6e655a);
      this.hemiLight.intensity = 0.92;
      this.rimLight.color.setHex(0xdbeafe);
      this.rimLight.intensity = 0.6;
      this.scene.background = new THREE.Color(0xc2d5e6);
      this.scene.fog = new THREE.FogExp2(0xc4d5e4, 0.00095);
      this.scene.environmentIntensity = 0.75;
      this.renderer.toneMappingExposure = 1.0;
      this.bloomPass.strength = 0.04;
      this.bloomPass.radius = 0.16;
      this.bloomPass.threshold = 2.2;

      this.nightLights.forEach((l) => (l.intensity = 0));
      this.materials.floodLamp.emissiveIntensity = 0.15;
      this.materials.windowWarm.emissiveIntensity = 0.25;
      this.signMaterial.emissiveIntensity = 0.38;
      this.personnel.nightHeadlamps.emissiveIntensity = 0.2;
      this.utilitiesAnim.flareLights.forEach((l) => (l.intensity = 18));
      this.utilitiesAnim.flareMaterials.forEach((m) => (m.uniforms.uIntensity.value = 0.85));
      this.materials.steamPuff.opacity = 0.42;
    } else {
      // Crisp Blue-Hour Industrial Night (clean cool sky, zero magenta tint, zero hazy bloom)
      su.uZenithColor.value.setHex(0x0a1628);
      su.uHorizonColor.value.setHex(0x1b304d);
      su.uGroundColor.value.setHex(0x0b111a);
      su.uSunDir.value.set(0.65, -0.12, -0.75).normalize();
      su.uSunColor.value.setHex(0x8bb4de);
      su.uSunIntensity.value = 0.06;
      su.uStarStrength.value = 0.8;
      su.uHorizonGlow.value.setHex(0x284366);
      su.uHorizonGlowStrength.value = 0.22;
      su.uCloudOpacity.value = 0.1;

      this.keyLight.position.set(110, 120, -90);
      this.keyLight.color.setHex(0x7ca6d6);
      this.keyLight.intensity = 0.78;
      this.hemiLight.color.setHex(0x3a6294);
      this.hemiLight.groundColor.setHex(0x1a2230);
      this.hemiLight.intensity = 0.56;
      this.rimLight.color.setHex(0x5b9bd5);
      this.rimLight.intensity = 0.42;
      this.scene.background = new THREE.Color(0x0d1a2e);
      this.scene.fog = new THREE.FogExp2(0x101f36, 0.00095);
      this.scene.environmentIntensity = 0.42;
      this.renderer.toneMappingExposure = 1.04;
      this.bloomPass.strength = 0.08;
      this.bloomPass.radius = 0.22;
      this.bloomPass.threshold = 1.95;

      this.nightLights.forEach((l) => {
        l.intensity =
          typeof l.userData.nightIntensity === 'number'
            ? l.userData.nightIntensity
            : 240;
      });
      this.materials.floodLamp.emissiveIntensity = 2.8;
      this.materials.windowWarm.emissiveIntensity = 2.4;
      this.signMaterial.emissiveIntensity = 0.92;
      this.personnel.nightHeadlamps.emissiveIntensity = 2.2;
      this.utilitiesAnim.flareLights.forEach((l) => (l.intensity = 220));
      this.utilitiesAnim.flareMaterials.forEach((m) => (m.uniforms.uIntensity.value = 1.35));
      this.materials.steamPuff.opacity = 0.22;
    }

    this.updateLightConeOpacity();
    this.bakeEnvironmentFromSky();
  }

  public setLayerVisibility(layers: LayerVisibility): void {
    this.unitGroups['cdu-vdu'].visible = layers.process;
    this.unitGroups.fcc.visible = layers.process;
    this.unitGroups['hydro-reformer'].visible = layers.process;
    this.unitGroups.alkylation.visible = layers.process;
    this.unitGroups['sulfur-recovery'].visible = layers.process;
    this.pipesGroup.visible = layers.pipes;
    this.unitGroups['tank-farm'].visible = layers.storage;
    this.unitGroups['loading-terminal'].visible = layers.storage;
    this.unitGroups['utilities-flare'].visible = layers.site;
  }

  public setProcessFlowVisible(visible: boolean): void {
    this.processFlow.group.visible = visible;
  }

  public setCutawayMode(enabled: boolean): void {
    for (const item of this.shellMeshes) {
      item.mesh.material = enabled ? this.materials.xrayShell : item.originalMat;
    }
  }

  public setLabelsEnabled(enabled: boolean): void {
    this.labelsEnabled = enabled;
    this.emitLabels(true);
  }

  private emitLabels(force = false): void {
    if (!this.labelsEnabled) {
      if (force) this.callbacks.onLabelsUpdate([]);
      return;
    }
    const now = performance.now();
    if (!force && now - this.lastLabelEmit < 100) return;
    this.lastLabelEmit = now;

    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    const labels: ProjectedLabel[] = [];

    for (const u of REFINERY_UNIT_LIST) {
      _projVec.set(...u.anchorPosition);
      _projVec.project(this.camera);
      const inFront = _projVec.z < 1.0 && _projVec.z > -1.0;
      const sx = ((_projVec.x + 1) * 0.5) * w;
      const sy = ((-_projVec.y + 1) * 0.5) * h;
      const onScreen = inFront && sx > 76 && sx < w - 76 && sy > 44 && sy < h - 95;
      labels.push({
        id: u.id,
        code: u.code,
        shortName: u.shortName,
        x: Math.round(sx),
        y: Math.round(sy),
        visible: onScreen,
      });
    }
    this.callbacks.onLabelsUpdate(labels);
  }

  private updateGroundWalk(delta: number): void {
    if (this.cameraMode !== 'ground' || this.keysPressed.size === 0) return;
    const speed = this.keysPressed.has('ShiftLeft') || this.keysPressed.has('ShiftRight') ? 34 : 18;
    const step = speed * delta;

    this.camera.getWorldDirection(_moveForward);
    _moveForward.y = 0;
    if (_moveForward.lengthSq() < 1e-4) return;
    _moveForward.normalize();
    _moveRight.crossVectors(_moveForward, _upAxis).normalize();

    let dx = 0;
    let dz = 0;
    if (this.keysPressed.has('KeyW') || this.keysPressed.has('ArrowUp')) {
      dx += _moveForward.x * step;
      dz += _moveForward.z * step;
    }
    if (this.keysPressed.has('KeyS') || this.keysPressed.has('ArrowDown')) {
      dx -= _moveForward.x * step;
      dz -= _moveForward.z * step;
    }
    if (this.keysPressed.has('KeyD') || this.keysPressed.has('ArrowRight')) {
      dx += _moveRight.x * step;
      dz += _moveRight.z * step;
    }
    if (this.keysPressed.has('KeyA') || this.keysPressed.has('ArrowLeft')) {
      dx -= _moveRight.x * step;
      dz -= _moveRight.z * step;
    }

    if (dx !== 0 || dz !== 0) {
      this.cameraAnimating = false;
      this.camera.position.x = THREE.MathUtils.clamp(this.camera.position.x + dx, -195, 195);
      this.camera.position.z = THREE.MathUtils.clamp(this.camera.position.z + dz, -125, 175);
      this.controls.target.x += dx;
      this.controls.target.z += dz;
    }
  }

  private renderFrame(): void {
    if (this.isSoftwareGl || this.currentQuality === 'low') {
      this.renderer.render(this.scene, this.camera);
    } else {
      this.composer.render();
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const delta = Math.min(0.1, (now - this.lastTickTime) / 1000);
    const elapsed = (now - this.startTime) / 1000;
    this.lastTickTime = now;

    this.skyMaterial.uniforms.uTime.value = elapsed;

    // 1. Exponential camera preset damping
    if (this.cameraAnimating) {
      const lambda = 5.2;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camGoalPos.x, lambda, delta);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camGoalPos.y, lambda, delta);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camGoalPos.z, lambda, delta);
      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, _camGoalTarget.x, lambda, delta);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, _camGoalTarget.y, lambda, delta);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, _camGoalTarget.z, lambda, delta);

      if (
        this.camera.position.distanceTo(_camGoalPos) < 0.25 &&
        this.controls.target.distanceTo(_camGoalTarget) < 0.2
      ) {
        this.cameraAnimating = false;
      }
    }

    this.updateGroundWalk(delta);
    this.controls.update();

    // Keep sky dome centered on camera
    this.skyMesh.position.copy(this.camera.position);

    // 2. Cooling tower & fin-fan impeller rotation
    for (const rotor of this.allFanRotors) {
      rotor.rotation.y += delta * 4.2;
    }

    // 3. Soft camera-facing billowing cooling tower steam clouds
    const { steamPuffs, steamSeeds } = this.utilitiesAnim;
    for (let i = 0; i < steamSeeds.length; i++) {
      const s = steamSeeds[i];
      const life = (s.phase + elapsed * s.speed) % 1;
      const climb = life * 19.5;
      const swell = Math.sin(life * Math.PI) * 2.5 + 0.45;
      _steamPos.set(
        s.x + life * s.driftX * 3.4,
        s.y + climb,
        s.z + life * s.driftZ * 2.8
      );
      _steamScale.set(swell * 1.15, swell * 0.95, 1);
      _steamMat4.compose(_steamPos, this.camera.quaternion, _steamScale);
      steamPuffs.setMatrixAt(i, _steamMat4);
    }
    steamPuffs.instanceMatrix.needsUpdate = true;

    // 4. GLSL Volumetric Flare Flame Animation + Rising Embers
    for (const fm of this.utilitiesAnim.flareMaterials) {
      fm.uniforms.uTime.value = elapsed;
    }
    const { embers, emberSeeds } = this.utilitiesAnim;
    for (let i = 0; i < emberSeeds.length; i++) {
      const e = emberSeeds[i];
      const life = (e.phase + elapsed * e.speed) % 1;
      const sway = Math.sin(elapsed * 3.1 + e.phase * 12) * e.radius;
      _emberPos.set(
        e.originX + life * 4.8 + sway,
        e.originY + life * 11.5,
        e.originZ - life * 2.1 + Math.cos(elapsed * 2.6 + e.phase * 9) * e.radius * 0.6
      );
      const sc = Math.max(0.01, (1 - life) * 1.25);
      _emberScale.set(sc, sc, sc);
      _emberMat4.compose(_emberPos, _identityQuat, _emberScale);
      embers.setMatrixAt(i, _emberMat4);
    }
    embers.instanceMatrix.needsUpdate = true;

    // 5. Moving road tanker trucks circling the asphalt boulevard ring
    for (const track of this.movingTrucks) {
      const t = (track.phase + elapsed * track.speed) % 1;
      this.truckLoopCurve.getPointAt(t, _truckPos);
      this.truckLoopCurve.getTangentAt(t, _truckTan).normalize();
      track.mesh.position.copy(_truckPos);
      track.mesh.rotation.y = Math.atan2(-_truckTan.z, _truckTan.x);
    }

    // 6. Active walking & working refinery personnel
    updatePersonnel(this.personnel, elapsed);

    // 7. Active process flow tracer pulses
    this.processFlow.update(elapsed);

    // 8. Render frame
    this.renderFrame();
    this.frameCount += 1;
    this.renderer.domElement.dataset.frameCount = String(this.frameCount);
    if (this.frameCount % 60 === 1) {
      const info = this.renderer.info;
      this.renderer.domElement.dataset.stats = JSON.stringify({
        calls: info.render.calls,
        triangles: info.render.triangles,
        geometries: info.memory.geometries,
        textures: info.memory.textures,
      });
    }
    this.emitLabels(false);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    const canvas = this.renderer.domElement;
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    canvas.removeEventListener('pointerdown', this.handlePointerDown);
    canvas.removeEventListener('pointerup', this.handlePointerUp);
    canvas.removeEventListener('pointermove', this.handlePointerMove);
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.controls.dispose();
    this.processFlow.dispose();
    this.disposeSiteExtra();
    this.materials.dispose();
    this.skyMaterial.dispose();
    this.highlightMat.dispose();
    this.envRenderTarget?.dispose();
    this.pmremGenerator.dispose();
    this.composer.dispose();

    for (const grp of Object.values(this.unitGroups)) {
      const extra = grp.userData.disposables as Array<{ dispose: () => void }> | undefined;
      if (extra) {
        extra.forEach((d) => d.dispose());
      }
    }

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
      }
    });

    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
