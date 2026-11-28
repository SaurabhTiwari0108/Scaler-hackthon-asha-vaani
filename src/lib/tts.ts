// Text-to-speech helpers with voiceschanged & cancellation safety

let activeSessionId = 0;

export function getVoiceForLang(lang: string): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !window.speechSynthesis) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  let voice = voices.find(v => v.lang === lang) ?? null;
  if (voice) return voice;

  const prefix = lang.split("-")[0];
  voice = voices.find(v => v.lang.startsWith(prefix)) ?? null;
  if (voice) return voice;

  return (
    voices.find(v => v.lang === "en-IN") ??
    voices.find(v => v.lang === "hi-IN") ??
    voices[0] ??
    null
  );
}

export function speak(
  text: string,
  lang: string,
  onEnd?: () => void
): SpeechSynthesisUtterance | null {
  if (typeof window === "undefined" || !window.speechSynthesis) {
    onEnd?.();
    return null;
  }

  window.speechSynthesis.cancel();
  const sessionId = ++activeSessionId;

  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = lang;
  utter.rate = 0.92;
  utter.pitch = 1.0;

  let finished = false;
  const done = () => {
    if (finished) return;
    finished = true;
    onEnd?.();
  };

  utter.onend = done;
  utter.onerror = done;

  const setVoiceAndSpeak = () => {
    if (sessionId !== activeSessionId) return;
    const voice = getVoiceForLang(lang);
    if (voice) utter.voice = voice;
    try {
      window.speechSynthesis.speak(utter);
    } catch {
      done();
    }
  };

  if (window.speechSynthesis.getVoices().length > 0) {
    setVoiceAndSpeak();
  } else {
    const handleVoices = () => {
      window.speechSynthesis.removeEventListener?.("voiceschanged", handleVoices);
      setVoiceAndSpeak();
    };
    if (window.speechSynthesis.addEventListener) {
      window.speechSynthesis.addEventListener("voiceschanged", handleVoices, { once: true });
    } else {
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.onvoiceschanged = null;
        setVoiceAndSpeak();
      };
    }
    // Fallback if voiceschanged never fires (some headless/Linux browsers)
    setTimeout(() => {
      if (sessionId === activeSessionId && !finished && !window.speechSynthesis.speaking) {
        setVoiceAndSpeak();
      }
    }, 350);
  }

  return utter;
}

export function stopSpeaking(): void {
  activeSessionId += 1;
  if (typeof window !== "undefined") {
    window.speechSynthesis?.cancel();
  }
}
