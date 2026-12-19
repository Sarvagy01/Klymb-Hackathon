import { useId } from "react";

export default function Select({
  label,
  options = [],
  placeholder,
  error,
  hint,
  className = "",
  id,
  required = false,
  children,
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
      <select
        id={fieldId}
        required={required}
        className={`w-full h-10 rounded-lg border bg-surface px-3 text-sm text-main transition focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary disabled:opacity-60 disabled:cursor-not-allowed ${
          error
            ? "border-rose-400 focus:ring-rose-500/30 focus:border-rose-500"
            : "border-subtle"
        }`}
        aria-invalid={error ? "true" : "false"}
        {...props}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
        {children}
      </select>
      {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
      {!error && hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}
