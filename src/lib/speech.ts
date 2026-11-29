// SpeechRecognition wrapper with fresh-instance restarts, interim preservation, and clear error handling

interface ISpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface ISpeechRecognitionErrorEvent extends Event {
  error: string;
  message?: string;
}

interface ISpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  onstart:   (() => void) | null;
  onresult:  ((e: ISpeechRecognitionEvent) => void) | null;
  onerror:   ((e: ISpeechRecognitionErrorEvent) => void) | null;
  onend:     (() => void) | null;
  start:  () => void;
  stop:   () => void;
  abort:  () => void;
}

type ISpeechRecognitionConstructor = new () => ISpeechRecognition;

function getSRConstructor(): ISpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as Record<string, unknown>;
  return (w["SpeechRecognition"] ?? w["webkitSpeechRecognition"] ?? null) as ISpeechRecognitionConstructor | null;
}

export interface SpeechManager {
  start: () => void;
  stop: () => void;
  supported: boolean;
}

type OnInterim = (text: string) => void;
type OnFinal   = (text: string) => void;
type OnError   = (msg: string, fatal: boolean) => void;

export function createSpeechManager(
  lang: string,
  onInterim: OnInterim,
  onFinal: OnFinal,
  onError: OnError
): SpeechManager {
  const SR = getSRConstructor();

  if (!SR) {
    return { start: () => {}, stop: () => {}, supported: false };
  }

  let recognition: ISpeechRecognition | null = null;
  let running = false;
  let shouldRestart = false;
  let restartTimer: ReturnType<typeof setTimeout> | null = null;
  let lastInterim = "";

  function flushInterim() {
    const pending = lastInterim.trim();
    if (pending) {
      lastInterim = "";
      onFinal(pending);
    }
    onInterim("");
  }

  function startInstance() {
    if (!shouldRestart || !running) return;
    const r = new SR!();
    r.continuous = true;
    r.interimResults = true;
    r.lang = lang;
    r.maxAlternatives = 1;
    recognition = r;

    r.onresult = (e: ISpeechRecognitionEvent) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) {
          lastInterim = "";
          onFinal(t);
        } else {
          interim += t;
        }
      }
      lastInterim = interim;
      onInterim(interim);
    };

    r.onerror = (e: ISpeechRecognitionErrorEvent) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        running = false;
        shouldRestart = false;
        onError("Microphone permission blocked. Allow mic in browser address bar and try again.", true);
      } else if (e.error === "audio-capture") {
        running = false;
        shouldRestart = false;
        onError("No microphone detected. Check your mic or type below.", true);
      } else if (e.error === "network") {
        running = false;
        shouldRestart = false;
        onError("Browser speech service unreachable (try Chrome or type / use Wispr Flow dictation).", true);
      } else if (e.error === "no-speech") {
        onError("Listening… speak closer to the microphone.", false);
      } else if (e.error !== "aborted") {
        running = false;
        shouldRestart = false;
        onError(`Voice error (${e.error}). You can type or try a Demo Scenario.`, true);
      }
    };

    r.onend = () => {
      // Commit any partial interim words before restarting or stopping
      flushInterim();
      if (shouldRestart && running) {
        restartTimer = setTimeout(() => {
          // Always build a fresh SpeechRecognition instance (reusing stopped instances fails in Chrome)
          startInstance();
        }, 180);
      }
    };

    try {
      r.start();
    } catch (err) {
      running = false;
      shouldRestart = false;
      const msg = err instanceof Error ? err.message : "Could not start microphone";
      onError(`Microphone failed to start (${msg}).`, true);
    }
  }

  return {
    supported: true,
    start() {
      if (restartTimer) clearTimeout(restartTimer);
      running = true;
      shouldRestart = true;
      lastInterim = "";
      startInstance();
    },
    stop() {
      running = false;
      shouldRestart = false;
      if (restartTimer) clearTimeout(restartTimer);
      flushInterim();
      try {
        recognition?.stop();
      } catch {
        /* noop */
      }
      recognition = null;
    },
  };
}
