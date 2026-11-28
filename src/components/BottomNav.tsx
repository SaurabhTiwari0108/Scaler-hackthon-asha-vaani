import { Mic, ClipboardList, Building2 } from "lucide-react";

type Tab = "record" | "log" | "phc";

interface BottomNavProps {
  active: Tab;
  onChange: (tab: Tab) => void;
  visitCount: number;
  highTodayCount: number;
}

const TABS: { id: Tab; label: string; Icon: typeof Mic }[] = [
  { id: "record",  label: "Record",    Icon: Mic },
  { id: "log",     label: "Visit Log", Icon: ClipboardList },
  { id: "phc",     label: "PHC Brief", Icon: Building2 },
];

export function BottomNav({ active, onChange, visitCount, highTodayCount }: BottomNavProps) {
  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-30 bg-white border-t-2 border-slate-300 safe-bottom shadow-[0_-4px_12px_rgba(15,23,42,0.06)]"
      aria-label="Main navigation"
    >
      <div className="max-w-md mx-auto flex">
        {TABS.map(({ id, label, Icon }) => {
          const isActive = active === id;
          const badge = id === "log" ? visitCount : id === "phc" ? highTodayCount : 0;
          return (
            <button
              key={id}
              onClick={() => onChange(id)}
              aria-label={badge > 0 ? `${label} (${badge})` : label}
              aria-current={isActive ? "page" : undefined}
              className={`relative flex-1 flex flex-col items-center justify-center gap-1 py-2 transition-colors focus:outline-none focus:ring-2 focus:ring-teal-600 focus:ring-inset
                ${isActive
                  ? "text-teal-700 bg-teal-50/60"
                  : "text-slate-700 hover:text-slate-900 hover:bg-slate-50"}`}
              style={{ minHeight: 58 }}
            >
              {isActive && (
                <span
                  className="absolute left-1/2 -translate-x-1/2 top-0 w-12 h-1 bg-teal-700 rounded-b-full"
                  aria-hidden
                />
              )}
              <div className="relative">
                <Icon size={22} aria-hidden />
                {badge > 0 && (
                  <span
                    className={`absolute -top-1.5 -right-3 min-w-[18px] h-[18px] px-1 rounded-full text-[11px] font-bold flex items-center justify-center text-white ${
                      id === "phc" ? "bg-red-600" : "bg-teal-700"
                    }`}
                  >
                    {badge > 99 ? "99+" : badge}
                  </span>
                )}
              </div>
              <span className={`text-xs font-bold ${isActive ? "text-teal-800" : "text-slate-700"}`}>
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
