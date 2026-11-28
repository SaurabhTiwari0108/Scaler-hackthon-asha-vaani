import { useEffect, useState } from "react";
import {
  Volume2, VolumeX, MessageSquareShare, Bookmark, BookmarkCheck, AlertTriangle,
  CheckCircle2, MinusCircle, Pill, Stethoscope, Sparkles, WifiOff
} from "lucide-react";
import type { LangCode, TriageResult } from "../lib/types";
import { RISK_COLORS, CATEGORY_COLORS } from "../lib/types";
import { EmergencyBanner } from "./EmergencyBanner";
import { speak, stopSpeaking } from "../lib/tts";
import { buildReferralSlip, shareToWhatsApp, copyToClipboard } from "../lib/whatsapp";

interface TriageCardProps {
  result: TriageResult;
  lang: LangCode;
  timestamp: number;
  usedFallback: boolean;
  isSaved: boolean;
  onSave: () => void;
  onToast: (msg: string, type?: "success" | "info" | "error") => void;
}

function RiskIcon({ level }: { level: "HIGH" | "MEDIUM" | "LOW" }) {
  if (level === "HIGH")   return <AlertTriangle size={16} aria-hidden />;
  if (level === "MEDIUM") return <MinusCircle   size={16} aria-hidden />;
  return                         <CheckCircle2  size={16} aria-hidden />;
}

export function TriageCard({
  result,
  lang,
  timestamp,
  usedFallback,
  isSaved,
  onSave,
  onToast,
}: TriageCardProps) {
  const [speaking, setSpeaking] = useState(false);
  const colors = RISK_COLORS[result.riskLevel];
  const catColor = CATEGORY_COLORS[result.category];

  useEffect(() => {
    setSpeaking(false);
    return () => { stopSpeaking(); };
  }, [result]);

  function handlePlayStop() {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
    } else {
      setSpeaking(true);
      speak(result.spokenGuidanceLocal, lang, () => {
        setSpeaking(false);
      });
    }
  }

  async function handleShare() {
    const slip = buildReferralSlip(result, timestamp);
    shareToWhatsApp(slip);
    const copied = await copyToClipboard(slip);
    onToast(copied ? "Copied referral slip to clipboard ✓" : "WhatsApp opened", "success");
  }

  function handleSave() {
    if (isSaved) {
      onToast("Already saved to Visit Log", "info");
      return;
    }
    onSave();
    onToast("Visit saved to log ✓", "success");
  }

  return (
    <div
      className={`triage-enter rounded-2xl border-2 ${colors.border} ${colors.bg} p-4 mb-5 shadow-md`}
      role="region"
      aria-label={`Triage result for ${result.patientName}`}
    >
      {result.riskLevel === "HIGH" && <EmergencyBanner name={result.patientName} />}

      {/* Patient identity + Triage badge */}
      <div className="flex items-start justify-between gap-3 mb-3.5">
        <div className="min-w-0">
          <h2 className="text-2xl font-extrabold text-slate-900 leading-tight break-words">
            {result.patientName}
          </h2>
          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            {result.age !== null && (
              <span className="tabular-nums text-sm font-bold px-2.5 py-0.5 rounded-full bg-white border border-slate-300 text-slate-800">
                {result.age} yrs
              </span>
            )}
            <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${catColor}`}>
              {result.category}
            </span>
          </div>
        </div>
        <span
          className={`flex-shrink-0 flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-extrabold tracking-wide ${colors.badge} shadow`}
          aria-label={`Risk level: ${result.riskLevel}`}
        >
          <RiskIcon level={result.riskLevel} />
          {result.riskLevel}
        </span>
      </div>

      {/* Red flag */}
      {result.redFlagReason && result.redFlagReason !== "None" && (
        <div className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl mb-3.5 font-bold text-base ${colors.text} bg-white border-2 ${colors.border} shadow-sm`}>
          <AlertTriangle size={20} className="flex-shrink-0" aria-hidden />
          <span>{result.redFlagReason}</span>
        </div>
      )}

      {/* Symptoms chips */}
      {result.symptomsEnglish.length > 0 && (
        <div className="mb-3.5">
          <p className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
            <Stethoscope size={14} aria-hidden />
            <span>Extracted Symptoms</span>
          </p>
          <ul className="flex flex-wrap gap-1.5" aria-label="Symptoms">
            {result.symptomsEnglish.map((s, i) => (
              <li
                key={i}
                className="text-sm font-semibold text-slate-900 bg-white border-2 border-slate-300 rounded-xl px-3 py-1.5 shadow-sm"
              >
                {s}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Medicine gaps */}
      {result.medicineGaps.length > 0 && (
        <div className="mb-3.5 p-3 rounded-xl bg-amber-100/80 border-2 border-amber-400">
          <p className="flex items-center gap-1.5 text-xs font-extrabold text-amber-950 uppercase tracking-wider mb-1">
            <Pill size={14} aria-hidden />
            <span>Medicine Gaps</span>
          </p>
          <ul className="space-y-1">
            {result.medicineGaps.map((m, i) => (
              <li key={i} className="text-base text-amber-950 font-bold flex items-center gap-1.5">
                <span aria-hidden>⚠</span> {m}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Guidance */}
      <div className="bg-white rounded-xl p-3.5 mb-3.5 border-2 border-slate-300 shadow-sm">
        <div className="flex items-center justify-between mb-1">
          <p className="text-xs font-bold text-teal-800 uppercase tracking-wider">ASHA Action Guidance</p>
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200">
            {lang}
          </span>
        </div>
        <p className="text-base font-medium text-slate-900 leading-relaxed">{result.spokenGuidanceLocal}</p>
      </div>

      {/* Source note */}
      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-3.5">
        {result.source !== "local" ? (
          <>
            <Sparkles size={14} className="text-teal-700" aria-hidden />
            <span>Analyzed by OpenRouter AI</span>
          </>
        ) : (
          <>
            <WifiOff size={14} className="text-slate-700" aria-hidden />
            <span>Analyzed by offline parser{usedFallback ? " — Used offline parser" : ""}</span>
          </>
        )}
      </div>

      {/* Action buttons */}
      <div className="flex flex-col gap-2.5">
        <button
          onClick={handlePlayStop}
          className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border-2 font-bold text-base transition-all focus:outline-none focus:ring-2 focus:ring-teal-500 active:scale-[0.99]
            ${speaking
              ? "bg-teal-700 border-teal-800 text-white shadow-md"
              : "bg-white border-teal-700 text-teal-800 hover:bg-teal-50"}`}
          aria-label={speaking ? "Stop spoken guidance" : "Play spoken guidance"}
          aria-pressed={speaking}
          style={{ minHeight: 50 }}
        >
          {speaking ? (
            <>
              <span className="flex gap-0.5 items-end h-5" aria-hidden>
                {[1, 2, 3].map(i => (
                  <span key={i} className="speak-bar w-1 rounded-full bg-white" style={{ height: 4 }} />
                ))}
              </span>
              <span>Stop Speaking</span>
              <VolumeX size={18} aria-hidden />
            </>
          ) : (
            <>
              <Volume2 size={18} aria-hidden />
              <span>Play Spoken Guidance</span>
            </>
          )}
        </button>

        <div className="flex gap-2.5">
          <button
            onClick={handleShare}
            className="flex-1 flex items-center justify-center gap-1.5 py-3 px-3 rounded-xl border-2 border-emerald-700 bg-white text-emerald-800 font-bold text-sm hover:bg-emerald-50 transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500 active:scale-[0.99]"
            aria-label="Share referral to PHC via WhatsApp"
            style={{ minHeight: 50 }}
          >
            <MessageSquareShare size={18} aria-hidden />
            <span>Share to PHC</span>
          </button>

          <button
            onClick={handleSave}
            className={`flex-1 flex items-center justify-center gap-1.5 py-3 px-3 rounded-xl border-2 font-bold text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500 active:scale-[0.99]
              ${isSaved
                ? "border-emerald-700 bg-emerald-700 text-white shadow-sm"
                : "border-teal-700 bg-teal-700 text-white hover:bg-teal-800 shadow-sm"}`}
            aria-label={isSaved ? "Saved to Visit Log" : "Save visit to log"}
            style={{ minHeight: 50 }}
          >
            {isSaved ? <BookmarkCheck size={18} aria-hidden /> : <Bookmark size={18} aria-hidden />}
            <span>{isSaved ? "Saved ✓" : "Save to Visit Log"}</span>
          </button>
        </div>
      </div>

      {/* Disclaimer */}
      <p className="text-xs font-semibold text-slate-700 text-center mt-3.5 leading-snug">
        Decision-support only. Not a diagnosis. In emergencies call 108.
      </p>
    </div>
  );
}
