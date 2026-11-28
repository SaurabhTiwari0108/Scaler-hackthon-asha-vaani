import { ChevronRight } from "lucide-react";
import type { LangPillId } from "../lib/types";

interface DemoScenario {
  id: number;
  title: string;
  pillId: LangPillId;
  langBadge: string;
  text: string;
  riskHint: string;
}

const DEMOS: DemoScenario[] = [
  {
    id: 1,
    title: "High-Risk Maternal",
    pillId: "hi-IN",
    langBadge: "Hindi",
    riskHint: "HIGH • Maternal",
    text: "Sunita Devi, 26 saal, 8 mahine ki pregnant hai. Pair mein bahut sujan hai, tez sir dard aur aankhon ke aage andhera chha raha hai. Iron ki goli khatam ho gayi hai.",
  },
  {
    id: 2,
    title: "Pediatric Red-Flag",
    pillId: "hinglish",
    langBadge: "Hinglish",
    riskHint: "HIGH • Pediatric",
    text: "Rohan, 3 saal, 2 din se tez bukhar aur 5 baar ulti hui hai, bilkul sust hai aur paani nahi pee raha.",
  },
  {
    id: 3,
    title: "Chronic Follow-up",
    pillId: "hi-IN",
    langBadge: "Hindi",
    riskHint: "MEDIUM • Chronic",
    text: "Rameshwar ji, 58 saal, BP control mein hai par sugar ki dawai 3 din se khatam hai.",
  },
];

interface DemoScenariosProps {
  onSelect: (text: string, pillId: LangPillId) => void;
}

export function DemoScenarios({ onSelect }: DemoScenariosProps) {
  return (
    <div className="mb-5">
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">One-Tap Demo Scenarios</p>
        <span className="text-xs font-semibold text-slate-700">Auto-analyzes</span>
      </div>
      <div className="flex flex-col gap-2.5">
        {DEMOS.map(d => {
          const isHigh = d.riskHint.startsWith("HIGH");
          return (
            <button
              key={d.id}
              onClick={() => onSelect(d.text, d.pillId)}
              className={`group text-left px-4 py-3.5 rounded-2xl border-2 border-l-[6px] bg-white transition-all focus:outline-none focus:ring-2 focus:ring-teal-500 shadow-sm active:scale-[0.99]
                ${isHigh
                  ? "border-slate-300 border-l-red-600 hover:border-red-400 hover:bg-red-50/30"
                  : "border-slate-300 border-l-amber-500 hover:border-amber-400 hover:bg-amber-50/30"}`}
              style={{ minHeight: 56 }}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="font-bold text-slate-900 text-base">{d.id}. {d.title}</span>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                    isHigh
                      ? "bg-red-50 text-red-800 border-red-400"
                      : "bg-amber-50 text-amber-900 border-amber-400"
                  }`}>
                    {d.riskHint}
                  </span>
                  <ChevronRight size={18} className="text-slate-600 group-hover:translate-x-0.5 transition-transform" aria-hidden />
                </div>
              </div>
              <p className="text-slate-700 text-sm leading-snug line-clamp-2">{d.text}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
