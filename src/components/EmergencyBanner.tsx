import { Phone, Siren } from "lucide-react";

interface EmergencyBannerProps {
  name: string;
}

export function EmergencyBanner({ name }: EmergencyBannerProps) {
  return (
    <div
      className="emergency-pulse mb-4 rounded-xl bg-red-600 text-white px-4 py-3.5 flex items-center justify-between gap-3 shadow-lg border-2 border-red-400"
      role="alert"
      aria-live="assertive"
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <Siren size={24} className="flex-shrink-0 mt-0.5 text-red-100" aria-hidden />
        <div className="min-w-0">
          <p className="font-extrabold text-base leading-tight tracking-wide">EMERGENCY: HIGH RISK</p>
          <p className="text-sm font-medium text-red-50 mt-0.5 truncate">{name} needs immediate referral</p>
        </div>
      </div>
      <a
        href="tel:108"
        className="flex-shrink-0 flex items-center gap-1.5 bg-white text-red-700 font-extrabold px-4 py-2.5 rounded-full shadow-md hover:bg-red-50 transition-colors focus:outline-none focus:ring-2 focus:ring-white active:scale-95"
        aria-label="Call 108 Ambulance"
        style={{ minHeight: 48, minWidth: 88 }}
      >
        <Phone size={18} aria-hidden />
        <span>108</span>
      </a>
    </div>
  );
}
