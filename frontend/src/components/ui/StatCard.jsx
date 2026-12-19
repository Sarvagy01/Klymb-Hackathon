export default function StatCard({
  label,
  value,
  sublabel,
  icon: Icon,
  trend,
  accentClass = "bg-primary-soft text-primary",
  className = "",
}) {
  return (
    <div
      className={`bg-surface border border-subtle rounded-2xl p-5 shadow-card transition hover:border-primary/30 ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted uppercase tracking-wider">
            {label}
          </p>
          <p className="text-2xl font-bold text-main tracking-tight mt-1.5">
            {value}
          </p>
        </div>
        {Icon && (
          <div
            className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${accentClass}`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
      {(sublabel || trend) && (
        <div className="mt-3 flex items-center justify-between gap-2 text-xs">
          <span className="text-muted truncate">{sublabel}</span>
          {trend && (
            <span className="font-medium text-primary shrink-0">{trend}</span>
          )}
        </div>
      )}
    </div>
  );
}
