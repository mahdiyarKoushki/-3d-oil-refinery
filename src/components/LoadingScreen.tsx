interface LoadingScreenProps {
  progress: number;
  status: string;
  done: boolean;
}

const LOAD_STAGES = [
  { threshold: 10, label: 'موتور WebGL' },
  { threshold: 32, label: 'بافت‌های PBR' },
  { threshold: 58, label: 'زیرساخت و پایپ‌رک' },
  { threshold: 85, label: 'آسمان و سایه‌ها' },
];

export function LoadingScreen({ progress, status, done }: LoadingScreenProps) {
  const clamped = Math.max(4, Math.min(100, progress));

  return (
    <div
      dir="rtl"
      aria-live="polite"
      aria-hidden={done}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden px-6 transition-all duration-700 ease-out ${
        done
          ? 'pointer-events-none opacity-0 scale-105'
          : 'opacity-100 scale-100'
      }`}
      style={{
        background:
          'radial-gradient(ellipse 75% 55% at 50% 42%, #2b211a 0%, #141720 52%, #080d16 100%)',
      }}
    >
      {/* Subtle Golden-Hour Ambient Horizon Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[40%] left-1/2 h-[340px] w-[620px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[90px] anim-pulse-glow"
        style={{
          background:
            'radial-gradient(circle, rgba(245, 158, 11, 0.24) 0%, rgba(234, 88, 12, 0.10) 45%, transparent 72%)',
        }}
      />

      {/* Subtle architectural perspective dot grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(251,191,36,0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(251,191,36,0.45) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          maskImage:
            'radial-gradient(ellipse 62% 55% at 50% 46%, black 15%, transparent 78%)',
        }}
      />

      {/* 3D Animated Isometric Oil Refinery Stage */}
      <div className="loader-stage relative flex h-64 w-64 items-center justify-center select-none sm:h-72 sm:w-72">
        {/* Outer Counter-Rotating 3D Telemetry Gimbal Rings */}
        <div
          aria-hidden="true"
          className="anim-orbit-a absolute h-60 w-60 rounded-full border border-amber-400/25 sm:h-64 sm:w-64"
          style={{
            boxShadow: 'inset 0 0 22px rgba(245,158,11,0.08)',
          }}
        >
          <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.95)]" />
          <span className="absolute -bottom-1 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-sky-300/80 shadow-[0_0_10px_rgba(125,211,252,0.85)]" />
        </div>

        <div
          aria-hidden="true"
          className="anim-orbit-b absolute h-52 w-52 rounded-full border border-dashed border-amber-300/30 sm:h-56 sm:w-56"
        >
          <span className="absolute top-1/2 -right-1 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-orange-400 shadow-[0_0_10px_rgba(251,146,60,0.9)]" />
        </div>

        {/* Rotating 3D Circular Ground Plinth */}
        <div
          aria-hidden="true"
          className="anim-turntable loader-preserve-3d absolute h-44 w-44 rounded-full border border-amber-500/40 bg-gradient-to-br from-slate-800/75 via-slate-900/90 to-slate-950/95 sm:h-48 sm:w-48"
          style={{
            boxShadow:
              '0 0 40px rgba(245,158,11,0.16), inset 0 0 30px rgba(245,158,11,0.10)',
          }}
        >
          {/* Radial calibration crosshairs on turntable */}
          <div className="absolute inset-3 rounded-full border border-white/10" />
          <div className="absolute inset-8 rounded-full border border-dashed border-amber-400/20" />
          <div className="absolute top-0 bottom-0 left-1/2 w-px -translate-x-1/2 bg-amber-400/18" />
          <div className="absolute right-0 left-0 top-1/2 h-px -translate-y-1/2 bg-amber-400/18" />

          {/* Sweeping radar highlight arc */}
          <div
            className="absolute inset-0 rounded-full"
            style={{
              background:
                'conic-gradient(from 0deg, rgba(251,191,36,0.28) 0deg, rgba(251,191,36,0.0) 68deg, transparent 360deg)',
            }}
          />

          {/* 3D Extruded Storage Tank Footprints rotating with plinth */}
          {[
            { top: '26%', left: '22%', size: 22 },
            { top: '52%', left: '18%', size: 18 },
            { top: '64%', left: '54%', size: 16 },
          ].map((tk, idx) => (
            <div
              key={idx}
              style={{
                top: tk.top,
                left: tk.left,
                width: tk.size,
                height: tk.size,
                transform: 'translateZ(6px)',
              }}
              className="absolute rounded-full border border-amber-200/50 bg-slate-600/80 shadow-[0_0_8px_rgba(251,191,36,0.25)]"
            />
          ))}

          {/* 3D Extruded Process Pad Block */}
          <div
            style={{ transform: 'translateZ(4px)' }}
            className="absolute top-[22%] right-[18%] h-12 w-12 rounded-md border border-amber-400/40 bg-slate-800/85"
          />
        </div>

        {/* Floating Hero Isometric 3D Oil Refinery Silhouette (SVG + Animated Flame/Steam/Flow) */}
        <div className="anim-float relative z-10 flex items-center justify-center">
          <svg
            viewBox="0 0 220 180"
            className="h-44 w-52 drop-shadow-[0_14px_24px_rgba(0,0,0,0.65)] sm:h-48 sm:w-56"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="towerMetal" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#64748b" />
                <stop offset="35%" stopColor="#cbd5e1" />
                <stop offset="65%" stopColor="#94a3b8" />
                <stop offset="100%" stopColor="#334155" />
              </linearGradient>
              <linearGradient id="tankGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#475569" />
                <stop offset="40%" stopColor="#e2e8f0" />
                <stop offset="100%" stopColor="#334155" />
              </linearGradient>
              <linearGradient id="goldenRim" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fde68a" />
                <stop offset="100%" stopColor="#d97706" />
              </linearGradient>
              <linearGradient id="flameGrad" x1="0" y1="1" x2="0" y2="0">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="50%" stopColor="#f97316" />
                <stop offset="100%" stopColor="#dc2626" stopOpacity="0.2" />
              </linearGradient>
              <linearGradient id="basePlate" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#1e293b" />
                <stop offset="100%" stopColor="#0f172a" />
              </linearGradient>
            </defs>

            {/* Isometric Concrete Pad Base */}
            <polygon
              points="110,162 28,124 110,88 192,124"
              fill="url(#basePlate)"
              stroke="#f59e0b"
              strokeOpacity="0.5"
              strokeWidth="1.2"
            />
            <polygon
              points="28,124 110,162 110,170 28,132"
              fill="#0c121b"
              stroke="#334155"
              strokeWidth="0.8"
            />
            <polygon
              points="192,124 110,162 110,170 192,132"
              fill="#111827"
              stroke="#334155"
              strokeWidth="0.8"
            />

            {/* Animated Golden Oil Flow Pipelines across Rack */}
            <path
              d="M62 118 L112 96 L156 116"
              stroke="#475569"
              strokeWidth="4.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M62 118 L112 96 L156 116"
              stroke="#fbbf24"
              strokeWidth="1.8"
              strokeDasharray="6 12"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="anim-flow"
            />

            {/* Left Storage Tank (Cylindrical API 650) */}
            <path d="M46 110 L46 130 A18 7 0 0 0 82 130 L82 110 Z" fill="url(#tankGrad)" />
            <ellipse cx="64" cy="110" rx="18" ry="7" fill="#cbd5e1" stroke="#f59e0b" strokeOpacity="0.4" strokeWidth="0.8" />
            <path d="M46 118 A18 7 0 0 0 82 118" stroke="#64748b" strokeWidth="0.7" />
            <path d="M46 124 A18 7 0 0 0 82 124" stroke="#64748b" strokeWidth="0.7" />

            {/* Secondary Smaller Tank */}
            <path d="M84 128 L84 142 A12 5 0 0 0 108 142 L108 128 Z" fill="url(#tankGrad)" />
            <ellipse cx="96" cy="128" rx="12" ry="5" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="0.6" />

            {/* Center-Back Tall Distillation Column (Hero Tower) */}
            <rect x="97" y="42" width="22" height="72" rx="2" fill="url(#towerMetal)" />
            <ellipse cx="108" cy="42" rx="11" ry="4.2" fill="#e2e8f0" />
            {/* Maintenance Platform Rings */}
            {[54, 68, 82, 96].map((py) => (
              <ellipse
                key={py}
                cx="108"
                cy={py}
                rx="14"
                ry="3.6"
                stroke="#f59e0b"
                strokeWidth="1.3"
                fill="none"
              />
            ))}
            {/* Tower Top Overhead Vapor Elbow */}
            <path
              d="M108 38 L108 29 L126 29 L126 70"
              stroke="#cbd5e1"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Aviation Red Beacon */}
            <circle cx="108" cy="28" r="2.2" fill="#ef4444" className="anim-pulse-glow" />

            {/* Right Secondary Vacuum Column */}
            <rect x="126" y="64" width="16" height="58" rx="2" fill="url(#towerMetal)" />
            <ellipse cx="134" cy="64" rx="8" ry="3" fill="#cbd5e1" />
            <ellipse cx="134" cy="80" rx="10.5" ry="2.8" stroke="#f59e0b" strokeWidth="1.1" fill="none" />
            <ellipse cx="134" cy="96" rx="10.5" ry="2.8" stroke="#f59e0b" strokeWidth="1.1" fill="none" />

            {/* Right Cooling Unit + Rising Steam Puffs */}
            <path
              d="M150 112 L150 132 L176 122 L176 102 Z"
              fill="#334155"
              stroke="#64748b"
              strokeWidth="0.8"
            />
            <polygon points="150,112 132,104 158,94 176,102" fill="#475569" stroke="#94a3b8" strokeWidth="0.6" />
            <circle cx="152" cy="96" r="5" fill="#e2e8f0" className="anim-steam" />
            <circle
              cx="160"
              cy="94"
              r="4.5"
              fill="#f8fafc"
              className="anim-steam"
              style={{ animationDelay: '0.9s' }}
            />
            <circle
              cx="156"
              cy="96"
              r="4"
              fill="#e2e8f0"
              className="anim-steam"
              style={{ animationDelay: '1.7s' }}
            />

            {/* Far-Left Flare Stack + Live Animated Golden Flame */}
            <line x1="56" y1="108" x2="56" y2="34" stroke="#94a3b8" strokeWidth="2.2" />
            <line x1="51" y1="108" x2="55" y2="34" stroke="#475569" strokeWidth="1" />
            <line x1="61" y1="108" x2="57" y2="34" stroke="#475569" strokeWidth="1" />
            {/* Flare tip */}
            <rect x="53.5" y="32" width="5" height="3.5" rx="0.5" fill="#b45309" />
            {/* Animated flame */}
            <g className="anim-flame">
              <path
                d="M56 32 C50 24, 52 14, 58 9 C61 16, 63 23, 56 32 Z"
                fill="url(#flameGrad)"
              />
              <circle cx="56" cy="26" r="2.6" fill="#fef08a" opacity="0.95" />
            </g>

            {/* Subtle Sunburst Accent behind tower */}
            <circle
              cx="108"
              cy="64"
              r="44"
              stroke="url(#goldenRim)"
              strokeOpacity="0.18"
              strokeWidth="0.8"
              strokeDasharray="3 6"
            />
          </svg>
        </div>

        {/* Floating Subtle Scanline Highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-8 bottom-8 overflow-hidden rounded-full opacity-20"
        >
          <div className="anim-scan h-10 w-full bg-gradient-to-b from-transparent via-amber-300/40 to-transparent" />
        </div>
      </div>

      {/* Brand Identity */}
      <div className="mt-2 text-center">
        <h1
          className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          پالایشگاه نفت آفتاب
        </h1>
        <p className="mt-1 font-mono text-[10px] tracking-[0.26em] text-amber-400/90 uppercase ltr-nums sm:text-[11px]">
          AFTAB OIL REFINERY · 3D DIGITAL TWIN
        </p>
      </div>

      {/* Progress Bar & Live Status */}
      <div className="mt-7 w-full max-w-sm">
        <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/10 shadow-inner">
          <div
            className="h-full rounded-full bg-gradient-to-l from-amber-200 via-amber-500 to-orange-500 transition-all duration-300 ease-out"
            style={{ width: `${clamped}%` }}
          />
        </div>

        <div className="mt-2.5 flex items-center justify-between text-[11px]">
          <span className="text-slate-300">{status}</span>
          <span className="font-mono tabular-nums ltr-nums font-semibold text-amber-300">
            {Math.round(clamped)}%
          </span>
        </div>

        {/* 4-Stage Engineering Init Timeline */}
        <div className="mt-4 grid grid-cols-4 gap-1.5">
          {LOAD_STAGES.map((stage) => {
            const active = clamped >= stage.threshold;
            return (
              <div
                key={stage.label}
                className={`rounded-md border px-1.5 py-1 text-center text-[10px] transition-all duration-300 ${
                  active
                    ? 'border-amber-400/45 bg-amber-500/12 text-amber-200'
                    : 'border-white/8 bg-white/[0.02] text-slate-500'
                }`}
              >
                {stage.label}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
