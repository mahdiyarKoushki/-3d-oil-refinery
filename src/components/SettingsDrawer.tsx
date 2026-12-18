import {
  BookOpen,
  Compass,
  DoorOpen,
  Eye,
  GitBranch,
  Layers,
  Moon,
  Sun,
  Sunrise,
  Tag,
  X,
} from 'lucide-react';
import {
  computeFacilityBalance,
  PROCESS_STREAMS,
  REFINERY_UNIT_LIST,
  REFINERY_UNITS,
} from '../refinery/engineeringModel';
import type {
  CameraFocusId,
  LayerKey,
  LayerVisibility,
  LightingPreset,
} from '../refinery/types';

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
  activeFocus: CameraFocusId;
  onSelectFocus: (focusId: CameraFocusId) => void;
  lighting: LightingPreset;
  onChangeLighting: (preset: LightingPreset) => void;
  processFlowEnabled: boolean;
  onToggleProcessFlow: () => void;
  cutawayEnabled: boolean;
  onToggleCutaway: () => void;
  labelsEnabled: boolean;
  onToggleLabels: () => void;
  layers: LayerVisibility;
  onToggleLayer: (key: LayerKey) => void;
  onStartTour: () => void;
  onOpenDocs: () => void;
}

const FACILITY_SUMMARY = computeFacilityBalance(REFINERY_UNITS);

const LAYER_ITEMS: Array<{ key: LayerKey; label: string }> = [
  { key: 'process', label: 'واحدهای فرآیندی' },
  { key: 'pipes', label: 'پایپ‌رک‌ها' },
  { key: 'storage', label: 'ذخیره‌سازی و ارسال' },
  { key: 'site', label: 'یوتیلیتی و فلر' },
];

export function SettingsDrawer({
  open,
  onClose,
  activeFocus,
  onSelectFocus,
  lighting,
  onChangeLighting,
  processFlowEnabled,
  onToggleProcessFlow,
  cutawayEnabled,
  onToggleCutaway,
  labelsEnabled,
  onToggleLabels,
  layers,
  onToggleLayer,
  onStartTour,
  onOpenDocs,
}: SettingsDrawerProps) {
  if (!open) return null;

  return (
    <aside
      aria-label="تنظیمات و کنترل‌های پالایشگاه نفت آفتاب"
      className="fixed top-16 right-4 z-30 w-[min(365px,calc(100vw-2rem))] max-h-[calc(100vh-5.5rem)] flex flex-col rounded-xl border border-white/15 bg-[#0f141b]/95 shadow-2xl overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 px-4 pt-3.5 pb-3 border-b border-white/10">
        <div className="min-w-0">
          <h2
            className="text-base font-bold text-white tracking-tight truncate"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            پالایشگاه نفت آفتاب
          </h2>
          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-400 tabular-nums">
            <span className="text-emerald-400 font-medium">در حال بهره‌برداری</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="font-mono ltr-nums">
              {FACILITY_SUMMARY.totalCrudeCapacityBpd.toLocaleString('fa-IR')} بشکه/روز
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span>۸ مجتمع</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="بستن منوی تنظیمات"
          className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/8 cursor-pointer transition-colors shrink-0"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable Settings Sections */}
      <div className="flex-1 overflow-y-auto industrial-scroll px-4 py-3.5 space-y-4">
        {/* Guided Tour Action */}
        <button
          type="button"
          onClick={onStartTour}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-amber-500 hover:bg-amber-400 px-3 py-2.5 text-xs font-bold text-slate-950 cursor-pointer transition-colors shadow-lg"
        >
          <Compass className="h-4 w-4" />
          <span>شروع تور گردشگری پالایشگاه نفت آفتاب</span>
        </button>

        {/* Lighting Presets */}
        <section>
          <div className="text-xs font-semibold text-slate-200 mb-2">
            نورپردازی محیطی
          </div>
          <div
            role="group"
            aria-label="نورپردازی محیطی"
            className="grid grid-cols-3 gap-1.5 rounded-lg bg-white/5 p-1"
          >
            <button
              type="button"
              onClick={() => onChangeLighting('night-shift')}
              aria-pressed={lighting === 'night-shift'}
              className={`inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                lighting === 'night-shift'
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              <span>شیفت شب</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeLighting('golden-hour')}
              aria-pressed={lighting === 'golden-hour'}
              className={`inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                lighting === 'golden-hour'
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Sunrise className="h-3.5 w-3.5" />
              <span>ساعت طلایی</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeLighting('high-noon')}
              aria-pressed={lighting === 'high-noon'}
              className={`inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                lighting === 'high-noon'
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              <span>ظهر آفتابی</span>
            </button>
          </div>
        </section>

        {/* Camera & Unit Focus */}
        <section>
          <div className="text-xs font-semibold text-slate-200 mb-2">
            تمرکز دوربین و مجتمع‌ها
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => onSelectFocus('overview')}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium text-center transition-colors cursor-pointer ${
                activeFocus === 'overview'
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'border border-white/10 bg-white/[0.03] text-slate-300 hover:text-white hover:bg-white/8'
              }`}
            >
              نمای کلی سایت
            </button>
            <button
              type="button"
              onClick={() => onSelectFocus('entrance')}
              className={`inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                activeFocus === 'entrance'
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'border border-white/10 bg-white/[0.03] text-slate-300 hover:text-white hover:bg-white/8'
              }`}
            >
              <DoorOpen className="h-3.5 w-3.5 shrink-0" />
              <span>تابلو ورودی</span>
            </button>
            {REFINERY_UNIT_LIST.map((u) => {
              const isActive = activeFocus === u.id;
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => onSelectFocus(u.id)}
                  className={`px-2.5 py-1.5 rounded-md text-[11px] font-medium truncate text-right transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'border border-white/10 bg-white/[0.03] text-slate-300 hover:text-white hover:bg-white/8'
                  }`}
                >
                  {u.shortName}
                </button>
              );
            })}
          </div>
        </section>

        {/* Visual Modes & Tooltips Toggle */}
        <section>
          <div className="text-xs font-semibold text-slate-200 mb-2">
            حالت‌های نمایش و راهنماها
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={onToggleProcessFlow}
              aria-pressed={processFlowEnabled}
              className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-md text-[11px] font-medium border cursor-pointer transition-colors ${
                processFlowEnabled
                  ? 'border-amber-400/60 bg-amber-500/15 text-amber-300'
                  : 'border-white/10 bg-white/5 text-slate-300 hover:text-white'
              }`}
            >
              <GitBranch className="h-3.5 w-3.5 shrink-0" />
              <span>جریان فرآیند</span>
            </button>

            <button
              type="button"
              onClick={onToggleCutaway}
              aria-pressed={cutawayEnabled}
              className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-md text-[11px] font-medium border cursor-pointer transition-colors ${
                cutawayEnabled
                  ? 'border-sky-400/60 bg-sky-500/15 text-sky-300'
                  : 'border-white/10 bg-white/5 text-slate-300 hover:text-white'
              }`}
            >
              <Eye className="h-3.5 w-3.5 shrink-0" />
              <span>اشعه ایکس</span>
            </button>

            <button
              type="button"
              onClick={onToggleLabels}
              aria-pressed={labelsEnabled}
              className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-md text-[11px] font-medium border cursor-pointer transition-colors ${
                labelsEnabled
                  ? 'border-slate-400/60 bg-white/15 text-white'
                  : 'border-white/10 bg-white/5 text-slate-300 hover:text-white'
              }`}
            >
              <Tag className="h-3.5 w-3.5 shrink-0" />
              <span>برچسب‌ها</span>
            </button>
          </div>
        </section>

        {/* Scene Layers */}
        <section>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200 mb-2">
            <Layers className="h-3.5 w-3.5 text-amber-400" />
            <span>لایه‌های سازه‌ای</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {LAYER_ITEMS.map((item) => {
              const active = layers[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onToggleLayer(item.key)}
                  aria-pressed={active}
                  className={`px-2.5 py-1.5 rounded-md text-[11px] font-medium cursor-pointer transition-colors ${
                    active
                      ? 'bg-slate-700/80 text-slate-100 border border-white/15'
                      : 'bg-transparent text-slate-500 border border-white/8 hover:text-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Active Process Streams Legend */}
        {processFlowEnabled && (
          <section className="rounded-lg border border-white/8 bg-white/[0.02] p-3">
            <div className="text-[11px] font-semibold text-slate-200 mb-2">
              راهنمای جریان‌های فعال فرآیندی
            </div>
            <div className="space-y-1.5">
              {PROCESS_STREAMS.map((stream) => (
                <div
                  key={stream.id}
                  className="flex items-center justify-between gap-2 text-[11px] text-slate-300"
                >
                  <span className="inline-flex items-center gap-1.5 min-w-0">
                    <span
                      className="inline-block h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: stream.cssColor }}
                    />
                    <span className="truncate">{stream.name}</span>
                  </span>
                  <span className="font-mono text-slate-400 tabular-nums ltr-nums shrink-0">
                    {Math.round(stream.flowRateBpd / 1000).toLocaleString('fa-IR')}k بشکه
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Technical Docs Trigger */}
        <button
          type="button"
          onClick={onOpenDocs}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-white/12 bg-white/5 hover:bg-white/10 px-3 py-2 text-xs font-medium text-slate-200 hover:text-white cursor-pointer transition-colors"
        >
          <BookOpen className="h-3.5 w-3.5 text-amber-400" />
          <span>مشاهده مستندات فنی و کاتالوگ دارایی‌ها</span>
        </button>
      </div>
    </aside>
  );
}
