/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Settings } from 'lucide-react';
import { EngineeringDocsModal } from './components/EngineeringDocsModal';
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
  LayerKey,
  LayerVisibility,
  LightingPreset,
  RefineryUnitId,
} from './refinery/types';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<RefineryEngine | null>(null);

  const [selectedUnit, setSelectedUnit] = useState<RefineryUnitId | null>(null);
  const [hoveredUnit, setHoveredUnit] = useState<RefineryUnitId | null>(null);
  const [activeFocus, setActiveFocus] = useState<CameraFocusId>('overview');
  const [lighting, setLighting] = useState<LightingPreset>('night-shift');
  const [processFlowEnabled, setProcessFlowEnabled] = useState<boolean>(true);
  const [cutawayEnabled, setCutawayEnabled] = useState<boolean>(false);
  const [labelsEnabled, setLabelsEnabled] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [docsOpen, setDocsOpen] = useState<boolean>(false);
  const [tourActive, setTourActive] = useState<boolean>(false);
  const [tourPlaying, setTourPlaying] = useState<boolean>(true);
  const [tourStopIndex, setTourStopIndex] = useState<number>(0);
  const [contextLost, setContextLost] = useState<boolean>(false);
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
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Mount Three.js engine once
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const engine = new RefineryEngine(mountEl, {
      onSelectUnit: (unitId) => {
        setTourActive(false);
        setSelectedUnit(unitId);
        if (unitId) setActiveFocus(unitId);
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
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const applyTourStop = useCallback((idx: number) => {
    const stop = TOUR_STOPS[idx] ?? TOUR_STOPS[0];
    setTourStopIndex(idx);
    setActiveFocus(stop.focusId);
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
    engineRef.current?.focusCamera(focusId);
    if (focusId === 'overview' || focusId === 'entrance') {
      setSelectedUnit(null);
      engineRef.current?.selectUnit(null);
    } else {
      setSelectedUnit(focusId);
      engineRef.current?.selectUnit(focusId);
    }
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
    engineRef.current?.focusCamera('overview');
    engineRef.current?.selectUnit(null);
  }, []);

  const handleChangeLighting = useCallback((preset: LightingPreset) => {
    setLighting(preset);
    engineRef.current?.setLightingPreset(preset);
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

  const handleCloseInspector = useCallback(() => {
    setSelectedUnit(null);
    engineRef.current?.selectUnit(null);
  }, []);

  return (
    <main
      dir="rtl"
      className="relative w-screen h-screen overflow-hidden bg-[#070d16]"
      data-selected-unit={selectedUnit ?? 'none'}
      data-lighting={lighting}
    >
      {/* Dedicated Full-Viewport WebGL Mount Container */}
      <div
        ref={canvasMountRef}
        className="absolute inset-0 w-full h-full"
        aria-label="نمای تعاملی سه‌بعدی پالایشگاه نفت آفتاب"
      />

      {/* Single Clean Settings Icon Button */}
      <button
        type="button"
        onClick={() => setSettingsOpen((prev) => !prev)}
        aria-expanded={settingsOpen}
        aria-label="تنظیمات"
        className={`fixed top-4 right-4 z-30 h-10 w-10 flex items-center justify-center rounded-xl border shadow-xl transition-colors cursor-pointer ${
          settingsOpen
            ? 'border-amber-400 bg-amber-500 text-slate-950'
            : 'border-white/15 bg-[#0f141b]/88 text-slate-200 hover:border-amber-400/60 hover:text-amber-300'
        }`}
      >
        <Settings className="h-5 w-5" />
      </button>

      {/* Consolidated Settings Drawer */}
      <SettingsDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        activeFocus={activeFocus}
        onSelectFocus={handleSelectFocus}
        lighting={lighting}
        onChangeLighting={handleChangeLighting}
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

      {/* Guided Tour Overlay Bar (shown only while tour is active) */}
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

      {/* Optional Projected 3D Labels (off by default) */}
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
                    ? 'border-amber-400/70 bg-[#0f141b]/95 text-white shadow-md'
                    : 'border-white/15 bg-[#0f141b]/88 text-slate-200 hover:border-amber-400/60 hover:text-white'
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
        />
      )}

      {/* Engineering Documentation Modal */}
      <EngineeringDocsModal
        open={docsOpen}
        onClose={() => setDocsOpen(false)}
      />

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
