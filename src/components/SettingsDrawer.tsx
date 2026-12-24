import { useMemo, useState } from 'react';
import {
  BookOpen,
  Compass,
  DoorOpen,
  Eye,
  Gauge,
  GitBranch,
  Layers,
  Moon,
  Search,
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
  QualityPreset,
  RefineryUnitSpec,
} from '../refinery/types';

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
  activeFocus: CameraFocusId;
  onSelectFocus: (focusId: CameraFocusId) => void;
  lighting: LightingPreset;
  onChangeLighting: (preset: LightingPreset) => void;
  quality: QualityPreset;
  onChangeQuality: (quality: QualityPreset) => void;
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

const CATEGORY_FILTERS: Array<{ id: 'all' | RefineryUnitSpec['category']; label: string }> = [
  { id: 'all', label: 'همه' },
  { id: 'process', label: 'فرآیندی' },
  { id: 'storage', label: 'مخازن' },
  { id: 'site', label: 'یوتیلیتی' },
];

export function SettingsDrawer({
  open,
  onClose,
  activeFocus,
  onSelectFocus,
  lighting,
  onChangeLighting,
  quality,
  onChangeQuality,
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
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | RefineryUnitSpec['category']>('all');

  const filteredUnits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return REFINERY_UNIT_LIST.filter((u) => {
      if (categoryFilter !== 'all' && u.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.shortName.toLowerCase().includes(q) ||
        u.code.toLowerCase().includes(q) ||
        u.subAssemblies.some((s) => s.name.toLowerCase().includes(q) || s.tag.toLowerCase().includes(q))
      );
    });
  }, [searchQuery, categoryFilter]);

  if (!open) return null;

  return (
    <aside
      aria-label="تنظیمات و کنترل‌های پالایشگاه نفت آفتاب"
      className="fixed top-16 right-4 z-30 w-[min(368px,calc(100vw-2rem))] max-h-[calc(100vh-8.5rem)] flex flex-col rounded-xl border border-white/15 bg-[#0c121a]/95 shadow-2xl overflow-hidden"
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
            <span className="text-emerald-400 font-medium">مدل مفهومی</span>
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

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto industrial-scroll px-4 py-3.5 space-y-4">
        {/* Guided Tour Action */}
        <button
          type="button"
          onClick={onStartTour}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-amber-500 hover:bg-amber-400 px-3 py-2.5 text-xs font-bold text-slate-950 cursor-pointer transition-colors shadow-lg"
        >
          <Compass className="h-4 w-4" />
          <span>شروع تور گردشگری پالایشگاه</span>
        </button>

        {/* Lighting Presets */}
        <section>
          <div className="text-[11px] font-semibold text-slate-300 mb-2">
            نورپردازی و اتمسفر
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
              className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-md text-[11px] font-medium cursor-pointer transition-colors ${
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
              className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-md text-[11px] font-medium cursor-pointer transition-colors ${
                lighting === 'golden-hour'
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Sunrise className="h-3.5 w-3.5" />
              <span>عصر طلایی</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeLighting('high-noon')}
              aria-pressed={lighting === 'high-noon'}
              className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-md text-[11px] font-medium cursor-pointer transition-colors ${
                lighting === 'high-noon'
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              <span>روز روشن</span>
            </button>
          </div>
        </section>

        {/* Searchable Equipment Directory & Filter */}
        <section>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-slate-300">
              فهرست مجتمع‌ها و تجهیزات
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onSelectFocus('overview')}
                className={`px-2 py-0.5 rounded text-[10px] font-medium cursor-pointer transition-colors ${
                  activeFocus === 'overview'
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-white/6 text-slate-300 hover:text-white'
                }`}
              >
                نمای کلی
              </button>
              <button
                type="button"
                onClick={() => onSelectFocus('entrance')}
                className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded text-[10px] font-medium cursor-pointer transition-colors ${
                  activeFocus === 'entrance'
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-white/6 text-slate-300 hover:text-white'
                }`}
              >
                <DoorOpen className="h-3 w-3" />
                <span>ورودی</span>
              </button>
            </div>
          </div>

          <div className="relative mb-2">
            <Search className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="جستجوی واحد، برج یا کد تجهیز..."
              aria-label="جستجوی واحد، برج یا کد تجهیز"
              className="w-full rounded-lg border border-white/10 bg-white/[0.04] pr-8 pl-3 py-1.5 text-[11px] text-slate-100 placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 mb-2">
            {CATEGORY_FILTERS.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={`flex-1 rounded-md py-1 text-[10px] font-medium cursor-pointer transition-colors ${
                  categoryFilter === cat.id
                    ? 'bg-white/14 text-white border border-white/20'
                    : 'bg-white/[0.02] text-slate-400 border border-transparent hover:text-slate-200'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-1 max-h-48 overflow-y-auto industrial-scroll pl-0.5">
            {filteredUnits.map((u) => {
              const isActive = activeFocus === u.id;
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => onSelectFocus(u.id)}
                  className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-right transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'border border-white/8 bg-white/[0.03] text-slate-200 hover:bg-white/8'
                  }`}
                >
                  <span className="text-[11px] truncate">{u.shortName}</span>
                  <span
                    className={`font-mono text-[10px] ltr-nums shrink-0 ${
                      isActive ? 'text-slate-900' : 'text-amber-400/80'
                    }`}
                  >
                    {u.code}
                  </span>
                </button>
              );
            })}
            {filteredUnits.length === 0 && (
              <div className="py-3 text-center text-[11px] text-slate-500">
                موردی یافت نشد
              </div>
            )}
          </div>
        </section>

        {/* Visual Modes */}
        <section>
          <div className="text-[11px] font-semibold text-slate-300 mb-2">
            حالت‌های نمایش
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
              <span>جریان</span>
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

        {/* Rendering Quality */}
        <section>
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-300 mb-2">
            <Gauge className="h-3.5 w-3.5 text-amber-400" />
            <span>کیفیت رندر گرافیکی</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-white/5 p-1">
            {(
              [
                { id: 'high', label: 'بالا' },
                { id: 'medium', label: 'متوسط' },
                { id: 'low', label: 'پایین' },
              ] as Array<{ id: QualityPreset; label: string }>
            ).map((q) => (
              <button
                key={q.id}
                type="button"
                onClick={() => onChangeQuality(q.id)}
                aria-pressed={quality === q.id}
                className={`py-1.5 rounded-md text-[11px] font-medium cursor-pointer transition-colors ${
                  quality === q.id
                    ? 'bg-slate-200 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                {q.label}
              </button>
            ))}
          </div>
        </section>

        {/* Scene Layers */}
        <section>
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-300 mb-2">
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
              راهنمای جریان‌های فرآیندی (نمایشی)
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
                    {Math.round(stream.flowRateBpd / 1000).toLocaleString('fa-IR')}k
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
          <span>مستندات فنی و کاتالوگ دارایی‌ها</span>
        </button>
      </div>
    </aside>
  );
}
