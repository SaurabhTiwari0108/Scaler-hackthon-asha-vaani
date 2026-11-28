// Hybrid triage engine — OpenRouter first, silent fallback to local parser
import type { LangCode, TriageResult } from "./types";
import { parseLocal } from "./triageParser";
import { callOpenRouter } from "./openrouterClient";
import { getApiKey } from "./storage";

export async function analyze(
  text: string,
  lang: LangCode,
  apiKey?: string,
  isEnglishOnly = false
): Promise<TriageResult> {
  const resolvedKey = (apiKey ?? getApiKey()).trim();

  if (resolvedKey) {
    try {
      return await callOpenRouter(text, lang, resolvedKey);
    } catch (err) {
      console.warn("OpenRouter failed, silently falling back to offline parser:", err);
      const localResult = parseLocal(text, lang, isEnglishOnly);
      localResult.source = "local";
      return localResult;
    }
  }

  return parseLocal(text, lang, isEnglishOnly);
}
