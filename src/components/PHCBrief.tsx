import { useMemo, useState } from "react";
import { Copy, MessageSquareShare, FileText } from "lucide-react";
import type { Visit } from "../lib/types";
import { copyToClipboard, shareToWhatsApp } from "../lib/whatsapp";

interface PHCBriefProps {
  visits: Visit[];
  onToast: (msg: string, type?: "success" | "info" | "error") => void;
}

function isToday(ts: number): boolean {
  const d = new Date(ts);
  const now = new Date();
  return d.getFullYear() === now.getFullYear() &&
         d.getMonth() === now.getMonth() &&
         d.getDate() === now.getDate();
}

export function PHCBrief({ visits, onToast }: PHCBriefProps) {
  const [ashaName, setAshaName] = useState("");
  const [villageName, setVillageName] = useState("");

  const highToday = useMemo(
    () => visits.filter(v => v.triage.riskLevel === "HIGH" && isToday(v.timestamp)),
    [visits]
  );

  const dateStr = new Date().toLocaleDateString("en-IN", {
    weekday: "long", year: "numeric", month: "long", day: "numeric",
    timeZone: "Asia/Kolkata",
  });

  const resolvedAsha = ashaName.trim() || "[ASHA Name]";
  const resolvedVillage = villageName.trim() || "[Village Name]";

  const briefText = useMemo(() => {
    if (highToday.length === 0) return "";
    const lines: string[] = [
      `🏥 END-OF-DAY DOCTOR HANDOVER`,
      `📅 Date: ${dateStr}`,
      `👩‍⚕️ ASHA Worker: ${resolvedAsha}`,
      `🏘️ Village: ${resolvedVillage}`,
      `─────────────────────────`,
      `HIGH-RISK PATIENTS (${highToday.length})`,
      `─────────────────────────`,
    ];

    highToday.forEach((v, idx) => {
      const t = v.triage;
      lines.push(`\n${idx + 1}. ${t.patientName}${t.age !== null ? `, ${t.age} years` : ""} — ${t.category}`);
      lines.push(`   ⚠️ Red Flag: ${t.redFlagReason}`);
      if (t.symptomsEnglish.length > 0) {
        lines.push(`   📋 Symptoms: ${t.symptomsEnglish.join(", ")}`);
      }
      if (t.medicineGaps.length > 0) {
        lines.push(`   💊 Medicine Gaps: ${t.medicineGaps.join(", ")}`);
      }
      lines.push(`   ✅ Action Needed: Immediate clinical review and stabilization.`);
    });

    lines.push(`\n─────────────────────────`);
    lines.push(`Please prioritize these patients on arrival at the PHC.`);
    lines.push(`Generated via ASHA-Vaani — Decision support only. In emergencies call 108.`);
    return lines.join("\n");
  }, [highToday, dateStr, resolvedAsha, resolvedVillage]);

  async function handleCopy() {
    const ok = await copyToClipboard(briefText);
    onToast(ok ? "Handover copied to clipboard ✓" : "Copy failed", ok ? "success" : "error");
  }

  function handleShare() {
    shareToWhatsApp(briefText);
    onToast("Opening WhatsApp…", "info");
  }

  if (highToday.length === 0) {
    return (
      <div className="px-4 pt-12 pb-safe text-center">
        <div className="w-16 h-16 rounded-2xl bg-emerald-100 border-2 border-emerald-300 text-emerald-800 flex items-center justify-center mx-auto mb-4">
          <FileText size={30} aria-hidden />
        </div>
        <h2 className="text-xl font-extrabold text-slate-900 mb-2">No High-Risk Cases Today</h2>
        <p className="text-slate-700 text-base leading-relaxed max-w-xs mx-auto">
          High-risk cases saved from today&apos;s visits will appear here as an end-of-day handover for the PHC doctor.
        </p>
      </div>
    );
  }

  return (
    <div className="px-4 pt-4 pb-safe">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h2 className="font-extrabold text-slate-900 text-lg">End-of-Day Doctor Handover</h2>
        <span className="flex-shrink-0 bg-red-600 text-white font-extrabold text-xs px-3 py-1 rounded-full shadow-sm">
          {highToday.length} HIGH-RISK
        </span>
      </div>

      {/* Handover metadata */}
      <div className="text-sm text-slate-800 mb-4 space-y-2.5 bg-white p-3.5 rounded-2xl border-2 border-slate-300 shadow-sm">
        <p className="font-semibold text-slate-900">📅 {dateStr}</p>
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label htmlFor="asha-name" className="block text-xs font-bold text-slate-700 mb-1">ASHA Worker</label>
            <input
              id="asha-name"
              type="text"
              value={ashaName}
              onChange={e => setAshaName(e.target.value)}
              placeholder="[ASHA Name]"
              className="w-full px-3 py-2 text-sm border-2 border-slate-300 rounded-xl focus:outline-none focus:border-teal-700 text-slate-900 bg-slate-50 focus:bg-white"
              style={{ minHeight: 48 }}
            />
          </div>
          <div>
            <label htmlFor="village-name" className="block text-xs font-bold text-slate-700 mb-1">Village / Ward</label>
            <input
              id="village-name"
              type="text"
              value={villageName}
              onChange={e => setVillageName(e.target.value)}
              placeholder="[Village Name]"
              className="w-full px-3 py-2 text-sm border-2 border-slate-300 rounded-xl focus:outline-none focus:border-teal-700 text-slate-900 bg-slate-50 focus:bg-white"
              style={{ minHeight: 48 }}
            />
          </div>
        </div>
      </div>

      {/* Patient list */}
      {highToday.map((v, idx) => {
        const t = v.triage;
        return (
          <div key={v.id} className="mb-3 p-4 rounded-2xl bg-red-50 border-2 border-red-400 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <p className="font-extrabold text-red-950 text-base">
                {idx + 1}. {t.patientName}{t.age !== null ? `, ${t.age}y` : ""}
              </p>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-white border border-red-300 text-red-900">
                {t.category}
              </span>
            </div>
            <p className="text-sm font-bold text-red-800 mt-1.5">⚠ {t.redFlagReason}</p>
            {t.symptomsEnglish.length > 0 && (
              <p className="text-sm text-slate-900 mt-1.5">📋 {t.symptomsEnglish.join(" • ")}</p>
            )}
            {t.medicineGaps.length > 0 && (
              <p className="text-sm font-bold text-amber-900 mt-1.5">💊 {t.medicineGaps.join(", ")}</p>
            )}
            <p className="text-sm text-slate-900 mt-2 font-semibold bg-white/80 px-2.5 py-1.5 rounded-lg border border-red-200">
              ✅ Action: Immediate clinical review at PHC.
            </p>
          </div>
        );
      })}

      {/* Closing line */}
      <p className="text-sm font-semibold text-slate-800 bg-white p-3.5 rounded-xl border-2 border-slate-300 mb-4">
        Please prioritize these patients on arrival at the PHC.
      </p>

      {/* Action buttons */}
      <div className="flex gap-3">
        <button
          onClick={handleCopy}
          className="flex-1 flex items-center justify-center gap-2 py-3 px-3 rounded-xl bg-teal-700 text-white font-bold text-base hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-500 shadow-md active:scale-[0.99]"
          aria-label="Copy handover to clipboard"
          style={{ minHeight: 50 }}
        >
          <Copy size={18} aria-hidden /> Copy Handover
        </button>
        <button
          onClick={handleShare}
          className="flex-1 flex items-center justify-center gap-2 py-3 px-3 rounded-xl border-2 border-emerald-700 bg-white text-emerald-800 font-bold text-base hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-emerald-500 active:scale-[0.99]"
          aria-label="Share handover via WhatsApp"
          style={{ minHeight: 50 }}
        >
          <MessageSquareShare size={18} aria-hidden /> Share via WhatsApp
        </button>
      </div>

      <p className="text-xs font-semibold text-slate-700 text-center mt-4">
        Decision-support only. Not a diagnosis. In emergencies call 108.
      </p>
    </div>
  );
}
