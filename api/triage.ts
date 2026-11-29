// Vercel Serverless Function — keeps OPENROUTER_API_KEY 100% server-side (never exposed to browser)
import { callOpenRouter } from "../src/lib/openrouterClient";
import type { LangCode } from "../src/lib/types";

interface ApiRequest {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (body: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

declare const process: { env: Record<string, string | undefined> };

const VALID_LANGS = new Set<LangCode>(["hi-IN", "en-IN", "bn-IN", "mr-IN", "ta-IN"]);

function parseBody(raw: unknown): { text?: unknown; lang?: unknown } {
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw) as { text?: unknown; lang?: unknown };
    } catch {
      return {};
    }
  }
  if (raw && typeof raw === "object") {
    return raw as { text?: unknown; lang?: unknown };
  }
  return {};
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader("Cache-Control", "no-store");
  const apiKey = (process.env.OPENROUTER_API_KEY ?? "").trim();

  if (req.method === "GET") {
    res.status(200).json({ configured: Boolean(apiKey) });
    return;
  }

  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  if (!apiKey) {
    res.status(503).json({ error: "OPENROUTER_API_KEY is not configured on the server" });
    return;
  }

  const { text, lang } = parseBody(req.body);
  if (typeof text !== "string" || !text.trim()) {
    res.status(400).json({ error: "Missing patient field note text" });
    return;
  }

  const resolvedLang: LangCode =
    typeof lang === "string" && VALID_LANGS.has(lang as LangCode)
      ? (lang as LangCode)
      : "hi-IN";

  const originHeader = req.headers?.origin;
  const referer = typeof originHeader === "string" ? originHeader : undefined;

  try {
    const result = await callOpenRouter(text.trim(), resolvedLang, apiKey, referer);
    res.status(200).json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "OpenRouter request failed";
    res.status(502).json({ error: msg });
  }
}
