import { useEffect, useState } from "react";
import { Mic, MicOff, Square } from "lucide-react";

interface MicButtonProps {
  listening: boolean;
  supported: boolean;
  languageLabel?: string;
  onToggle: () => void;
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function MicButton({ listening, supported, languageLabel, onToggle }: MicButtonProps) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!listening) {
      setElapsed(0);
      return;
    }
    const id = setInterval(() => setElapsed(prev => prev + 1), 1000);
    return () => clearInterval(id);
  }, [listening]);

  return (
    <div className="flex flex-col items-center gap-2 py-2">
      <div className="relative flex items-center justify-center" style={{ width: 172, height: 172 }}>
        {/* Soft ambient halo */}
        <span
          className={`absolute rounded-full transition-colors duration-300 ${
            listening ? "bg-red-100" : "bg-teal-50"
          }`}
          style={{ width: 164, height: 164 }}
          aria-hidden
        />
        {/* Pulse rings when listening */}
        {listening && (
          <>
            <span
              className="mic-pulse-ring absolute rounded-full bg-red-400"
              style={{ width: 158, height: 158 }}
              aria-hidden
            />
            <span
              className="mic-pulse-ring absolute rounded-full bg-red-300"
              style={{ width: 178, height: 178, animationDelay: "0.35s" }}
              aria-hidden
            />
          </>
        )}
        <button
          onClick={supported ? onToggle : undefined}
          disabled={!supported}
          aria-label={
            !supported
              ? "Voice not supported in this browser"
              : listening
              ? "Stop recording"
              : "Start recording"
          }
          aria-pressed={listening}
          className={`relative flex items-center justify-center rounded-full border-4 shadow-xl transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-teal-500 active:scale-95
            ${supported ? "cursor-pointer" : "cursor-not-allowed opacity-50"}
            ${listening
              ? "bg-red-600 border-red-300 text-white"
              : "bg-gradient-to-b from-teal-600 to-teal-800 border-teal-400 text-white hover:from-teal-700 hover:to-teal-900"}`}
          style={{ width: 140, height: 140 }}
        >
          {!supported ? (
            <MicOff size={52} aria-hidden />
          ) : listening ? (
            <Square size={42} fill="currentColor" aria-hidden />
          ) : (
            <Mic size={52} aria-hidden />
          )}
        </button>
      </div>

      <div className="flex items-center gap-2" aria-live="polite">
        <p className={`text-sm font-bold text-center ${listening ? "text-red-700" : "text-slate-800"}`}>
          {!supported
            ? "Voice not supported in this browser"
            : listening
            ? `● Recording (${languageLabel ?? "Voice"})`
            : `Tap mic to speak (${languageLabel ?? "Voice"})`}
        </p>
        {listening && (
          <span className="tabular-nums text-xs font-extrabold px-2 py-0.5 rounded-full bg-red-100 text-red-800 border border-red-300">
            {formatTimer(elapsed)}
          </span>
        )}
      </div>
    </div>
  );
}
