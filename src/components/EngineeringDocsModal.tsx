import { useState } from 'react';
import { X } from 'lucide-react';
import { ENGINEERING_DOCS } from '../refinery/engineeringModel';
import type { DocEntry } from '../refinery/types';

interface EngineeringDocsModalProps {
  open: boolean;
  onClose: () => void;
}

export function EngineeringDocsModal({
  open,
  onClose,
}: EngineeringDocsModalProps) {
  const [activeTab, setActiveTab] = useState<DocEntry['id']>('accuracy');

  if (!open) return null;

  const activeDoc =
    ENGINEERING_DOCS.find((d) => d.id === activeTab) ?? ENGINEERING_DOCS[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="engineering-docs-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4"
    >
      <div className="w-full max-w-3xl max-h-[84vh] flex flex-col rounded-xl border border-white/15 bg-[#0f141b] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-white/10">
          <div>
            <h2
              id="engineering-docs-title"
              className="text-xl font-bold text-white tracking-tight"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              مستندات فنی و مهندسی پالایشگاه
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              مرزهای دقت مهندسی، کاتالوگ دارایی‌های سه‌بعدی و وضعیت توسعه مجتمع
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پنجره مستندات مهندسی"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/8 cursor-pointer transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div
          role="tablist"
          aria-label="بخش‌های مستندات"
          className="flex items-center gap-1 px-5 py-2.5 border-b border-white/10 bg-white/[0.02]"
        >
          {ENGINEERING_DOCS.map((doc) => {
            const active = doc.id === activeTab;
            return (
              <button
                key={doc.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(doc.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-white/8'
                }`}
              >
                {doc.id === 'accuracy'
                  ? 'یادداشت‌های دقت'
                  : doc.id === 'catalog'
                  ? 'کاتالوگ دارایی‌ها'
                  : 'وضعیت پروژه'}
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto industrial-scroll px-5 py-4 space-y-5">
          <div>
            <h3 className="text-base font-semibold text-white">
              {activeDoc.title}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">{activeDoc.subtitle}</p>
          </div>

          {activeDoc.sections.map((sec) => (
            <section
              key={sec.heading}
              className="rounded-lg border border-white/8 bg-white/[0.02] p-4"
            >
              <h4 className="text-xs font-semibold text-amber-400 mb-2.5">
                {sec.heading}
              </h4>
              <ul className="space-y-2 text-xs leading-relaxed text-slate-300 list-disc pr-4">
                {sec.bullets.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
