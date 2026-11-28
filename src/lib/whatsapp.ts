// WhatsApp referral slip builder
import type { TriageResult } from "./types";

export function buildReferralSlip(triage: TriageResult, timestamp: number): string {
  const date = new Date(timestamp).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });

  const lines = [
    "🏥 *ASHA-VAANI REFERRAL SLIP*",
    `📅 Date & Time: ${date}`,
    "─────────────────────────",
    `👤 Patient: ${triage.patientName}`,
    triage.age !== null ? `🎂 Age: ${triage.age} years` : "",
    `🏷️ Category: ${triage.category}`,
    "",
    `🚨 Risk Level: *${triage.riskLevel}*`,
    triage.redFlagReason && triage.redFlagReason !== "None"
      ? `⚠️ Red Flag: ${triage.redFlagReason}`
      : "",
    "",
    "📋 Symptoms:",
    ...triage.symptomsEnglish.map(s => `  • ${s}`),
    triage.medicineGaps.length > 0
      ? "\n💊 Medicine Gaps:\n" + triage.medicineGaps.map(m => `  • ${m}`).join("\n")
      : "",
    "",
    "─────────────────────────",
    "📍 Action Needed: Please review and provide necessary care.",
    "",
    "_Sent via ASHA-Vaani — Decision support only. Not a diagnosis._",
    "_In emergencies: Call 108_",
  ];

  return lines.filter(Boolean).join("\n").trim();
}

export function shareToWhatsApp(text: string): void {
  const encoded = encodeURIComponent(text);
  window.open(`https://wa.me/?text=${encoded}`, "_blank", "noopener,noreferrer");
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to execCommand fallback
  }
  try {
    const el = document.createElement("textarea");
    el.value = text;
    el.style.position = "fixed";
    el.style.opacity = "0";
    document.body.appendChild(el);
    el.focus();
    el.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}
