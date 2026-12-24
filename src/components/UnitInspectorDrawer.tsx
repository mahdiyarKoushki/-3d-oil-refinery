import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  PROCESS_STREAMS,
  REFINERY_UNIT_LIST,
  REFINERY_UNITS,
} from '../refinery/engineeringModel';
import type { OperatingMetric, RefineryUnitId } from '../refinery/types';

interface UnitInspectorDrawerProps {
  unitId: RefineryUnitId;
  onClose: () => void;
  onSelectUnit: (unitId: RefineryUnitId) => void;
  onFocusUnit: (unitId: RefineryUnitId) => void;
  onReturnOverview: () => void;
}

function formatLiveMetric(
  metric: OperatingMetric,
  tick: number,
  index: number
): string {
  const wave =
    metric.jitterPct > 0
      ? Math.sin(tick * 1.15 + index * 2.1) * metric.jitterPct
      : 0;
  const val = metric.baseValue * (1 + wave);
  return val.toLocaleString('fa-IR', {
    minimumFractionDigits: metric.decimals,
    maximumFractionDigits: metric.decimals,
  });
}

export function UnitInspectorDrawer({
  unitId,
  onClose,
  onSelectUnit,
  onFocusUnit,
  onReturnOverview,
}: UnitInspectorDrawerProps) {
  const [sensorTick, setSensorTick] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSensorTick((t) => t + 1);
    }, 1500);
    return () => window.clearInterval(id);
  }, []);

  const unit = REFINERY_UNITS[unitId];
  const currentIndex = REFINERY_UNIT_LIST.findIndex((u) => u.id === unitId);
  const prevUnit =
    REFINERY_UNIT_LIST[
      (currentIndex - 1 + REFINERY_UNIT_LIST.length) % REFINERY_UNIT_LIST.length
    ];
  const nextUnit =
    REFINERY_UNIT_LIST[(currentIndex + 1) % REFINERY_UNIT_LIST.length];

  const relatedStreams = PROCESS_STREAMS.filter(
    (s) => s.fromUnit === unitId || s.toUnit === unitId
  );

  return (
    <aside
      aria-label={`بازرس مهندسی ${unit.name}`}
      className="fixed top-4 left-4 z-20 w-[min(368px,calc(100vw-2rem))] max-h-[calc(100vh-110px)] flex flex-col rounded-xl border border-white/12 bg-[#0c121a]/95 shadow-2xl overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 px-4 pt-4 pb-3 border-b border-white/10">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-amber-400 font-mono tabular-nums">
            <span className="ltr-nums">{unit.code}</span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span className="text-slate-400 font-sans text-[11px]">
              {unit.accuracyTier === 'engineering-standard'
                ? 'مطابق استاندارد مهندسی'
                : 'بازسازی مفهومی'}
            </span>
          </div>
          <h2
            className="mt-1 text-base font-bold text-white tracking-tight leading-snug"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {unit.name}
          </h2>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => onSelectUnit(prevUnit.id)}
            aria-label={`واحد قبلی: ${prevUnit.shortName}`}
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/8 cursor-pointer transition-colors"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onSelectUnit(nextUnit.id)}
            aria-label={`واحد بعدی: ${nextUnit.shortName}`}
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/8 cursor-pointer transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پنل بازرسی واحد"
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/8 cursor-pointer transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Camera Action Bar */}
      <div className="grid grid-cols-2 gap-2 px-4 py-2.5 border-b border-white/8 bg-white/[0.02]">
        <button
          type="button"
          onClick={() => onFocusUnit(unitId)}
          className="inline-flex items-center justify-center gap-1.5 rounded-md bg-amber-500/15 border border-amber-400/40 px-2.5 py-1.5 text-[11px] font-medium text-amber-300 hover:bg-amber-500/25 cursor-pointer transition-colors"
        >
          <Crosshair className="h-3.5 w-3.5" />
          <span>تمرکز دوربین</span>
        </button>
        <button
          type="button"
          onClick={onReturnOverview}
          className="inline-flex items-center justify-center gap-1.5 rounded-md bg-white/5 border border-white/10 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:bg-white/10 cursor-pointer transition-colors"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>بازگشت به نمای کلی</span>
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto industrial-scroll px-4 py-3.5 space-y-4">
        <p className="text-xs leading-relaxed text-slate-300">{unit.summary}</p>

        {/* Illustrative Telemetry Grid */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-slate-200">
              پارامترهای عملیاتی نمونه
            </span>
            <span className="text-[10px] text-slate-500">مقادیر نمایشی/مرجع</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {unit.metrics.map((m, idx) => (
              <div
                key={m.label}
                className="rounded-lg border border-white/8 bg-white/[0.03] px-3 py-2"
              >
                <div className="text-[10px] text-slate-400">{m.label}</div>
                <div className="mt-0.5 flex items-baseline gap-1 font-mono tabular-nums">
                  <span className="text-sm font-semibold text-white ltr-nums">
                    {formatLiveMetric(m, sensorTick, idx)}
                  </span>
                  <span className="text-[10px] text-amber-400">{m.unit}</span>
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5 tabular-nums">
                  محدوده: {m.nominalRange}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Sub-Assemblies */}
        <div>
          <h3 className="text-[11px] font-semibold text-slate-200 mb-2">
            زیرمجموعه‌های مهندسی سه‌بعدی
          </h3>
          <div className="divide-y divide-white/8 border-t border-b border-white/8">
            {unit.subAssemblies.map((sub) => (
              <div key={sub.tag} className="py-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-100">
                    {sub.name}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400 shrink-0 ltr-nums">
                    {sub.dimensions}
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-slate-400">
                  {sub.modelingMethod}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Connected Process Streams */}
        {relatedStreams.length > 0 && (
          <div>
            <h3 className="text-[11px] font-semibold text-slate-200 mb-2">
              جریان‌های متصل فرآیندی
            </h3>
            <div className="space-y-1.5">
              {relatedStreams.map((stream) => {
                const targetId =
                  stream.fromUnit === unitId ? stream.toUnit : stream.fromUnit;
                const directionLabel =
                  stream.fromUnit === unitId ? 'خروجی به' : 'ورودی از';
                const targetName = REFINERY_UNITS[targetId].shortName;
                return (
                  <button
                    key={stream.id}
                    type="button"
                    onClick={() => onSelectUnit(targetId)}
                    className="w-full flex items-center justify-between gap-2 rounded-lg border border-white/8 bg-white/[0.02] hover:bg-white/[0.06] px-3 py-2 text-right transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="inline-block h-2 w-2 rounded-full shrink-0"
                          style={{ backgroundColor: stream.cssColor }}
                        />
                        <span className="text-xs font-medium text-slate-200 truncate">
                          {stream.name}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5 font-mono tabular-nums">
                        {directionLabel} {targetName} ·{' '}
                        <span className="ltr-nums">
                          {stream.flowRateBpd.toLocaleString('fa-IR')}
                        </span>{' '}
                        بشکه/روز
                      </div>
                    </div>
                    <ArrowLeft className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Provenance / Accuracy Note */}
        <div className="pt-2 border-t border-white/8">
          <div className="text-[10px] font-medium text-slate-300">
            منبع و سطح دقت مدل‌سازی
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
            {unit.accuracySummary}
          </p>
        </div>
      </div>
    </aside>
  );
}
