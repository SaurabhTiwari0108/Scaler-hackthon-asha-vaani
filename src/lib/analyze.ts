// Hybrid triage engine — OpenRouter (direct key or Vercel /api/triage proxy) first, silent fallback to local parser
import type { LangCode, TriageResult } from "./types";
import { parseLocal } from "./triageParser";
import { callOpenRouter } from "./openrouterClient";
import { getApiKey } from "./storage";

async function callServerTriage(text: string, lang: LangCode): Promise<TriageResult> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 18000);
  try {
    const res = await fetch("/api/triage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, lang }),
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`Server triage error: ${res.status}`);
    }
    const contentType = res.headers.get("content-type") ?? "";
    if (!contentType.includes("application/json")) {
      throw new Error("Non-JSON response from /api/triage");
    }
    return (await res.json()) as TriageResult;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function analyze(
  text: string,
  lang: LangCode,
  apiKey?: string,
  isEnglishOnly = false,
  useServerProxy = true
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

  if (useServerProxy) {
    try {
      return await callServerTriage(text, lang);
    } catch {
      // Server proxy not available (static Docker/Vite preview, missing key, or offline) — fall through
    }
  }

  return parseLocal(text, lang, isEnglishOnly);
}
