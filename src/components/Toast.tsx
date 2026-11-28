import { useEffect, useRef } from "react";
import { X, CheckCircle2, Info, AlertCircle } from "lucide-react";

type ToastType = "success" | "info" | "error";

interface ToastProps {
  message: string;
  type: ToastType;
  onDismiss: () => void;
}

const COLORS: Record<ToastType, string> = {
  success: "bg-emerald-800 text-white border-emerald-500",
  info:    "bg-teal-800 text-white border-teal-500",
  error:   "bg-red-800 text-white border-red-500",
};

function ToastIcon({ type }: { type: ToastType }) {
  if (type === "success") return <CheckCircle2 size={18} className="flex-shrink-0" aria-hidden />;
  if (type === "error")   return <AlertCircle size={18} className="flex-shrink-0" aria-hidden />;
  return                         <Info size={18} className="flex-shrink-0" aria-hidden />;
}

export function Toast({ message, type, onDismiss }: ToastProps) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    timerRef.current = setTimeout(onDismiss, 3200);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [message, onDismiss]);

  return (
    <div
      role="alert"
      aria-live="polite"
      className={`fixed bottom-20 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 pl-4 pr-2 py-2 rounded-xl shadow-2xl border-2 w-[calc(100%-2rem)] max-w-sm text-sm font-bold ${COLORS[type]}`}
    >
      <ToastIcon type={type} />
      <span className="flex-1">{message}</span>
      <button
        onClick={onDismiss}
        className="flex items-center justify-center rounded-lg hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white"
        aria-label="Dismiss notification"
        style={{ minWidth: 44, minHeight: 44 }}
      >
        <X size={18} aria-hidden />
      </button>
    </div>
  );
}
