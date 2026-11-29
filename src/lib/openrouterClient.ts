// OpenRouter AI client for clinical intake & triage
import type { Category, LangCode, RiskLevel, TriageResult } from "./types";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const OPENROUTER_MODELS = ["openai/gpt-4o-mini", "openrouter/free"] as const;
const REQUEST_TIMEOUT_MS = 18000;

const SYSTEM_PROMPT = `You are an expert clinical intake & triage assistant for India's ASHA healthcare workers and Primary Health Centres (PHCs).
Your role is to carefully analyze the patient's exact problem from spoken/typed field notes in Hindi, Hinglish, Bengali, Marathi, Tamil, or English, and provide structured triage + specific actionable care steps.

Rules:
1. Analyze the SPECIFIC symptoms, age, pregnancy status, duration, and medicine gaps described.
2. Never give generic one-size-fits-all advice like just "drink water". Tailor "spokenGuidanceLocal" directly to the patient's exact condition (e.g. ORS + zinc for diarrhea/vomiting; tepid sponging + malaria/fever check at PHC for fever; urgent BP/urine check + left-side rest for pregnancy swelling/headache; immediate 108 referral for danger signs; avoiding unprescribed painkillers for abdominal pain).
3. Use "suspected" language — never make definitive diagnoses.
4. Output clinical fields (patientName, category, symptomsEnglish, medicineGaps, redFlagReason) in English.
5. "redFlagReason": for HIGH/MEDIUM cases, state the specific suspected clinical concern (e.g. "Suspected Pre-eclampsia", "Suspected Acute Gastroenteritis", "High Fever — Rule out Malaria/Infection", "Medicine Gap"). For LOW cases, state a brief clinical note or "Routine Follow-up".
6. "spokenGuidanceLocal" MUST be in the language matching the lang code:
   - hi-IN: Hindi (Devanagari)
   - en-IN: Clear Hinglish (Roman Hindi) or simple English matching the user's note
   - bn-IN: Bengali
   - mr-IN: Marathi
   - ta-IN: Tamil
   Include 2-4 specific, calm, practical steps (immediate home/first-aid care + when/why to go to PHC or call 108).
7. Category rules: pregnancy/garbhvati/months pregnant/labor → Maternal; age < 5 or "bachcha" → Pediatric; BP/sugar/diabetes/thyroid/asthma follow-up → Chronic; otherwise General.
8. Risk rules (Indian ASHA & IMNCI clinical protocols):
   - HIGH: pregnant + swelling/headache/blurred vision/bleeding/reduced fetal movement/labor; child + fever + vomiting + lethargy/not drinking; fast breathing/chest indrawing; seizure/unconsciousness, chest pain, heavy bleeding, severe breathlessness, snake/scorpion bite, poisoning/overdose.
   - MEDIUM: animal/dog bite (needs ARV), burn injury, wound/suspected fracture, heatstroke, cough >= 2 weeks (TB screening), jaundice, UTI, persistent fever (>=2 days), vomiting/diarrhea without severe dehydration, acute abdominal pain, dizziness/weakness, or any medicine gap.
   - LOW: mild self-limiting upper respiratory symptoms, minor skin/ear/eye/dental/gastric discomfort, or routine checkup with no red flags.

Return ONLY a valid JSON object (no markdown, no extra text) with these exact keys:
{
  "patientName": string,
  "age": number | null,
  "category": "Maternal" | "Pediatric" | "Chronic" | "General",
  "symptomsEnglish": string[],
  "medicineGaps": string[],
  "riskLevel": "HIGH" | "MEDIUM" | "LOW",
  "redFlagReason": string,
  "spokenGuidanceLocal": string,
  "source": "openrouter"
}`;

const VALID_CATEGORIES = new Set<Category>(["Maternal", "Pediatric", "Chronic", "General"]);
const VALID_RISKS = new Set<RiskLevel>(["HIGH", "MEDIUM", "LOW"]);

function extractJsonObject(text: string): string {
  const stripped = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  const firstBrace = stripped.indexOf("{");
  const lastBrace = stripped.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return stripped.slice(firstBrace, lastBrace + 1);
  }
  return stripped;
}

function normalizeAIResult(content: string): TriageResult {
  const raw = JSON.parse(extractJsonObject(content)) as Partial<TriageResult>;

  return {
    patientName: typeof raw.patientName === "string" && raw.patientName.trim() ? raw.patientName.trim() : "Unknown Patient",
    age: typeof raw.age === "number" && Number.isFinite(raw.age) ? raw.age : null,
    category: raw.category && VALID_CATEGORIES.has(raw.category) ? raw.category : "General",
    symptomsEnglish: Array.isArray(raw.symptomsEnglish) ? raw.symptomsEnglish.filter((s): s is string => typeof s === "string") : [],
    medicineGaps: Array.isArray(raw.medicineGaps) ? raw.medicineGaps.filter((m): m is string => typeof m === "string") : [],
    riskLevel: raw.riskLevel && VALID_RISKS.has(raw.riskLevel) ? raw.riskLevel : "MEDIUM",
    redFlagReason: typeof raw.redFlagReason === "string" && raw.redFlagReason.trim() ? raw.redFlagReason : "Needs clinical review",
    spokenGuidanceLocal: typeof raw.spokenGuidanceLocal === "string" && raw.spokenGuidanceLocal.trim()
      ? raw.spokenGuidanceLocal
      : "Take the patient to the nearest PHC for clinical evaluation.",
    source: "openrouter",
  };
}

async function requestModel(
  model: string,
  text: string,
  lang: LangCode,
  apiKey: string,
  signal: AbortSignal,
  referer?: string
): Promise<{ status: number; content?: string; errorText?: string }> {
  const response = await fetch(OPENROUTER_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      "HTTP-Referer": referer ?? (typeof window !== "undefined" ? window.location.origin : "http://localhost:5173"),
      "X-Title": "ASHA-Vaani",
    },
    body: JSON.stringify({
      model,
      temperature: 0.15,
      max_tokens: 700,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: `Language code: ${lang}\n\nPatient field note:\n${text}\n\nAnalyze the problem and return ONLY the JSON object.`,
        },
      ],
    }),
    signal,
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    return { status: response.status, errorText: errText || response.statusText };
  }

  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content;
  if (!content || typeof content !== "string") {
    return { status: 500, errorText: "No content in OpenRouter response" };
  }
  return { status: response.status, content };
}

/**
 * Sends a clinical field note to OpenRouter and returns a normalized TriageResult.
 */
export async function callOpenRouter(
  text: string,
  lang: LangCode,
  apiKey: string,
  referer?: string
): Promise<TriageResult> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    let lastError = "OpenRouter request failed";
    for (const model of OPENROUTER_MODELS) {
      const res = await requestModel(model, text, lang, apiKey, controller.signal, referer);
      if (res.content) {
        return normalizeAIResult(res.content);
      }
      lastError = `OpenRouter API error ${res.status}: ${res.errorText ?? "Unknown error"}`;
      // Try the free router fallback if a paid/unavailable model returns 402/404/429
      if (res.status !== 402 && res.status !== 404 && res.status !== 429) {
        break;
      }
    }
    throw new Error(lastError);
  } finally {
    clearTimeout(timeoutId);
  }
}
