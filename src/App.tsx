/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Compass,
  Footprints,
  GitBranch,
  Maximize2,
  Minimize2,
  Moon,
  Mountain,
  Orbit,
  RotateCcw,
  Settings,
  Sun,
  Sunrise,
  Tag,
} from 'lucide-react';
import { EngineeringDocsModal } from './components/EngineeringDocsModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoadingScreen } from './components/LoadingScreen';
import { SettingsDrawer } from './components/SettingsDrawer';
import { TourOverlayBar } from './components/TourOverlayBar';
import { UnitInspectorDrawer } from './components/UnitInspectorDrawer';
import { TOUR_STOPS } from './refinery/engineeringModel';
import {
  type ProjectedLabel,
  RefineryEngine,
} from './refinery/RefineryEngine';
import type {
  CameraFocusId,
  CameraMode,
  LayerKey,
  LayerVisibility,
  LightingPreset,
  QualityPreset,
  RefineryUnitId,
} from './refinery/types';

function RefineryViewport() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<RefineryEngine | null>(null);

  const [loadProgress, setLoadProgress] = useState(8);
  const [loadStatus, setLoadStatus] = useState('آماده‌سازی محیط...');
  const [isLoaded, setIsLoaded] = useState(false);

  const [selectedUnit, setSelectedUnit] = useState<RefineryUnitId | null>(null);
  const [hoveredUnit, setHoveredUnit] = useState<RefineryUnitId | null>(null);
  const [activeFocus, setActiveFocus] = useState<CameraFocusId>('overview');
  const [cameraMode, setCameraMode] = useState<CameraMode>('orbit');
  const [lighting, setLighting] = useState<LightingPreset>('golden-hour');
  const [quality, setQuality] = useState<QualityPreset>('high');
  const [processFlowEnabled, setProcessFlowEnabled] = useState<boolean>(false);
  const [cutawayEnabled, setCutawayEnabled] = useState<boolean>(false);
  const [labelsEnabled, setLabelsEnabled] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [docsOpen, setDocsOpen] = useState<boolean>(false);
  const [tourActive, setTourActive] = useState<boolean>(false);
  const [tourPlaying, setTourPlaying] = useState<boolean>(true);
  const [tourStopIndex, setTourStopIndex] = useState<number>(0);
  const [contextLost, setContextLost] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [projectedLabels, setProjectedLabels] = useState<ProjectedLabel[]>([]);
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1440
  );
  const [layers, setLayers] = useState<LayerVisibility>({
    process: true,
    pipes: true,
    storage: true,
    site: true,
  });

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    window.addEventListener('resize', onResize);
    document.addEventListener('fullscreenchange', onFs);
    return () => {
      window.removeEventListener('resize', onResize);
      document.removeEventListener('fullscreenchange', onFs);
    };
  }, []);

  // Mount Three.js engine once
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const timer = window.setTimeout(() => {
      const engine = new RefineryEngine(mountEl, {
        onSelectUnit: (unitId) => {
          setTourActive(false);
          setSelectedUnit(unitId);
          if (unitId) {
            setActiveFocus(unitId);
            setCameraMode('orbit');
          }
        },
        onHoverUnit: (unitId) => {
          setHoveredUnit(unitId);
        },
        onLabelsUpdate: (labels) => {
          setProjectedLabels(labels);
        },
        onContextLost: (lost) => {
          setContextLost(lost);
        },
        onProgress: (pct, status) => {
          setLoadProgress(pct);
          setLoadStatus(status);
        },
      });
      if (engine.isSoftwareGl) {
        setQuality('low');
      }
      engineRef.current = engine;
      window.setTimeout(() => setIsLoaded(true), 450);
    }, 30);

    return () => {
      window.clearTimeout(timer);
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  const applyTourStop = useCallback((idx: number) => {
    const stop = TOUR_STOPS[idx] ?? TOUR_STOPS[0];
    setTourStopIndex(idx);
    setActiveFocus(stop.focusId);
    setCameraMode('orbit');
    engineRef.current?.focusCamera(stop.focusId);
    engineRef.current?.selectUnit(stop.unitId);
    setSelectedUnit(null);
  }, []);

  // Auto-advance guided tour when playing
  useEffect(() => {
    if (!tourActive || !tourPlaying) return;
    const timer = window.setInterval(() => {
      setTourStopIndex((prev) => {
        const next = (prev + 1) % TOUR_STOPS.length;
        const stop = TOUR_STOPS[next];
        setActiveFocus(stop.focusId);
        engineRef.current?.focusCamera(stop.focusId);
        engineRef.current?.selectUnit(stop.unitId);
        return next;
      });
    }, 10000);
    return () => window.clearInterval(timer);
  }, [tourActive, tourPlaying]);

  // Escape closes docs, tour, inspector, or settings drawer cleanly
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'Escape') {
        if (docsOpen) {
          setDocsOpen(false);
        } else if (tourActive) {
          setTourActive(false);
          engineRef.current?.selectUnit(null);
        } else if (selectedUnit) {
          setSelectedUnit(null);
          engineRef.current?.selectUnit(null);
        } else if (settingsOpen) {
          setSettingsOpen(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [docsOpen, selectedUnit, settingsOpen, tourActive]);

  const handleSelectFocus = useCallback((focusId: CameraFocusId) => {
    setTourActive(false);
    setActiveFocus(focusId);
    setCameraMode(focusId === 'aerial' ? 'aerial' : focusId === 'ground' ? 'ground' : 'orbit');
    engineRef.current?.focusCamera(focusId);
    if (
      focusId === 'overview' ||
      focusId === 'entrance' ||
      focusId === 'aerial' ||
      focusId === 'ground'
    ) {
      setSelectedUnit(null);
      engineRef.current?.selectUnit(null);
    } else {
      setSelectedUnit(focusId);
      engineRef.current?.selectUnit(focusId);
    }
  }, []);

  const handleSetCameraMode = useCallback((mode: CameraMode) => {
    setTourActive(false);
    setSelectedUnit(null);
    engineRef.current?.selectUnit(null);
    setCameraMode(mode);
    setActiveFocus(mode === 'aerial' ? 'aerial' : mode === 'ground' ? 'ground' : 'overview');
    engineRef.current?.setCameraMode(mode);
  }, []);

  const handleStartTour = useCallback(() => {
    setSettingsOpen(false);
    setDocsOpen(false);
    setTourActive(true);
    setTourPlaying(true);
    applyTourStop(0);
  }, [applyTourStop]);

  const handleStopTour = useCallback(() => {
    setTourActive(false);
    setTourPlaying(false);
    setActiveFocus('overview');
    setCameraMode('orbit');
    engineRef.current?.focusCamera('overview');
    engineRef.current?.selectUnit(null);
  }, []);

  const handleChangeLighting = useCallback((preset: LightingPreset) => {
    setLighting(preset);
    engineRef.current?.setLightingPreset(preset);
  }, []);

  const handleChangeQuality = useCallback((q: QualityPreset) => {
    setQuality(q);
    engineRef.current?.setQualityPreset(q);
  }, []);

  const handleToggleProcessFlow = useCallback(() => {
    setProcessFlowEnabled((prev) => {
      const next = !prev;
      engineRef.current?.setProcessFlowVisible(next);
      return next;
    });
  }, []);

  const handleToggleCutaway = useCallback(() => {
    setCutawayEnabled((prev) => {
      const next = !prev;
      engineRef.current?.setCutawayMode(next);
      return next;
    });
  }, []);

  const handleToggleLabels = useCallback(() => {
    setLabelsEnabled((prev) => {
      const next = !prev;
      engineRef.current?.setLabelsEnabled(next);
      return next;
    });
  }, []);

  const handleToggleLayer = useCallback((key: LayerKey) => {
    setLayers((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      engineRef.current?.setLayerVisibility(next);
      return next;
    });
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const handleCloseInspector = useCallback(() => {
    setSelectedUnit(null);
    engineRef.current?.selectUnit(null);
  }, []);

  return (
    <main
      dir="rtl"
      className="relative w-screen h-screen overflow-hidden bg-[#08101c]"
      data-selected-unit={selectedUnit ?? 'none'}
      data-lighting={lighting}
    >
      {/* Dedicated Full-Viewport WebGL Mount Container */}
      <div
        ref={canvasMountRef}
        className="absolute inset-0 w-full h-full"
        aria-label="نمای تعاملی سه‌بعدی پالایشگاه نفت آفتاب"
      />

      {/* Minimal Top-Right Brand Mark & Settings Button */}
      <div className="fixed top-4 right-4 z-30 flex items-center gap-2">
        <div className="hidden sm:flex items-center gap-2.5 rounded-xl border border-white/12 bg-[#0c121a]/82 px-3.5 py-2 shadow-xl backdrop-blur-sm">
          <span className="h-2 w-2 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.85)]" />
          <div className="leading-tight">
            <div className="text-xs font-bold text-white tracking-tight">
              پالایشگاه نفت آفتاب
            </div>
            <div className="font-mono text-[9px] text-slate-400 tracking-wider ltr-nums">
              3D INDUSTRIAL TWIN
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setSettingsOpen((prev) => !prev)}
          aria-expanded={settingsOpen}
          aria-label="تنظیمات"
          className={`h-10 w-10 flex items-center justify-center rounded-xl border shadow-xl transition-colors cursor-pointer backdrop-blur-sm ${
            settingsOpen
              ? 'border-amber-400 bg-amber-500 text-slate-950'
              : 'border-white/12 bg-[#0c121a]/82 text-slate-200 hover:border-amber-400/60 hover:text-amber-300'
          }`}
        >
          <Settings className="h-5 w-5" />
        </button>
      </div>

      {/* Subtle Ground-Walk Hint Pill */}
      {cameraMode === 'ground' && !tourActive && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-20 rounded-lg border border-amber-400/35 bg-[#0c121a]/88 px-3 py-1.5 text-[11px] text-amber-200 shadow-lg backdrop-blur-sm pointer-events-none">
          حالت پیمایش زمین — حرکت با کلیدهای <span className="font-mono ltr-nums">WASD</span> یا جهت‌نماها
        </div>
      )}

      {/* Compact Unobtrusive Bottom Quick-Control Dock */}
      {!tourActive && (
        <nav
          aria-label="کنترل‌های سریع دوربین و نمایش"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 rounded-xl border border-white/12 bg-[#0c121a]/84 p-1.5 shadow-2xl backdrop-blur-sm max-w-[calc(100vw-1.5rem)] overflow-x-auto"
        >
          {/* Camera Modes */}
          <div className="flex items-center gap-0.5 pl-1.5 border-l border-white/10">
            <button
              type="button"
              onClick={() => handleSetCameraMode('orbit')}
              title="نمای مداری"
              aria-pressed={cameraMode === 'orbit'}
              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                cameraMode === 'orbit'
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white hover:bg-white/8'
              }`}
            >
              <Orbit className="h-3.5 w-3.5" />
              <span className="hidden md:inline">مداری</span>
            </button>
            <button
              type="button"
              onClick={() => handleSetCameraMode('aerial')}
              title="نمای هوایی"
              aria-pressed={cameraMode === 'aerial'}
              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                cameraMode === 'aerial'
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white hover:bg-white/8'
              }`}
            >
              <Mountain className="h-3.5 w-3.5" />
              <span className="hidden md:inline">هوایی</span>
            </button>
            <button
              type="button"
              onClick={() => handleSetCameraMode('ground')}
              title="پیمایش سطح زمین"
              aria-pressed={cameraMode === 'ground'}
              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                cameraMode === 'ground'
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white hover:bg-white/8'
              }`}
            >
              <Footprints className="h-3.5 w-3.5" />
              <span className="hidden md:inline">زمینی</span>
            </button>
          </div>

          {/* Lighting Switcher */}
          <div className="flex items-center gap-0.5 pl-1.5 border-l border-white/10">
            <button
              type="button"
              onClick={() => handleChangeLighting('night-shift')}
              title="شیفت شب"
              aria-pressed={lighting === 'night-shift'}
              className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                lighting === 'night-shift'
                  ? 'bg-white/18 text-amber-300'
                  : 'text-slate-400 hover:text-white hover:bg-white/8'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleChangeLighting('golden-hour')}
              title="عصر طلایی"
              aria-pressed={lighting === 'golden-hour'}
              className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                lighting === 'golden-hour'
                  ? 'bg-white/18 text-amber-300'
                  : 'text-slate-400 hover:text-white hover:bg-white/8'
              }`}
            >
              <Sunrise className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleChangeLighting('high-noon')}
              title="روز روشن"
              aria-pressed={lighting === 'high-noon'}
              className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                lighting === 'high-noon'
                  ? 'bg-white/18 text-amber-300'
                  : 'text-slate-400 hover:text-white hover:bg-white/8'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Quick Utility Buttons */}
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={handleStartTour}
              title="تور گردشگری هوشمند"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-amber-300 hover:bg-amber-500/15 cursor-pointer transition-colors whitespace-nowrap"
            >
              <Compass className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">تور</span>
            </button>
            <button
              type="button"
              onClick={handleToggleLabels}
              title="برچسب مجتمع‌ها"
              aria-pressed={labelsEnabled}
              className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                labelsEnabled
                  ? 'bg-white/18 text-white'
                  : 'text-slate-400 hover:text-white hover:bg-white/8'
              }`}
            >
              <Tag className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleToggleProcessFlow}
              title="نمایش جریان فرآیند"
              aria-pressed={processFlowEnabled}
              className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                processFlowEnabled
                  ? 'bg-amber-500/20 text-amber-300'
                  : 'text-slate-400 hover:text-white hover:bg-white/8'
              }`}
            >
              <GitBranch className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleSelectFocus('overview')}
              title="بازنشانی دوربین"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/8 cursor-pointer transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleToggleFullscreen}
              title={isFullscreen ? 'خروج از تمام‌صفحه' : 'تمام‌صفحه'}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/8 cursor-pointer transition-colors"
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </nav>
      )}

      {/* Consolidated Settings Drawer */}
      <SettingsDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        activeFocus={activeFocus}
        onSelectFocus={handleSelectFocus}
        lighting={lighting}
        onChangeLighting={handleChangeLighting}
        quality={quality}
        onChangeQuality={handleChangeQuality}
        processFlowEnabled={processFlowEnabled}
        onToggleProcessFlow={handleToggleProcessFlow}
        cutawayEnabled={cutawayEnabled}
        onToggleCutaway={handleToggleCutaway}
        labelsEnabled={labelsEnabled}
        onToggleLabels={handleToggleLabels}
        layers={layers}
        onToggleLayer={handleToggleLayer}
        onStartTour={handleStartTour}
        onOpenDocs={() => {
          setSettingsOpen(false);
          setDocsOpen(true);
        }}
      />

      {/* Guided Tour Overlay Bar */}
      {tourActive && (
        <TourOverlayBar
          stopIndex={tourStopIndex}
          isPlaying={tourPlaying}
          onPrev={() =>
            applyTourStop(
              (tourStopIndex - 1 + TOUR_STOPS.length) % TOUR_STOPS.length
            )
          }
          onNext={() => applyTourStop((tourStopIndex + 1) % TOUR_STOPS.length)}
          onTogglePlay={() => setTourPlaying((p) => !p)}
          onStop={handleStopTour}
        />
      )}

      {/* Optional Projected 3D Labels */}
      {labelsEnabled && (
        <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
          {projectedLabels.map((lbl) => {
            if (!lbl.visible) return null;
            if (settingsOpen && lbl.x > viewportWidth - 400 && lbl.y < 600) {
              return null;
            }
            const isSelected = selectedUnit === lbl.id;
            const isHovered = hoveredUnit === lbl.id;
            return (
              <button
                key={lbl.id}
                type="button"
                onClick={() => handleSelectFocus(lbl.id)}
                style={{
                  transform: `translate(${lbl.x}px, ${lbl.y}px) translate(-50%, -100%)`,
                }}
                className={`pointer-events-auto absolute top-0 left-0 px-2.5 py-1 rounded-md border text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  isSelected
                    ? 'border-amber-400 bg-amber-500 text-slate-950 font-semibold shadow-lg'
                    : isHovered
                    ? 'border-amber-400/70 bg-[#0c121a]/95 text-white shadow-md'
                    : 'border-white/15 bg-[#0c121a]/88 text-slate-200 hover:border-amber-400/60 hover:text-white'
                }`}
              >
                <span className="font-mono text-[10px] opacity-80 ml-1.5 ltr-nums">
                  {lbl.code}
                </span>
                <span>{lbl.shortName}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Selected Unit Engineering Inspector */}
      {selectedUnit && !tourActive && (
        <UnitInspectorDrawer
          unitId={selectedUnit}
          onClose={handleCloseInspector}
          onSelectUnit={(id) => handleSelectFocus(id)}
          onFocusUnit={(id) => handleSelectFocus(id)}
          onReturnOverview={() => handleSelectFocus('overview')}
        />
      )}

      {/* Engineering Documentation Modal */}
      <EngineeringDocsModal
        open={docsOpen}
        onClose={() => setDocsOpen(false)}
      />

      {/* Loading Screen */}
      <LoadingScreen progress={loadProgress} status={loadStatus} done={isLoaded} />

      {/* WebGL Context Lost Graceful Recovery */}
      {contextLost && (
        <div
          role="alert"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b1016]/95 p-6 text-center"
        >
          <div className="max-w-md rounded-xl border border-white/15 bg-[#111822] p-6">
            <h2 className="text-lg font-semibold text-white">
              موتور گرافیک سه‌بعدی متوقف شد
            </h2>
            <p className="mt-2 text-xs text-slate-300 leading-relaxed">
              مرورگر به‌دلیل محدودیت منابع، بافت گرافیکی WebGL را متوقف کرد. برای بازگردانی نمای تعاملی صفحه را بارگذاری مجدد کنید.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 cursor-pointer"
            >
              بارگذاری مجدد
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <RefineryViewport />
    </ErrorBoundary>
  );
}
