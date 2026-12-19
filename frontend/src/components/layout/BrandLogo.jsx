import { Activity } from "lucide-react";

export default function BrandLogo({ compact = false }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="h-9 w-9 rounded-xl bg-primary text-white dark:text-slate-950 flex items-center justify-center shadow-sm shrink-0">
        <Activity className="h-5 w-5 stroke-[2.2]" />
      </div>
      {!compact && (
        <div className="leading-tight">
          <p className="text-base font-bold tracking-tight text-main">
            Medi<span className="text-primary">Queue</span>
          </p>
          <p className="text-[10px] font-medium text-muted tracking-wide uppercase">
            Hospital Flow
          </p>
        </div>
      )}
    </div>
  );
}
