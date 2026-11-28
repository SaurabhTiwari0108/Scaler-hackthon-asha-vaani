import { Settings, HeartPulse } from "lucide-react";
import { useEffect, useState } from "react";

interface HeaderProps {
  isLiveAI: boolean;
  onSettings: () => void;
}

export function Header({ isLiveAI, onSettings }: HeaderProps) {
  const [online, setOnline] = useState(navigator.onLine);

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  return (
    <header className="sticky top-0 z-30 bg-gradient-to-r from-teal-800 via-teal-700 to-teal-700 text-white px-4 py-3 flex items-center justify-between shadow-md border-b-2 border-teal-900/30">
      <div className="flex items-center gap-2.5">
        <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shadow-inner">
          <HeartPulse size={22} className="text-teal-50" aria-hidden />
        </div>
        <div>
          <h1 className="text-xl font-extrabold tracking-tight leading-none">ASHA-Vaani</h1>
          <p className="text-xs text-teal-100 leading-none mt-1 font-medium">
            {isLiveAI ? "Live AI + Offline Triage" : "Offline Clinical Co-Pilot"}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        <div
          className="flex items-center gap-2 text-xs font-bold px-3 py-1.5 rounded-full border border-white/30 bg-teal-900/50 text-white"
          aria-label={online ? "Online" : "Offline-ready"}
        >
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              online ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" : "bg-amber-300"
            }`}
            aria-hidden
          />
          <span>{online ? "Online" : "Offline-ready"}</span>
        </div>
        <button
          onClick={onSettings}
          className="flex items-center justify-center rounded-xl hover:bg-white/15 active:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white transition-colors"
          aria-label="Open API Settings"
          style={{ minWidth: 48, minHeight: 48 }}
        >
          <Settings size={22} aria-hidden />
        </button>
      </div>
    </header>
  );
}
