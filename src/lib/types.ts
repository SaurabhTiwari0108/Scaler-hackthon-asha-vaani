// Core data types for ASHA-Vaani

export type RiskLevel = "HIGH" | "MEDIUM" | "LOW";
export type Category = "Maternal" | "Pediatric" | "Chronic" | "General";
export type LangCode = "hi-IN" | "en-IN" | "bn-IN" | "mr-IN" | "ta-IN";
export type LangPillId = "hi-IN" | "hinglish" | "bn-IN" | "mr-IN" | "ta-IN" | "en-IN";
export type TriageSource = "openrouter" | "local";

export interface TriageResult {
  patientName: string;
  age: number | null;
  category: Category;
  symptomsEnglish: string[];
  medicineGaps: string[];
  riskLevel: RiskLevel;
  redFlagReason: string;
  spokenGuidanceLocal: string;
  source: TriageSource;
}

export interface Visit {
  id: string;
  timestamp: number; // epoch ms
  lang: LangCode;
  transcript: string;
  triage: TriageResult;
}

export interface Language {
  id: LangPillId;
  code: LangCode;
  label: string;
  script: string;
}

export const LANGUAGES: Language[] = [
  { id: "hi-IN",    code: "hi-IN", label: "Hindi",    script: "हिन्दी" },
  { id: "hinglish", code: "en-IN", label: "Hinglish", script: "Hinglish" },
  { id: "bn-IN",    code: "bn-IN", label: "Bengali",  script: "বাংলা" },
  { id: "mr-IN",    code: "mr-IN", label: "Marathi",  script: "मराठी" },
  { id: "ta-IN",    code: "ta-IN", label: "Tamil",    script: "தமிழ்" },
  { id: "en-IN",    code: "en-IN", label: "English",  script: "English" },
];

export const RISK_COLORS: Record<RiskLevel, { bg: string; text: string; border: string; badge: string }> = {
  HIGH:   { bg: "bg-red-50",    text: "text-red-800",    border: "border-red-600",   badge: "bg-red-600 text-white" },
  MEDIUM: { bg: "bg-amber-50",  text: "text-amber-900",  border: "border-amber-600", badge: "bg-amber-600 text-white" },
  LOW:    { bg: "bg-emerald-50",text: "text-emerald-900",border: "border-emerald-600", badge: "bg-emerald-600 text-white" },
};

export const CATEGORY_COLORS: Record<Category, string> = {
  Maternal:  "bg-pink-100 text-pink-900 border border-pink-300",
  Pediatric: "bg-blue-100 text-blue-900 border border-blue-300",
  Chronic:   "bg-purple-100 text-purple-900 border border-purple-300",
  General:   "bg-slate-200 text-slate-900 border border-slate-300",
};
