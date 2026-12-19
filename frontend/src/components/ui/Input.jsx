import { useId } from "react";

export default function Input({
  label,
  error,
  hint,
  icon: Icon,
  className = "",
  inputClassName = "",
  id,
  required = false,
  ...props
}) {
  const generatedId = useId();
  const fieldId = id || generatedId;

  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label
          htmlFor={fieldId}
          className="block text-sm font-medium text-main"
        >
          {label}
          {required && <span className="text-rose-500 ml-0.5">*</span>}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <Icon className="h-4 w-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        )}
        <input
          id={fieldId}
          required={required}
          className={`w-full h-10 rounded-lg border bg-surface px-3 text-sm text-main placeholder:text-muted/80 transition focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary disabled:opacity-60 disabled:cursor-not-allowed ${
            Icon ? "pl-9" : ""
          } ${
            error
              ? "border-rose-400 focus:ring-rose-500/30 focus:border-rose-500"
              : "border-subtle"
          } ${inputClassName}`}
          aria-invalid={error ? "true" : "false"}
          {...props}
        />
      </div>
      {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
      {!error && hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}
