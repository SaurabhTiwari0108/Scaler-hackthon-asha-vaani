import { useState } from "react";
import {
  ChevronDown, ChevronUp, Trash2, AlertTriangle, MinusCircle,
  CheckCircle2, MessageSquareShare
} from "lucide-react";
import type { Visit } from "../lib/types";
import { RISK_COLORS, CATEGORY_COLORS } from "../lib/types";
import { buildReferralSlip, shareToWhatsApp, copyToClipboard } from "../lib/whatsapp";

interface VisitItemProps {
  visit: Visit;
  onDelete: (id: string) => void;
  onToast: (msg: string, type?: "success" | "info" | "error") => void;
}

function RiskIcon({ level }: { level: "HIGH" | "MEDIUM" | "LOW" }) {
  if (level === "HIGH")   return <AlertTriangle size={14} aria-hidden />;
  if (level === "MEDIUM") return <MinusCircle   size={14} aria-hidden />;
  return                         <CheckCircle2  size={14} aria-hidden />;
}

export function VisitItem({ visit, onDelete, onToast }: VisitItemProps) {
  const [expanded, setExpanded] = useState(false);
  const { triage } = visit;
  const colors = RISK_COLORS[triage.riskLevel];
  const catColor = CATEGORY_COLORS[triage.category];
  const time = new Date(visit.timestamp).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });

  async function handleShare() {
    const slip = buildReferralSlip(triage, visit.timestamp);
    shareToWhatsApp(slip);
    const copied = await copyToClipboard(slip);
    onToast(copied ? "Referral slip copied ✓" : "WhatsApp opened", "success");
  }

  return (
    <div
      className={`rounded-2xl border-2 ${colors.border} ${colors.bg} mb-3 overflow-hidden shadow-sm`}
    >
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full text-left px-4 py-3.5 flex items-start gap-3 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-teal-600"
        aria-expanded={expanded}
        aria-label={`Visit: ${triage.patientName}, ${triage.riskLevel} risk`}
        style={{ minHeight: 60 }}
      >
        <span className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold flex-shrink-0 mt-0.5 ${colors.badge}`}>
          <RiskIcon level={triage.riskLevel} />
          {triage.riskLevel}
        </span>
        <div className="flex-1 min-w-0">
          <p className="font-extrabold text-slate-900 text-base truncate">{triage.patientName}</p>
          <div className="flex items-center gap-2 flex-wrap mt-0.5">
            {triage.age !== null && (
              <span className="tabular-nums text-sm font-semibold text-slate-800">{triage.age}y</span>
            )}
            <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${catColor}`}>{triage.category}</span>
            <span className="tabular-nums text-xs font-medium text-slate-700">{time}</span>
          </div>
          {!expanded && triage.redFlagReason && triage.redFlagReason !== "None" && (
            <p className={`text-xs font-bold mt-1.5 truncate ${colors.text}`}>
              ⚠ {triage.redFlagReason}
            </p>
          )}
        </div>
        {expanded
          ? <ChevronUp size={20} className="text-slate-700 flex-shrink-0 mt-1" aria-hidden />
          : <ChevronDown size={20} className="text-slate-700 flex-shrink-0 mt-1" aria-hidden />}
      </button>

      {expanded && (
        <div className="px-4 pb-4 border-t-2 border-slate-300/80 bg-white">
          {triage.redFlagReason && triage.redFlagReason !== "None" && (
            <p className={`text-base font-bold mt-3 mb-2 ${colors.text}`}>⚠ {triage.redFlagReason}</p>
          )}
          {triage.symptomsEnglish.length > 0 && (
            <div className="mb-2.5">
              <p className="text-xs text-slate-700 font-bold uppercase mb-1">Symptoms</p>
              <ul className="space-y-0.5">
                {triage.symptomsEnglish.map((s, i) => (
                  <li key={i} className="text-sm font-medium text-slate-900">• {s}</li>
                ))}
              </ul>
            </div>
          )}
          {triage.medicineGaps.length > 0 && (
            <div className="mb-2.5">
              <p className="text-xs text-slate-700 font-bold uppercase mb-1">Medicine Gaps</p>
              {triage.medicineGaps.map((m, i) => (
                <p key={i} className="text-sm text-amber-900 font-bold">💊 {m}</p>
              ))}
            </div>
          )}
          <p className="text-sm text-slate-800 bg-slate-50 border border-slate-200 rounded-xl p-2.5 mt-2 mb-3">
            {triage.spokenGuidanceLocal}
          </p>
          <div className="flex gap-2">
            <button
              onClick={handleShare}
              className="flex-1 inline-flex items-center justify-center gap-1.5 text-sm text-emerald-800 font-bold hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-emerald-500 rounded-xl px-3 py-2 border-2 border-emerald-700 bg-white"
              aria-label={`Share ${triage.patientName} referral to PHC`}
              style={{ minHeight: 48 }}
            >
              <MessageSquareShare size={16} aria-hidden /> Share to PHC
            </button>
            <button
              onClick={() => onDelete(visit.id)}
              className="inline-flex items-center justify-center gap-1.5 text-sm text-red-700 font-bold hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-500 rounded-xl px-3.5 py-2 border-2 border-red-300 bg-white"
              aria-label={`Delete visit for ${triage.patientName}`}
              style={{ minHeight: 48 }}
            >
              <Trash2 size={16} aria-hidden /> Delete
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
