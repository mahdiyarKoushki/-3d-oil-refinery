import * as THREE from 'three';
import { PROCESS_STREAMS } from './engineeringModel';
import { buildOrthogonalPipeCurve } from './geometryMath';

interface StreamAnimationTrack {
  curve: THREE.CurvePath<THREE.Vector3>;
  pulseCount: number;
  offset: number;
  speed: number;
  color: THREE.Color;
}

const _pos = new THREE.Vector3();
const _tan = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3(1, 1, 1);
const _mat4 = new THREE.Matrix4();

export class ProcessFlowOverlay {
  public readonly group = new THREE.Group();
  private readonly tracks: StreamAnimationTrack[] = [];
  private readonly instancedPulses: THREE.InstancedMesh;
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];

  constructor() {
    this.group.name = 'process-flow-overlay';
    // Off by default so the refinery opens crisp and photorealistic (toggleable via UI)
    this.group.visible = false;

    const pulsesPerStream = 10;
    let totalInstances = 0;

    for (const stream of PROCESS_STREAMS) {
      const liftedWaypoints: [number, number, number][] = stream.waypoints.map(
        ([x, y, z]) => [x, y + 0.55, z]
      );
      const curve = buildOrthogonalPipeCurve(liftedWaypoints, 1.0);
      const tubeGeo = new THREE.TubeGeometry(curve, 110, 0.11, 8, false);
      const tubeMat = new THREE.MeshBasicMaterial({
        color: stream.colorHex,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      });
      this.geometries.push(tubeGeo);
      this.materials.push(tubeMat);

      const ribbon = new THREE.Mesh(tubeGeo, tubeMat);
      this.group.add(ribbon);

      this.tracks.push({
        curve,
        pulseCount: pulsesPerStream,
        offset: totalInstances,
        speed: 0.11 + (stream.flowRateBpd / 305000) * 0.09,
        color: new THREE.Color(stream.colorHex),
      });
      totalInstances += pulsesPerStream;
    }

    const pulseGeo = new THREE.CapsuleGeometry(0.22, 1.0, 4, 8);
    const pulseMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
    });
    this.geometries.push(pulseGeo);
    this.materials.push(pulseMat);

    this.instancedPulses = new THREE.InstancedMesh(
      pulseGeo,
      pulseMat,
      totalInstances
    );
    this.instancedPulses.frustumCulled = false;

    for (const track of this.tracks) {
      for (let i = 0; i < track.pulseCount; i++) {
        this.instancedPulses.setColorAt(track.offset + i, track.color);
      }
    }
    if (this.instancedPulses.instanceColor) {
      this.instancedPulses.instanceColor.needsUpdate = true;
    }

    this.group.add(this.instancedPulses);
    this.update(0);
  }

  public update(elapsedTime: number): void {
    if (!this.group.visible) return;

    for (const track of this.tracks) {
      for (let i = 0; i < track.pulseCount; i++) {
        const t = (i / track.pulseCount + elapsedTime * track.speed) % 1;
        track.curve.getPointAt(t, _pos);
        track.curve.getTangentAt(t, _tan).normalize();
        _quat.setFromUnitVectors(_up, _tan);
        _mat4.compose(_pos, _quat, _scale);
        this.instancedPulses.setMatrixAt(track.offset + i, _mat4);
      }
    }
    this.instancedPulses.instanceMatrix.needsUpdate = true;
  }

  public dispose(): void {
    this.geometries.forEach((g) => g.dispose());
    this.materials.forEach((m) => m.dispose());
  }
}
