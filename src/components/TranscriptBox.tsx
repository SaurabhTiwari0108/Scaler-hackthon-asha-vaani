import { useRef } from "react";
import { Trash2, Sparkles, Plus } from "lucide-react";

interface TranscriptBoxProps {
  value: string;
  interim: string;
  onChange: (v: string) => void;
  onClear: () => void;
  onAnalyze: () => void;
  analyzing: boolean;
  supported: boolean;
}

const QUICK_CHIPS = [
  { label: "Bukhar", append: "tez bukhar hai" },
  { label: "Ulti", append: "ulti ho rahi hai" },
  { label: "Sujan", append: "pair mein sujan hai" },
  { label: "Sir Dard", append: "tez sir dard hai" },
  { label: "Pregnant", append: "pregnant hai" },
  { label: "Dawai Khatam", append: "dawai khatam ho gayi hai" },
];

export function TranscriptBox({
  value,
  interim,
  onChange,
  onClear,
  onAnalyze,
  analyzing,
  supported,
}: TranscriptBoxProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const isEmpty = value.trim().length === 0 && interim.trim().length === 0;

  function appendChip(snippet: string) {
    const base = value.trim();
    const next = base ? `${base}, ${snippet}` : snippet;
    onChange(next);
    ref.current?.focus();
  }

  return (
    <div className="mt-2">
      <div className="flex items-center justify-between mb-1.5">
        <label htmlFor="transcript" className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
          Patient Intake Note
        </label>
        {!isEmpty && (
          <span className="text-xs font-semibold text-teal-800">Ready to analyze</span>
        )}
      </div>

      {!supported && (
        <div className="mb-2.5 p-3 rounded-xl bg-amber-50 border-2 border-amber-400 text-amber-900 text-sm font-medium leading-snug">
          <strong>Voice not supported in this browser.</strong> Type below, use dictation (e.g., Wispr Flow), or try a Demo Scenario.
        </div>
      )}

      <div className="relative">
        <textarea
          id="transcript"
          ref={ref}
          value={interim ? `${value}${value ? " " : ""}${interim}` : value}
          onChange={e => onChange(e.target.value)}
          onFocus={() => {
            if (interim) onChange(`${value}${value ? " " : ""}${interim}`);
          }}
          rows={4}
          placeholder="Tap the mic above or type patient note (e.g. Sunita, 26 saal, bukhar, sujan)…"
          aria-label="Patient transcript"
          aria-live="polite"
          className="w-full border-2 border-slate-300 rounded-xl p-3.5 text-base text-slate-900 placeholder:text-slate-600 resize-none focus:outline-none focus:border-teal-700 bg-slate-50/70 focus:bg-white transition-colors leading-relaxed"
          style={{ minHeight: 118 }}
        />
        {interim && (
          <div className="mt-1.5 px-2 py-1 rounded-lg bg-teal-50 border border-teal-200 text-teal-900 text-sm italic" aria-live="polite">
            Hearing: {interim}
          </div>
        )}
      </div>

      {/* Quick-add symptom chips for noisy outdoor environments */}
      <div className="mt-2.5">
        <p className="text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
          Quick Add
        </p>
        <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {QUICK_CHIPS.map(chip => (
            <button
              key={chip.label}
              type="button"
              onClick={() => appendChip(chip.append)}
              className="flex-shrink-0 inline-flex items-center gap-1 px-3 py-2 rounded-full border-2 border-slate-300 bg-white text-slate-800 text-xs font-bold hover:border-teal-600 hover:bg-teal-50 transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500 active:scale-95"
              style={{ minHeight: 48 }}
            >
              <Plus size={14} className="text-teal-700" aria-hidden />
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-2.5 mt-3">
        <button
          type="button"
          onClick={onClear}
          disabled={isEmpty && !value}
          className="flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl border-2 border-slate-300 bg-white text-slate-800 font-bold text-base hover:border-slate-500 hover:bg-slate-100 transition-colors focus:outline-none focus:ring-2 focus:ring-slate-500 disabled:opacity-40"
          aria-label="Clear transcript"
          style={{ minHeight: 50 }}
        >
          <Trash2 size={18} aria-hidden /> Clear
        </button>
        <button
          type="button"
          onClick={onAnalyze}
          disabled={isEmpty || analyzing}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-teal-700 text-white font-bold text-base hover:bg-teal-800 transition-all focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:opacity-40 shadow-md active:scale-[0.99]"
          aria-label="Analyze and triage patient"
          aria-busy={analyzing}
          style={{ minHeight: 50 }}
        >
          {analyzing ? (
            <>
              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none" aria-hidden>
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
              <span>Analyzing…</span>
            </>
          ) : (
            <>
              <Sparkles size={18} aria-hidden />
              <span>Analyze &amp; Triage</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
