import type { Language, LangPillId } from "../lib/types";
import { LANGUAGES } from "../lib/types";

interface LanguagePillsProps {
  selectedId: LangPillId;
  onChange: (lang: Language) => void;
}

export function LanguagePills({ selectedId, onChange }: LanguagePillsProps) {
  return (
    <div className="mb-4">
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">Voice Language</p>
        <span className="text-xs font-semibold text-teal-800">Swipe for more →</span>
      </div>
      <div
        className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 no-scrollbar"
        role="radiogroup"
        aria-label="Select language"
      >
        {LANGUAGES.map((lang: Language) => {
          const active = lang.id === selectedId;
          return (
            <button
              key={lang.id}
              role="radio"
              aria-checked={active}
              onClick={() => onChange(lang)}
              className={`flex-shrink-0 px-4 py-2 rounded-2xl border-2 text-sm font-bold transition-all focus:outline-none focus:ring-2 focus:ring-teal-600 active:scale-95
                ${active
                  ? "bg-teal-700 border-teal-800 text-white shadow-md"
                  : "bg-white border-slate-300 text-slate-800 hover:border-teal-600 hover:bg-teal-50/40"}`}
              style={{ minHeight: 50 }}
            >
              <span className={`block text-[11px] uppercase tracking-wide ${active ? "text-teal-100" : "text-slate-600"}`}>
                {lang.label}
              </span>
              <span className="block text-sm leading-tight mt-0.5">{lang.script}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
