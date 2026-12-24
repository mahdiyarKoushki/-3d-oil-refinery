export type RefineryUnitId =
  | 'cdu-vdu'
  | 'fcc'
  | 'hydro-reformer'
  | 'alkylation'
  | 'sulfur-recovery'
  | 'tank-farm'
  | 'loading-terminal'
  | 'utilities-flare';

export type CameraFocusId = RefineryUnitId | 'overview' | 'entrance' | 'aerial' | 'ground';

export type CameraMode = 'orbit' | 'aerial' | 'ground';

export type QualityPreset = 'high' | 'medium' | 'low';

export type LightingPreset = 'golden-hour' | 'high-noon' | 'night-shift';

export type LayerKey = 'process' | 'pipes' | 'storage' | 'site';

export type LayerVisibility = Record<LayerKey, boolean>;

export type AccuracyTier = 'engineering-standard' | 'conceptual-layout';

export interface OperatingMetric {
  label: string;
  baseValue: number;
  decimals: number;
  jitterPct: number;
  unit: string;
  nominalRange: string;
}

export interface SubAssemblyNote {
  name: string;
  tag: string;
  modelingMethod: string;
  dimensions: string;
  accuracy: AccuracyTier;
}

export interface RefineryUnitSpec {
  id: RefineryUnitId;
  code: string;
  name: string;
  shortName: string;
  category: 'process' | 'storage' | 'site';
  summary: string;
  throughputBpd: number;
  accuracyTier: AccuracyTier;
  accuracySummary: string;
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
  anchorPosition: [number, number, number];
  padBounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  metrics: OperatingMetric[];
  subAssemblies: SubAssemblyNote[];
  downstreamUnitIds: RefineryUnitId[];
}

export interface ProcessStreamSpec {
  id: string;
  name: string;
  fromUnit: RefineryUnitId;
  toUnit: RefineryUnitId;
  colorHex: number;
  cssColor: string;
  flowRateBpd: number;
  temperatureC: number;
  waypoints: [number, number, number][];
}

export interface TourStopSpec {
  id: string;
  focusId: CameraFocusId;
  unitId: RefineryUnitId | null;
  title: string;
  narration: string;
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
}

export interface DocEntry {
  id: 'accuracy' | 'catalog' | 'status';
  title: string;
  subtitle: string;
  sections: Array<{
    heading: string;
    bullets: string[];
  }>;
}
