import { useMemo, useState } from "react";
import { CalendarCheck, AlertTriangle, Pill } from "lucide-react";
import type { Visit } from "../lib/types";
import { VisitItem } from "./VisitItem";

type Filter = "all" | "high" | "maternal" | "pediatric";

interface VisitLogProps {
  visits: Visit[];
  onDelete: (id: string) => void;
  onToast: (msg: string, type?: "success" | "info" | "error") => void;
}

const isToday = (ts: number) => {
  const d = new Date(ts);
  const now = new Date();
  return d.getFullYear() === now.getFullYear() &&
         d.getMonth() === now.getMonth() &&
         d.getDate() === now.getDate();
};

export function VisitLog({ visits, onDelete, onToast }: VisitLogProps) {
  const [filter, setFilter] = useState<Filter>("all");

  const stats = useMemo(() => ({
    today:    visits.filter(v => isToday(v.timestamp)).length,
    highRisk: visits.filter(v => v.triage.riskLevel === "HIGH").length,
    medGaps:  visits.filter(v => v.triage.medicineGaps.length > 0).length,
  }), [visits]);

  const filtered = useMemo(() => {
    return visits.filter(v => {
      if (filter === "high")      return v.triage.riskLevel === "HIGH";
      if (filter === "maternal")  return v.triage.category === "Maternal";
      if (filter === "pediatric") return v.triage.category === "Pediatric";
      return true;
    });
  }, [visits, filter]);

  const FILTERS: { id: Filter; label: string }[] = [
    { id: "all",       label: "All" },
    { id: "high",      label: "High Risk" },
    { id: "maternal",  label: "Maternal" },
    { id: "pediatric", label: "Pediatric" },
  ];

  return (
    <div className="px-4 pt-4 pb-safe">
      {/* KPI chips */}
      <div className="grid grid-cols-3 gap-2.5 mb-4">
        <div className="text-center px-2 py-3 rounded-2xl bg-white border-2 border-teal-400 shadow-sm">
          <div className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-teal-100 text-teal-800 mb-1">
            <CalendarCheck size={15} aria-hidden />
          </div>
          <p className="tabular-nums text-2xl font-extrabold text-teal-800 leading-none">{stats.today}</p>
          <p className="text-xs text-slate-800 font-bold mt-1">Visits Today</p>
        </div>
        <div className="text-center px-2 py-3 rounded-2xl bg-white border-2 border-red-400 shadow-sm">
          <div className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-red-100 text-red-700 mb-1">
            <AlertTriangle size={15} aria-hidden />
          </div>
          <p className="tabular-nums text-2xl font-extrabold text-red-700 leading-none">{stats.highRisk}</p>
          <p className="text-xs text-slate-800 font-bold mt-1">High-Risk Alerts</p>
        </div>
        <div className="text-center px-2 py-3 rounded-2xl bg-white border-2 border-amber-400 shadow-sm">
          <div className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-100 text-amber-800 mb-1">
            <Pill size={15} aria-hidden />
          </div>
          <p className="tabular-nums text-2xl font-extrabold text-amber-800 leading-none">{stats.medGaps}</p>
          <p className="text-xs text-slate-800 font-bold mt-1">Medicine Gaps</p>
        </div>
      </div>

      {/* Filter pills */}
      <div
        className="flex gap-2 mb-4 overflow-x-auto pb-1 no-scrollbar"
        role="radiogroup"
        aria-label="Filter visits"
      >
        {FILTERS.map(f => (
          <button
            key={f.id}
            role="radio"
            aria-checked={filter === f.id}
            onClick={() => setFilter(f.id)}
            className={`flex-shrink-0 px-4 py-2 rounded-full border-2 text-sm font-bold transition-all focus:outline-none focus:ring-2 focus:ring-teal-500 active:scale-95
              ${filter === f.id
                ? "bg-teal-700 border-teal-800 text-white shadow"
                : "bg-white border-slate-300 text-slate-800 hover:border-teal-600"}`}
            style={{ minHeight: 48 }}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Visit list */}
      {filtered.length === 0 ? (
        <div className="text-center py-14 px-4 rounded-2xl bg-white border-2 border-slate-300 text-slate-700">
          <p className="text-4xl mb-3" aria-hidden>📋</p>
          <p className="font-bold text-slate-900 text-base">No visits match this filter</p>
          <p className="text-sm text-slate-700 mt-1">
            {filter === "all" ? "Record a visit to see it here." : "Tap \"All\" to view every saved visit."}
          </p>
        </div>
      ) : (
        <div>
          {filtered.map(v => (
            <VisitItem key={v.id} visit={v} onDelete={onDelete} onToast={onToast} />
          ))}
        </div>
      )}
    </div>
  );
}
