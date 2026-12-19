import { PhoneCall, ShieldAlert } from "lucide-react";
import { EMERGENCY_HELPLINE_MESSAGE } from "../../utils/constants";

export default function SafetyBanner112({ compact = false }) {
  return (
    <div
      role="alert"
      className={`rounded-2xl border border-rose-300 dark:border-rose-900/70 bg-rose-50 dark:bg-rose-950/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
        compact ? "p-3.5" : "p-4 sm:p-5"
      }`}
    >
      <div className="flex items-start gap-3">
        <div className="h-9 w-9 rounded-xl bg-rose-100 dark:bg-rose-900/60 text-rose-600 dark:text-rose-300 flex items-center justify-center shrink-0">
          <ShieldAlert className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-bold text-rose-800 dark:text-rose-200">
            Immediate Emergency? Call 112
          </p>
          <p className="text-xs text-rose-700 dark:text-rose-200/85 mt-0.5 leading-relaxed">
            {EMERGENCY_HELPLINE_MESSAGE}
          </p>
        </div>
      </div>

      <a
        href="tel:112"
        className="inline-flex items-center justify-center gap-2 shrink-0 h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold shadow-sm transition"
      >
        <PhoneCall className="h-4 w-4" />
        Dial 112
      </a>
    </div>
  );
}
