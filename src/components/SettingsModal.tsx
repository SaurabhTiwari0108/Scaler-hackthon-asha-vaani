import { useState, useEffect, useRef } from "react";
import { X, Eye, EyeOff } from "lucide-react";

interface SettingsModalProps {
  apiKey: string;
  serverAIReady?: boolean;
  onSaveKey: (key: string) => void;
  onRemoveKey: () => void;
  onClose: () => void;
  onToast: (msg: string, type?: "success" | "info" | "error") => void;
}

export function SettingsModal({
  apiKey,
  serverAIReady = false,
  onSaveKey,
  onRemoveKey,
  onClose,
  onToast,
}: SettingsModalProps) {
  const [key, setKey] = useState(apiKey);
  const [show, setShow] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const hasKey = Boolean(apiKey.trim());

  useEffect(() => {
    setKey(apiKey);
  }, [apiKey]);

  useEffect(() => {
    inputRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = key.trim();
    if (!trimmed) return;
    onSaveKey(trimmed);
    onToast("API key saved — Live AI active ✓", "success");
    onClose();
  }

  function handleRemove() {
    onRemoveKey();
    setKey("");
    onToast("API key removed — Offline parser active", "info");
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <form
        onSubmit={handleSave}
        className="bg-white rounded-2xl w-full max-w-sm shadow-2xl border-2 border-slate-300 p-6"
      >
        <div className="flex items-center justify-between mb-4">
          <h2 id="settings-title" className="text-lg font-bold text-slate-900">⚙️ API Settings</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex items-center justify-center rounded-full hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-500 text-slate-700"
            aria-label="Close settings"
            style={{ minWidth: 48, minHeight: 48 }}
          >
            <X size={22} aria-hidden />
          </button>
        </div>

        <div className="mb-4 p-3 rounded-xl bg-teal-50 border-2 border-teal-300 text-sm text-teal-900">
          {hasKey ? (
            <span>
              ✨ <strong>Live AI active</strong> — OpenRouter analyzes your notes.
            </span>
          ) : serverAIReady ? (
            <span>
              ✨ <strong>Live AI active</strong> — Secured server OpenRouter analyzes your notes.
            </span>
          ) : (
            <span>⚡ <strong>Offline parser active</strong> — works without internet.</span>
          )}
        </div>

        <label htmlFor="api-key" className="block text-sm font-bold text-slate-800 mb-1">
          OpenRouter API Key
        </label>
        <div className="flex items-center border-2 border-slate-400 rounded-xl overflow-hidden focus-within:border-teal-700 mb-2 bg-white">
          <input
            ref={inputRef}
            id="api-key"
            type={show ? "text" : "password"}
            value={key}
            onChange={e => setKey(e.target.value)}
            placeholder="sk-or-v1-..."
            className="flex-1 px-3 py-3 text-base text-slate-900 bg-transparent focus:outline-none"
            autoComplete="off"
          />
          <button
            type="button"
            onClick={() => setShow(!show)}
            className="flex items-center justify-center text-slate-700 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-teal-600"
            aria-label={show ? "Hide API key" : "Show API key"}
            style={{ minWidth: 48, minHeight: 48 }}
          >
            {show ? <EyeOff size={20} aria-hidden /> : <Eye size={20} aria-hidden />}
          </button>
        </div>

        <p className="text-xs font-medium text-slate-700 mb-4 leading-snug">
          🔒 Key is stored only on this device. Without a key, text never leaves your phone.
        </p>

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={!key.trim()}
            className="flex-1 py-3 rounded-xl bg-teal-700 text-white font-bold text-base hover:bg-teal-800 disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-teal-500"
            style={{ minHeight: 48 }}
          >
            Save
          </button>
          {hasKey && (
            <button
              type="button"
              onClick={handleRemove}
              className="py-3 px-4 rounded-xl border-2 border-red-400 text-red-700 font-bold text-base hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-500"
              style={{ minHeight: 48 }}
            >
              Remove
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
