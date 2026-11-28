// SpeechRecognition wrapper with continuous auto-restart and clean error handling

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

  function build(): ISpeechRecognition {
    const r = new SR!();
    r.continuous = true;
    r.interimResults = true;
    r.lang = lang;
    r.maxAlternatives = 1;

    r.onresult = (e: ISpeechRecognitionEvent) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) {
          onFinal(t);
        } else {
          interim += t;
        }
      }
      onInterim(interim);
    };

    r.onerror = (e: ISpeechRecognitionErrorEvent) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        running = false;
        shouldRestart = false;
        onError("Microphone permission denied. Please allow microphone access in browser settings.", true);
      } else if (e.error === "audio-capture") {
        running = false;
        shouldRestart = false;
        onError("No microphone found. Please connect a mic or type below.", true);
      } else if (e.error === "network") {
        running = false;
        shouldRestart = false;
        onError("Speech service needs internet. Type or use Wispr Flow dictation.", true);
      } else if (e.error === "no-speech") {
        // Non-fatal in continuous listening; warn gently and keep listening
        onError("Listening… speak closer to the microphone.", false);
      } else if (e.error !== "aborted") {
        running = false;
        shouldRestart = false;
        onError(`Voice error (${e.error}). You can type or try a Demo Scenario.`, true);
      }
    };

    r.onend = () => {
      onInterim("");
      if (shouldRestart && running) {
        restartTimer = setTimeout(() => {
          if (shouldRestart && running && recognition) {
            try {
              recognition.start();
            } catch {
              /* already active */
            }
          }
        }, 180);
      }
    };

    return r;
  }

  return {
    supported: true,
    start() {
      if (restartTimer) clearTimeout(restartTimer);
      running = true;
      shouldRestart = true;
      recognition = build();
      try {
        recognition.start();
      } catch {
        /* already started */
      }
    },
    stop() {
      running = false;
      shouldRestart = false;
      if (restartTimer) clearTimeout(restartTimer);
      try {
        recognition?.stop();
      } catch {
        /* noop */
      }
      recognition = null;
      onInterim("");
    },
  };
}
