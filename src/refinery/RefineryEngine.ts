import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Sky } from 'three/addons/objects/Sky.js';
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
import type {
  CameraFocusId,
  LayerVisibility,
  LightingPreset,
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
}

// Pre-allocated scratch math helpers (zero GC inside animation loop)
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _pointerNdc = new THREE.Vector2();
const _steamPos = new THREE.Vector3();
const _steamQuat = new THREE.Quaternion();
const _steamScale = new THREE.Vector3();
const _steamMat4 = new THREE.Matrix4();
const _truckPos = new THREE.Vector3();
const _truckTan = new THREE.Vector3();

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
  private readonly sky: Sky;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly keyLight: THREE.DirectionalLight;
  private readonly rimLight: THREE.DirectionalLight;
  private readonly nightLights: THREE.PointLight[];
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
  private readonly envTexture: THREE.Texture;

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
  private selectedUnitId: RefineryUnitId | null = null;
  private highlightRing: THREE.Mesh;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGl();

    // 1. WebGLRenderer configuration
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    const aspect = width / height;
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.dataset.testid = 'refinery-webgl-canvas';
    container.appendChild(this.renderer.domElement);

    // 2. Scene, Camera & OrbitControls
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xc5d1de);
    this.scene.fog = new THREE.FogExp2(0xc5d1de, 0.0018);

    this.camera = new THREE.PerspectiveCamera(aspect < 1 ? 60 : 44, aspect, 0.8, 1800);
    this.camera.position.set(...OVERVIEW_CAMERA.position);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...OVERVIEW_CAMERA.target);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.maxPolarAngle = Math.PI * 0.485;
    this.controls.minDistance = 16;
    this.controls.maxDistance = 420;
    this.controls.update();

    this.controls.addEventListener('start', () => {
      this.cameraAnimating = false;
    });

    // 3. Studio PMREM RoomEnvironment
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTexture;
    this.scene.environmentIntensity = 0.72;
    pmrem.dispose();

    // 4. Atmospheric Sky + 3-Point Warm/Cool Rig
    this.sky = new Sky();
    this.sky.scale.setScalar(1800);
    this.scene.add(this.sky);

    this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x475569, 0.75);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff1d6, 2.2);
    this.keyLight.position.set(-140, 88, 120);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.near = 20;
    this.keyLight.shadow.camera.far = 480;
    this.keyLight.shadow.camera.left = -200;
    this.keyLight.shadow.camera.right = 200;
    this.keyLight.shadow.camera.top = 180;
    this.keyLight.shadow.camera.bottom = -180;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.03;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x93c5fd, 0.7);
    this.rimLight.position.set(145, 58, -110);
    this.scene.add(this.rimLight);

    // 5. Materials & Procedural Refinery Complexes
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.materials = createRefineryMaterials(maxAniso, this.isSoftwareGl);

    const site = buildSiteEnvironment(this.materials);
    this.siteGroup = site.siteGroup;
    this.pipesGroup = site.pipesGroup;
    this.nightLights = site.nightLights;
    this.truckLoopCurve = site.truckLoopCurve;
    this.movingTrucks = site.movingTrucks;
    this.personnel = site.personnel;
    this.signMaterial = site.signMaterial;
    this.disposeSiteExtra = site.disposeExtra;
    this.scene.add(this.siteGroup);
    this.scene.add(this.pipesGroup);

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

    // 6. Selected Unit Ground Perimeter Highlight Frame
    this.highlightRing = new THREE.Mesh(
      new THREE.RingGeometry(0.96, 1.0, 4),
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      })
    );
    this.highlightRing.rotation.x = -Math.PI / 2;
    this.highlightRing.rotation.z = Math.PI / 4;
    this.highlightRing.visible = false;
    this.scene.add(this.highlightRing);

    // 7. Process Flow Overlay (enabled by default)
    this.processFlow = new ProcessFlowOverlay();
    this.scene.add(this.processFlow.group);

    this.setLightingPreset('night-shift');

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.emitLabels(true);
    this.tick();
  }

  private bindEvents(): void {
    const canvas = this.renderer.domElement;
    window.addEventListener('resize', this.handleResize);
    canvas.addEventListener('pointerdown', this.handlePointerDown);
    canvas.addEventListener('pointerup', this.handlePointerUp);
    canvas.addEventListener('pointermove', this.handlePointerMove);
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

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
    this.renderer.render(this.scene, this.camera);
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
    this.selectedUnitId = unitId;
    if (!unitId) {
      this.highlightRing.visible = false;
      return;
    }
    const spec = REFINERY_UNITS[unitId];
    const { minX, maxX, minZ, maxZ } = spec.padBounds;
    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;
    const radius = Math.max(maxX - minX, maxZ - minZ) * 0.72;
    this.highlightRing.position.set(cx, 0.36, cz);
    this.highlightRing.scale.set(radius, radius, 1);
    this.highlightRing.visible = true;
  }

  public focusCamera(focusId: CameraFocusId): void {
    const preset = getCameraPreset(focusId);
    _camGoalPos.set(...preset.position);
    _camGoalTarget.set(...preset.target);
    this.cameraAnimating = true;
  }

  public setLightingPreset(preset: LightingPreset): void {
    const uniforms = this.sky.material.uniforms;
    const sunPos = new THREE.Vector3();

    if (preset === 'golden-hour') {
      this.sky.visible = true;
      uniforms['turbidity'].value = 6.5;
      uniforms['rayleigh'].value = 2.4;
      uniforms['mieCoefficient'].value = 0.005;
      uniforms['mieDirectionalG'].value = 0.82;
      sunPos.setFromSphericalCoords(1, THREE.MathUtils.degToRad(74), THREE.MathUtils.degToRad(-125));
      uniforms['sunPosition'].value.copy(sunPos);

      this.keyLight.position.set(-145, 76, 128);
      this.keyLight.color.setHex(0xffd7a3);
      this.keyLight.intensity = 2.45;
      this.hemiLight.color.setHex(0xb8d4f4);
      this.hemiLight.groundColor.setHex(0x4b4640);
      this.hemiLight.intensity = 0.72;
      this.rimLight.color.setHex(0x93c5fd);
      this.rimLight.intensity = 0.75;
      this.scene.background = new THREE.Color(0xd6c3ad);
      this.scene.fog = new THREE.FogExp2(0xd6c3ad, 0.0017);
      this.scene.environmentIntensity = 0.78;
      this.renderer.toneMappingExposure = 1.08;

      this.nightLights.forEach((l) => (l.intensity = 0));
      this.materials.floodLamp.emissiveIntensity = 0.25;
      this.materials.windowWarm.emissiveIntensity = 0.7;
      this.signMaterial.emissiveIntensity = 0.55;
      this.personnel.nightHeadlamps.emissiveIntensity = 0.35;
      this.utilitiesAnim.flareLights.forEach((l) => (l.intensity = 24));
    } else if (preset === 'high-noon') {
      this.sky.visible = true;
      uniforms['turbidity'].value = 3.2;
      uniforms['rayleigh'].value = 1.1;
      uniforms['mieCoefficient'].value = 0.003;
      uniforms['mieDirectionalG'].value = 0.75;
      sunPos.setFromSphericalCoords(1, THREE.MathUtils.degToRad(32), THREE.MathUtils.degToRad(-140));
      uniforms['sunPosition'].value.copy(sunPos);

      this.keyLight.position.set(-85, 160, 95);
      this.keyLight.color.setHex(0xfffaf0);
      this.keyLight.intensity = 2.6;
      this.hemiLight.color.setHex(0xe0f2fe);
      this.hemiLight.groundColor.setHex(0x645e56);
      this.hemiLight.intensity = 0.9;
      this.rimLight.color.setHex(0xdbeafe);
      this.rimLight.intensity = 0.55;
      this.scene.background = new THREE.Color(0xc7d7e6);
      this.scene.fog = new THREE.FogExp2(0xc7d7e6, 0.0015);
      this.scene.environmentIntensity = 0.85;
      this.renderer.toneMappingExposure = 1.04;

      this.nightLights.forEach((l) => (l.intensity = 0));
      this.materials.floodLamp.emissiveIntensity = 0.1;
      this.materials.windowWarm.emissiveIntensity = 0.2;
      this.signMaterial.emissiveIntensity = 0.35;
      this.personnel.nightHeadlamps.emissiveIntensity = 0.2;
      this.utilitiesAnim.flareLights.forEach((l) => (l.intensity = 14));
    } else {
      // Night Shift Facility
      this.sky.visible = false;
      this.scene.background = new THREE.Color(0x070d16);

      this.keyLight.position.set(110, 120, -90);
      this.keyLight.color.setHex(0x4a77ad);
      this.keyLight.intensity = 0.44;
      this.hemiLight.color.setHex(0x1b3557);
      this.hemiLight.groundColor.setHex(0x0b1019);
      this.hemiLight.intensity = 0.30;
      this.rimLight.color.setHex(0x38bdf8);
      this.rimLight.intensity = 0.35;
      this.scene.fog = new THREE.FogExp2(0x070d16, 0.0020);
      this.scene.environmentIntensity = 0.28;
      this.renderer.toneMappingExposure = 1.08;

      this.nightLights.forEach((l) => {
        l.intensity = typeof l.userData.nightIntensity === 'number' ? l.userData.nightIntensity : 185;
      });
      this.materials.floodLamp.emissiveIntensity = 4.6;
      this.materials.windowWarm.emissiveIntensity = 3.4;
      this.signMaterial.emissiveIntensity = 0.98;
      this.personnel.nightHeadlamps.emissiveIntensity = 2.6;
      this.utilitiesAnim.flareLights.forEach((l) => (l.intensity = 210));
    }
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

    // 1. Exponential camera preset damping
    if (this.cameraAnimating) {
      const lambda = 5.2;
      this.camera.position.x = THREE.MathUtils.damp(
        this.camera.position.x,
        _camGoalPos.x,
        lambda,
        delta
      );
      this.camera.position.y = THREE.MathUtils.damp(
        this.camera.position.y,
        _camGoalPos.y,
        lambda,
        delta
      );
      this.camera.position.z = THREE.MathUtils.damp(
        this.camera.position.z,
        _camGoalPos.z,
        lambda,
        delta
      );
      this.controls.target.x = THREE.MathUtils.damp(
        this.controls.target.x,
        _camGoalTarget.x,
        lambda,
        delta
      );
      this.controls.target.y = THREE.MathUtils.damp(
        this.controls.target.y,
        _camGoalTarget.y,
        lambda,
        delta
      );
      this.controls.target.z = THREE.MathUtils.damp(
        this.controls.target.z,
        _camGoalTarget.z,
        lambda,
        delta
      );

      if (
        this.camera.position.distanceTo(_camGoalPos) < 0.25 &&
        this.controls.target.distanceTo(_camGoalTarget) < 0.2
      ) {
        this.cameraAnimating = false;
      }
    }

    this.controls.update();

    // 2. Cooling tower & fin-fan impeller rotation (14 active rotors)
    for (const rotor of this.allFanRotors) {
      rotor.rotation.y += delta * 4.2;
    }

    // 3. Rising cooling tower steam plumes (40 soft puffs)
    const { steamPuffs, steamSeeds } = this.utilitiesAnim;
    for (let i = 0; i < steamSeeds.length; i++) {
      const s = steamSeeds[i];
      const life = (s.phase + elapsed * s.speed) % 1;
      const climb = life * 17.0;
      const swell = Math.sin(life * Math.PI) * 2.15 + 0.35;
      _steamPos.set(
        s.x + life * s.driftX * 3.0,
        s.y + climb,
        s.z + life * s.driftZ * 2.5
      );
      _steamQuat.setFromAxisAngle(
        new THREE.Vector3(0, 1, 0),
        elapsed * 0.4 + s.phase * 6.2
      );
      _steamScale.set(swell * 1.15, swell * 0.85, swell * 1.15);
      _steamMat4.compose(_steamPos, _steamQuat, _steamScale);
      steamPuffs.setMatrixAt(i, _steamMat4);
    }
    steamPuffs.instanceMatrix.needsUpdate = true;

    // 4. Twin flare flame organic shimmer
    this.utilitiesAnim.flareFlameGroups.forEach((fg, idx) => {
      const off = idx * 1.9;
      const flicker =
        1.0 + Math.sin(elapsed * 11.3 + off) * 0.09 + Math.cos(elapsed * 17.7 + off) * 0.07;
      fg.scale.set(
        0.95 + Math.sin(elapsed * 7.1 + off) * 0.08,
        flicker,
        0.95 + Math.cos(elapsed * 8.4 + off) * 0.08
      );
    });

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

    // 7. Render frame
    this.renderer.render(this.scene, this.camera);
    this.frameCount += 1;
    this.renderer.domElement.dataset.frameCount = String(this.frameCount);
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
    canvas.removeEventListener('pointerdown', this.handlePointerDown);
    canvas.removeEventListener('pointerup', this.handlePointerUp);
    canvas.removeEventListener('pointermove', this.handlePointerMove);
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.controls.dispose();
    this.processFlow.dispose();
    this.disposeSiteExtra();
    this.materials.dispose();
    this.envTexture.dispose();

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
