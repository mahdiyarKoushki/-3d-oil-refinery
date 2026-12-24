import * as THREE from 'three';
import { buildOrthogonalPipeCurve, groundHeightAt } from '../geometryMath';

export interface WalkingWorkerTrack {
  root: THREE.Group;
  legL: THREE.Object3D;
  legR: THREE.Object3D;
  armL: THREE.Object3D;
  armR: THREE.Object3D;
  curve: THREE.CurvePath<THREE.Vector3>;
  phase: number;
  speed: number;
  stridePhase: number;
}

export interface WorkingStationWorker {
  root: THREE.Group;
  armL: THREE.Object3D;
  armR: THREE.Object3D;
  torso: THREE.Object3D;
  phase: number;
  task: 'valve' | 'inspect';
}

export interface PersonnelSystem {
  group: THREE.Group;
  walkers: WalkingWorkerTrack[];
  workers: WorkingStationWorker[];
  nightHeadlamps: THREE.MeshStandardMaterial;
  dispose: () => void;
}

const _pos = new THREE.Vector3();
const _tan = new THREE.Vector3();

interface WorkerRigParts {
  root: THREE.Group;
  torso: THREE.Object3D;
  legL: THREE.Object3D;
  legR: THREE.Object3D;
  armL: THREE.Object3D;
  armR: THREE.Object3D;
}

function createWorkerRig(
  geos: {
    leg: THREE.BufferGeometry;
    boot: THREE.BufferGeometry;
    torso: THREE.BufferGeometry;
    vest: THREE.BufferGeometry;
    arm: THREE.BufferGeometry;
    head: THREE.BufferGeometry;
    helmet: THREE.BufferGeometry;
    brim: THREE.BufferGeometry;
    lamp: THREE.BufferGeometry;
    clipboard: THREE.BufferGeometry;
  },
  mats: {
    coveralls: THREE.Material;
    vest: THREE.Material;
    skin: THREE.Material;
    boots: THREE.Material;
    helmet: THREE.Material;
    headlamp: THREE.Material;
    clipboard: THREE.Material;
  },
  hasClipboard = false
): WorkerRigParts {
  const root = new THREE.Group();

  // Legs (pivoted at hip Y = 0.88)
  const makeLeg = (xOffset: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 0.88, 0);
    const legMesh = new THREE.Mesh(geos.leg, mats.coveralls);
    legMesh.position.y = -0.38;
    pivot.add(legMesh);

    const boot = new THREE.Mesh(geos.boot, mats.boots);
    boot.position.set(0, -0.80, 0.05);
    pivot.add(boot);
    return pivot;
  };

  const legL = makeLeg(-0.11);
  const legR = makeLeg(0.11);
  root.add(legL, legR);

  // Torso + Hi-Vis Safety Vest (pivoted at hip Y = 0.88)
  const torso = new THREE.Group();
  torso.position.set(0, 0.88, 0);

  const jacket = new THREE.Mesh(geos.torso, mats.coveralls);
  jacket.position.y = 0.31;
  torso.add(jacket);

  const vest = new THREE.Mesh(geos.vest, mats.vest);
  vest.position.y = 0.31;
  torso.add(vest);

  // Dual high-visibility silver reflective bands across safety vest
  const refBandMat = mats.clipboard;
  for (const ry of [0.22, 0.39]) {
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(0.445, 0.045, 0.265),
      refBandMat
    );
    band.position.y = ry;
    torso.add(band);
  }

  // Head + Safety Hard Hat + LED Headlamp
  const head = new THREE.Mesh(geos.head, mats.skin);
  head.position.set(0, 0.74, 0);
  torso.add(head);

  const helmet = new THREE.Mesh(geos.helmet, mats.helmet);
  helmet.position.set(0, 0.79, 0);
  torso.add(helmet);

  const brim = new THREE.Mesh(geos.brim, mats.helmet);
  brim.position.set(0, 0.78, 0.04);
  torso.add(brim);

  const lamp = new THREE.Mesh(geos.lamp, mats.headlamp);
  lamp.position.set(0, 0.82, 0.16);
  torso.add(lamp);

  // Arms (pivoted at shoulder Y = 0.56 relative to torso)
  const makeArm = (xOffset: number, carryPad: boolean) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 0.56, 0);
    const armMesh = new THREE.Mesh(geos.arm, mats.coveralls);
    armMesh.position.y = -0.24;
    pivot.add(armMesh);

    if (carryPad) {
      const pad = new THREE.Mesh(geos.clipboard, mats.clipboard);
      pad.position.set(0, -0.46, 0.14);
      pad.rotation.x = -0.5;
      pivot.add(pad);
    }
    return pivot;
  };

  const armL = makeArm(-0.26, false);
  const armR = makeArm(0.26, hasClipboard);
  torso.add(armL, armR);
  root.add(torso);

  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  return { root, torso, legL, legR, armL, armR };
}

/**
 * Builds 18 active refinery engineers, operators, and gate staff:
 * - 10 walking patrols along boulevards, unit pads, tank farm walkways, and loading bays
 * - 8 active stationary operators inspecting equipment, checking clipboards, and operating valves
 */
export function buildPersonnel(): PersonnelSystem {
  const group = new THREE.Group();
  group.name = 'refinery-personnel';

  // Shared Geometries
  const geos = {
    leg: new THREE.CylinderGeometry(0.08, 0.07, 0.76, 8),
    boot: new THREE.BoxGeometry(0.14, 0.14, 0.24),
    torso: new THREE.BoxGeometry(0.40, 0.58, 0.22),
    vest: new THREE.BoxGeometry(0.43, 0.44, 0.25),
    arm: new THREE.CylinderGeometry(0.06, 0.055, 0.52, 8),
    head: new THREE.SphereGeometry(0.135, 10, 8),
    helmet: new THREE.SphereGeometry(0.155, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
    brim: new THREE.CylinderGeometry(0.18, 0.18, 0.025, 12),
    lamp: new THREE.BoxGeometry(0.07, 0.045, 0.04),
    clipboard: new THREE.BoxGeometry(0.22, 0.03, 0.28),
  };

  // Shared Materials
  const coverallsNavy = new THREE.MeshStandardMaterial({
    color: 0x1e3a5f,
    roughness: 0.78,
    metalness: 0.05,
  });
  const coverallsSlate = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.78,
    metalness: 0.05,
  });
  const vestOrange = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 0.35,
    roughness: 0.6,
  });
  const vestYellow = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    emissive: 0xca8a04,
    emissiveIntensity: 0.35,
    roughness: 0.6,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xe2b391,
    roughness: 0.7,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.85,
  });
  const helmetWhite = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.35,
  });
  const helmetYellow = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.35,
  });
  const helmetRed = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    roughness: 0.35,
  });
  const nightHeadlamps = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfef08a,
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });
  const clipboardMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0x93c5fd,
    emissiveIntensity: 0.45,
    roughness: 0.4,
  });

  // 1. Ten Patrolling Personnel along unit sidewalks & boulevards
  const patrolConfigs: Array<{
    pts: [number, number][];
    speed: number;
    phase: number;
    engineer: boolean;
  }> = [
    // Entrance Gatehouse & South Approach patrol
    {
      pts: [
        [-38, 122.5],
        [-14, 122.5],
        [-14, 134],
        [-38, 134],
        [-38, 122.5],
      ],
      speed: 0.032,
      phase: 0.0,
      engineer: false,
    },
    // South Boulevard West patrol (Tank Farm north edge)
    {
      pts: [
        [-155, 13.5],
        [-50, 13.5],
        [-155, 13.5],
      ],
      speed: 0.018,
      phase: 0.22,
      engineer: true,
    },
    // South Boulevard East patrol (Loading -> Utilities)
    {
      pts: [
        [20, 13.5],
        [140, 13.5],
        [20, 13.5],
      ],
      speed: 0.016,
      phase: 0.55,
      engineer: true,
    },
    // CDU/VDU Train A-B operator walkway
    {
      pts: [
        [-162, -30],
        [-100, -30],
        [-100, -70],
        [-162, -70],
        [-162, -30],
      ],
      speed: 0.020,
      phase: 0.14,
      engineer: false,
    },
    // FCCU lower deck operator loop
    {
      pts: [
        [-76, -24],
        [-32, -24],
        [-32, -74],
        [-76, -74],
        [-76, -24],
      ],
      speed: 0.022,
      phase: 0.48,
      engineer: false,
    },
    // Hydro/Reformer reactor aisle
    {
      pts: [
        [-10, -40],
        [42, -40],
        [42, -70],
        [-10, -70],
        [-10, -40],
      ],
      speed: 0.021,
      phase: 0.72,
      engineer: true,
    },
    // Alkylation & Fin-Fan inspection route
    {
      pts: [
        [64, -22],
        [106, -22],
        [106, -68],
        [64, -68],
        [64, -22],
      ],
      speed: 0.023,
      phase: 0.33,
      engineer: false,
    },
    // Tank Farm central fire-berm walk
    {
      pts: [
        [-162, 72],
        [-82, 72],
        [-162, 72],
      ],
      speed: 0.019,
      phase: 0.65,
      engineer: false,
    },
    // Loading Terminal gantry bays & rail spur walk
    {
      pts: [
        [-12, 40],
        [34, 40],
        [34, 82],
        [-12, 82],
        [-12, 40],
      ],
      speed: 0.020,
      phase: 0.85,
      engineer: true,
    },
    // Utilities Control Room & Cooling Towers plaza
    {
      pts: [
        [62, 26],
        [128, 26],
        [128, 74],
        [62, 74],
        [62, 26],
      ],
      speed: 0.017,
      phase: 0.41,
      engineer: true,
    },
  ];

  const walkers: WalkingWorkerTrack[] = patrolConfigs.map((cfg, idx) => {
    const waypoints3D: [number, number, number][] = cfg.pts.map(([px, pz]) => [
      px,
      groundHeightAt(px, pz),
      pz,
    ]);
    const curve = buildOrthogonalPipeCurve(waypoints3D, 1.2);
    const rig = createWorkerRig(
      geos,
      {
        coveralls: idx % 2 === 0 ? coverallsNavy : coverallsSlate,
        vest: cfg.engineer ? vestYellow : vestOrange,
        skin: skinMat,
        boots: bootMat,
        helmet: cfg.engineer ? helmetWhite : idx === 0 ? helmetRed : helmetYellow,
        headlamp: nightHeadlamps,
        clipboard: clipboardMat,
      },
      cfg.engineer
    );
    group.add(rig.root);

    return {
      root: rig.root,
      legL: rig.legL,
      legR: rig.legR,
      armL: rig.armL,
      armR: rig.armR,
      curve,
      phase: cfg.phase,
      speed: cfg.speed,
      stridePhase: idx * 1.4,
    };
  });

  // 2. Eight Stationary Active Workers operating valves & inspecting stations
  const stationConfigs: Array<{
    x: number;
    z: number;
    rotY: number;
    task: 'valve' | 'inspect';
    engineer: boolean;
  }> = [
    // Gatehouse security & dispatch officers flanking Aftab Oil Refinery entrance
    { x: -29.5, z: 129.0, rotY: 0.25, task: 'inspect', engineer: false },
    { x: -22.2, z: 128.5, rotY: -0.35, task: 'inspect', engineer: true },
    // CDU/VDU desalter & heat exchanger operators
    { x: -148, z: -22.5, rotY: Math.PI, task: 'valve', engineer: false },
    { x: -116, z: -22.5, rotY: Math.PI, task: 'inspect', engineer: true },
    // Loading Terminal bay dispatch supervisors
    { x: 4, z: 54, rotY: Math.PI / 2, task: 'inspect', engineer: true },
    { x: 18, z: 54, rotY: -Math.PI / 2, task: 'valve', engineer: false },
    // Control building & cooling tower operators
    { x: 112, z: 25.5, rotY: Math.PI, task: 'inspect', engineer: true },
    { x: 82, z: 46, rotY: 0, task: 'valve', engineer: false },
  ];

  const workers: WorkingStationWorker[] = stationConfigs.map((st, idx) => {
    const rig = createWorkerRig(
      geos,
      {
        coveralls: idx % 2 === 0 ? coverallsSlate : coverallsNavy,
        vest: st.engineer ? vestYellow : vestOrange,
        skin: skinMat,
        boots: bootMat,
        helmet: st.engineer ? helmetWhite : helmetYellow,
        headlamp: nightHeadlamps,
        clipboard: clipboardMat,
      },
      st.task === 'inspect'
    );
    rig.root.position.set(st.x, groundHeightAt(st.x, st.z), st.z);
    rig.root.rotation.y = st.rotY;
    group.add(rig.root);

    return {
      root: rig.root,
      armL: rig.armL,
      armR: rig.armR,
      torso: rig.torso,
      phase: idx * 1.1,
      task: st.task,
    };
  });

  return {
    group,
    walkers,
    workers,
    nightHeadlamps,
    dispose: () => {
      Object.values(geos).forEach((g) => g.dispose());
      [
        coverallsNavy,
        coverallsSlate,
        vestOrange,
        vestYellow,
        skinMat,
        bootMat,
        helmetWhite,
        helmetYellow,
        helmetRed,
        nightHeadlamps,
        clipboardMat,
      ].forEach((m) => m.dispose());
    },
  };
}

export function updatePersonnel(system: PersonnelSystem, elapsed: number): void {
  // 1. Animate walking patrols
  for (const w of system.walkers) {
    const t = (w.phase + elapsed * w.speed) % 1;
    w.curve.getPointAt(t, _pos);
    w.curve.getTangentAt(t, _tan);

    w.root.position.set(_pos.x, groundHeightAt(_pos.x, _pos.z), _pos.z);
    w.root.rotation.y = Math.atan2(_tan.x, _tan.z);

    const swing = Math.sin(elapsed * 5.2 + w.stridePhase) * 0.55;
    w.legL.rotation.x = swing;
    w.legR.rotation.x = -swing;
    w.armL.rotation.x = -swing * 0.7;
    w.armR.rotation.x = swing * 0.45;
  }

  // 2. Animate stationary active workers
  for (const st of system.workers) {
    const s = Math.sin(elapsed * 2.2 + st.phase);
    if (st.task === 'valve') {
      st.armL.rotation.x = -0.85 + s * 0.25;
      st.armR.rotation.x = -0.85 - s * 0.25;
      st.torso.rotation.x = 0.08 + Math.abs(s) * 0.05;
    } else {
      st.armR.rotation.x = -0.75 + s * 0.08;
      st.armL.rotation.x = -0.15 + s * 0.12;
      st.torso.rotation.y = s * 0.14;
    }
  }
}
