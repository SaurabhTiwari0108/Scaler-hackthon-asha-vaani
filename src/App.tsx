import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import type { LangCode, LangPillId, Language, TriageResult, Visit } from "./lib/types";
import { LANGUAGES } from "./lib/types";
import { Header } from "./components/Header";
import { BottomNav } from "./components/BottomNav";
import { LanguagePills } from "./components/LanguagePills";
import { MicButton } from "./components/MicButton";
import { Soundwave } from "./components/Soundwave";
import { TranscriptBox } from "./components/TranscriptBox";
import { DemoScenarios } from "./components/DemoScenarios";
import { TriageCard } from "./components/TriageCard";
import { VisitLog } from "./components/VisitLog";
import { PHCBrief } from "./components/PHCBrief";
import { SettingsModal } from "./components/SettingsModal";
import { Toast } from "./components/Toast";
import { analyze } from "./lib/analyze";
import {
  useLocalStorage,
  VISITS_KEY,
  LANG_KEY,
  API_KEY_KEY,
  DEFAULT_OPENROUTER_KEY,
  isSeeded,
  markSeeded,
} from "./lib/storage";
import { SEED_VISITS } from "./lib/seed";
import { createSpeechManager } from "./lib/speech";
import { stopSpeaking } from "./lib/tts";

type Tab = "record" | "log" | "phc";

interface ToastState {
  message: string;
  type: "success" | "info" | "error";
  id: number;
}

function getLangByPill(pillId: LangPillId): Language {
  return LANGUAGES.find(l => l.id === pillId) ?? LANGUAGES[0];
}

function isToday(ts: number): boolean {
  const d = new Date(ts);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

export default function App() {
  // --- Persisted state via useLocalStorage (pure initializer, StrictMode-safe) ---
  const [visits, setVisits] = useLocalStorage<Visit[]>(VISITS_KEY, () =>
    isSeeded() ? [] : SEED_VISITS
  );
  const [pillId, setPillId] = useLocalStorage<LangPillId>(LANG_KEY, "hi-IN");
  const [apiKey, setApiKey] = useLocalStorage<string>(API_KEY_KEY, DEFAULT_OPENROUTER_KEY);

  // Persist initial seed once on mount
  useEffect(() => {
    if (!isSeeded()) {
      markSeeded();
      setVisits(prev => (prev.length === 0 ? SEED_VISITS : prev));
    }
  }, [setVisits]);

  const currentLanguage = getLangByPill(pillId);
  const lang: LangCode = currentLanguage.code;

  // --- Ephemeral UI state ---
  const [serverAIReady, setServerAIReady] = useState(false);
  const isLiveAI = Boolean(apiKey.trim()) || serverAIReady;
  const [tab, setTab] = useState<Tab>("record");
  const [transcript, setTranscript] = useState("");
  const [interim, setInterim] = useState("");
  const [listening, setListening] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [triageResult, setTriageResult] = useState<TriageResult | null>(null);
  const [triageTimestamp, setTriageTimestamp] = useState<number>(Date.now());
  const [usedFallback, setUsedFallback] = useState(false);
  const [isCurrentSaved, setIsCurrentSaved] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const toastCounter = useRef(0);
  const speechMgrRef = useRef<ReturnType<typeof createSpeechManager> | null>(null);
  const triageSectionRef = useRef<HTMLDivElement>(null);

  const highTodayCount = useMemo(
    () => visits.filter(v => v.triage.riskLevel === "HIGH" && isToday(v.timestamp)).length,
    [visits]
  );

  // --- Check speech support, Vercel server AI availability, & cleanup on unmount ---
  useEffect(() => {
    const SR = (window as unknown as Record<string, unknown>).SpeechRecognition ??
               (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
    setSpeechSupported(!!SR);

    const controller = new AbortController();
    fetch("/api/triage", { signal: controller.signal })
      .then(async res => {
        if (!res.ok) return;
        const ct = res.headers.get("content-type") ?? "";
        if (!ct.includes("application/json")) return;
        const data = (await res.json()) as { configured?: boolean };
        if (data.configured) setServerAIReady(true);
      })
      .catch(() => {
        /* Running statically without serverless API — ignore silently */
      });

    return () => {
      controller.abort();
      speechMgrRef.current?.stop();
      stopSpeaking();
    };
  }, []);

  // --- Smooth scroll to triage card when new result arrives ---
  useEffect(() => {
    if (triageResult && triageSectionRef.current) {
      const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      triageSectionRef.current.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "nearest",
      });
    }
  }, [triageResult]);

  // --- Toast helper ---
  const showToast = useCallback((message: string, type: "success" | "info" | "error" = "info") => {
    toastCounter.current += 1;
    setToast({ message, type, id: toastCounter.current });
  }, []);

  // --- Language change ---
  function handleLangChange(selectedLang: Language) {
    setPillId(selectedLang.id);
    if (listening && speechMgrRef.current) {
      speechMgrRef.current.stop();
      setListening(false);
      showToast(`Switched to ${selectedLang.label}. Tap mic to resume.`, "info");
    }
  }

  // --- Tab change (stop active mic cleanly) ---
  function handleTabChange(nextTab: Tab) {
    if (nextTab !== "record" && listening) {
      speechMgrRef.current?.stop();
      setListening(false);
    }
    setTab(nextTab);
  }

  // --- Mic toggle ---
  function handleMicToggle() {
    if (listening) {
      speechMgrRef.current?.stop();
      setListening(false);
    } else {
      setVoiceError(null);
      speechMgrRef.current?.stop();
      let failedSynchronously = false;
      const mgr = createSpeechManager(
        lang,
        (interimText) => setInterim(interimText),
        (finalText) => {
          setVoiceError(null);
          setTranscript(prev => (prev ? `${prev} ${finalText}` : finalText).trim());
          setInterim("");
        },
        (errMsg, fatal) => {
          showToast(errMsg, fatal ? "error" : "info");
          if (fatal) {
            failedSynchronously = true;
            setVoiceError(errMsg);
            setListening(false);
          }
        }
      );
      speechMgrRef.current = mgr;
      mgr.start();
      if (!failedSynchronously) {
        setListening(true);
      }
    }
  }

  // --- Analyze ---
  async function runAnalysis(text: string, targetLang: LangCode, englishOnly: boolean) {
    if (!text.trim()) return;
    setAnalyzing(true);
    stopSpeaking();
    setTriageResult(null);
    setIsCurrentSaved(false);
    try {
      const hasAI = Boolean(apiKey.trim()) || serverAIReady;
      const triage = await analyze(text, targetLang, apiKey, englishOnly);
      const fb = hasAI && triage.source === "local";
      setTriageResult(triage);
      setTriageTimestamp(Date.now());
      setUsedFallback(fb);
      if (fb) {
        showToast("Live AI unreachable — used offline parser", "info");
      }
    } catch {
      showToast("Analysis failed. Please try again.", "error");
    } finally {
      setAnalyzing(false);
    }
  }

  function handleAnalyze() {
    const text = (interim ? `${transcript} ${interim}` : transcript).trim();
    void runAnalysis(text, lang, pillId === "en-IN");
  }

  // --- Demo scenario ---
  function handleDemo(text: string, demoPillId: LangPillId) {
    if (listening) {
      speechMgrRef.current?.stop();
      setListening(false);
    }
    const demoLangObj = getLangByPill(demoPillId);
    setPillId(demoPillId);
    setTranscript(text);
    setInterim("");
    void runAnalysis(text, demoLangObj.code, demoPillId === "en-IN");
  }

  // --- Clear ---
  function handleClear() {
    if (listening) {
      speechMgrRef.current?.stop();
      setListening(false);
    }
    setTranscript("");
    setInterim("");
    setTriageResult(null);
    setIsCurrentSaved(false);
    stopSpeaking();
  }

  // --- Save visit ---
  function handleSaveVisit() {
    if (!triageResult || isCurrentSaved) return;
    const text = (interim ? `${transcript} ${interim}` : transcript).trim();
    const visit: Visit = {
      id: `visit-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      timestamp: triageTimestamp,
      lang,
      transcript: text,
      triage: triageResult,
    };
    setVisits(prev => [visit, ...prev]);
    setIsCurrentSaved(true);
  }

  // --- Delete visit ---
  function handleDeleteVisit(id: string) {
    setVisits(prev => prev.filter(v => v.id !== id));
    showToast("Visit deleted", "info");
  }

  return (
    <div className="max-w-md mx-auto min-h-screen bg-slate-50 flex flex-col relative shadow-xl border-x border-slate-200">
      <Header isLiveAI={isLiveAI} onSettings={() => { setToast(null); setShowSettings(true); }} />

      {/* Main content */}
      <main className="flex-1 overflow-y-auto" id="main-content">
        {tab === "record" && (
          <div className="px-4 pt-4 pb-safe">
            <LanguagePills selectedId={pillId} onChange={handleLangChange} />

            {/* Elevated Voice Intake Card */}
            <section
              className="bg-white rounded-2xl border-2 border-slate-300 shadow-sm p-4 mb-5"
              aria-label="Voice intake"
            >
              <MicButton
                listening={listening}
                supported={speechSupported}
                languageLabel={currentLanguage.label}
                onToggle={handleMicToggle}
              />
              {listening && <Soundwave active={listening} />}
              {voiceError && !listening && (
                <div
                  role="alert"
                  className="mt-2 mb-1 p-2.5 rounded-xl bg-red-50 border border-red-300 text-red-900 text-xs font-semibold leading-snug"
                >
                  {voiceError}
                </div>
              )}
              <TranscriptBox
                value={transcript}
                interim={interim}
                onChange={v => {
                  setTranscript(v);
                  setIsCurrentSaved(false);
                }}
                onClear={handleClear}
                onAnalyze={handleAnalyze}
                analyzing={analyzing}
                supported={speechSupported}
              />
            </section>

            {triageResult && (
              <div ref={triageSectionRef} className="scroll-mt-20">
                <TriageCard
                  result={triageResult}
                  lang={lang}
                  timestamp={triageTimestamp}
                  usedFallback={usedFallback}
                  isSaved={isCurrentSaved}
                  onSave={handleSaveVisit}
                  onToast={showToast}
                />
              </div>
            )}

            <DemoScenarios onSelect={handleDemo} />
          </div>
        )}

        {tab === "log" && (
          <VisitLog visits={visits} onDelete={handleDeleteVisit} onToast={showToast} />
        )}

        {tab === "phc" && (
          <PHCBrief visits={visits} onToast={showToast} />
        )}
      </main>

      <BottomNav
        active={tab}
        onChange={handleTabChange}
        visitCount={visits.length}
        highTodayCount={highTodayCount}
      />

      {showSettings && (
        <SettingsModal
          apiKey={apiKey}
          serverAIReady={serverAIReady}
          onSaveKey={k => setApiKey(k)}
          onRemoveKey={() => setApiKey("")}
          onClose={() => setShowSettings(false)}
          onToast={showToast}
        />
      )}

      {toast && (
        <Toast
          key={toast.id}
          message={toast.message}
          type={toast.type}
          onDismiss={() => setToast(null)}
        />
      )}
    </div>
  );
}
