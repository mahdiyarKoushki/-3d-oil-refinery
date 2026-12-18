import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Pause,
  Play,
  X,
} from 'lucide-react';
import { TOUR_STOPS } from '../refinery/engineeringModel';

interface TourOverlayBarProps {
  stopIndex: number;
  isPlaying: boolean;
  onPrev: () => void;
  onNext: () => void;
  onTogglePlay: () => void;
  onStop: () => void;
}

export function TourOverlayBar({
  stopIndex,
  isPlaying,
  onPrev,
  onNext,
  onTogglePlay,
  onStop,
}: TourOverlayBarProps) {
  const stop = TOUR_STOPS[stopIndex] ?? TOUR_STOPS[0];
  const total = TOUR_STOPS.length;

  return (
    <section
      aria-label="راهنمای تور گردشگری پالایشگاه نفت آفتاب"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 w-[min(620px,calc(100vw-2rem))] rounded-xl border border-amber-400/35 bg-[#0f141b]/95 px-4 py-3 shadow-2xl"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[11px] text-amber-400 font-medium tabular-nums">
            <Compass className="h-3.5 w-3.5 shrink-0" />
            <span>
              تور بازدید · ایستگاه {(stopIndex + 1).toLocaleString('fa-IR')} از{' '}
              {total.toLocaleString('fa-IR')}
            </span>
          </div>
          <h3
            className="mt-0.5 text-sm sm:text-base font-bold text-white truncate"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {stop.title}
          </h3>
        </div>

        <button
          type="button"
          onClick={onStop}
          aria-label="خروج از تور گردشگری"
          className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/8 cursor-pointer transition-colors shrink-0"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
        {stop.narration}
      </p>

      {/* Progress dots & navigation controls */}
      <div className="mt-3 flex items-center justify-between gap-3 pt-2.5 border-t border-white/10">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onPrev}
            aria-label="ایستگاه قبلی"
            className="inline-flex items-center gap-1 rounded-md border border-white/12 bg-white/5 hover:bg-white/10 px-2.5 py-1 text-xs font-medium text-slate-200 cursor-pointer transition-colors"
          >
            <ChevronRight className="h-3.5 w-3.5" />
            <span>قبلی</span>
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'توقف حرکت خودکار' : 'ادامه حرکت خودکار'}
            className="inline-flex items-center gap-1 rounded-md bg-amber-500 hover:bg-amber-400 px-3 py-1 text-xs font-semibold text-slate-950 cursor-pointer transition-colors"
          >
            {isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                <span>توقف</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                <span>ادامه</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onNext}
            aria-label="ایستگاه بعدی"
            className="inline-flex items-center gap-1 rounded-md border border-white/12 bg-white/5 hover:bg-white/10 px-2.5 py-1 text-xs font-medium text-slate-200 cursor-pointer transition-colors"
          >
            <span>بعدی</span>
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Clean thin progress bar */}
        <div
          aria-hidden="true"
          className="hidden sm:flex items-center gap-1 flex-1 max-w-[180px]"
        >
          {TOUR_STOPS.map((s, idx) => (
            <div
              key={s.id}
              className={`h-1 flex-1 rounded-full transition-colors ${
                idx === stopIndex
                  ? 'bg-amber-400'
                  : idx < stopIndex
                  ? 'bg-amber-500/45'
                  : 'bg-white/12'
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
