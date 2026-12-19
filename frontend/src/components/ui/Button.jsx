import { Loader2 } from "lucide-react";

const VARIANT_CLASSES = {
  primary:
    "bg-primary text-white dark:text-slate-950 hover:bg-primary-hover shadow-sm focus-visible:ring-primary/40",
  secondary:
    "bg-surface-muted text-main hover:bg-slate-200 dark:hover:bg-slate-700/70 focus-visible:ring-slate-400/40",
  outline:
    "border border-subtle bg-surface text-main hover:bg-surface-muted focus-visible:ring-primary/30",
  ghost:
    "text-muted hover:text-main hover:bg-surface-muted focus-visible:ring-primary/30",
  danger:
    "bg-rose-600 text-white hover:bg-rose-700 dark:bg-rose-500 dark:hover:bg-rose-600 focus-visible:ring-rose-500/40",
};

const SIZE_CLASSES = {
  sm: "h-8 px-3 text-xs rounded-lg gap-1.5",
  md: "h-10 px-4 text-sm rounded-lg gap-2",
  lg: "h-11 px-5 text-sm rounded-xl gap-2",
  icon: "h-9 w-9 rounded-lg justify-center",
};

export default function Button({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  leftIcon: LeftIcon,
  rightIcon: RightIcon,
  className = "",
  type = "button",
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-medium transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary
      } ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      {...props}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin shrink-0" />
      ) : LeftIcon ? (
        <LeftIcon className="h-4 w-4 shrink-0" />
      ) : null}
      {children}
      {!loading && RightIcon ? <RightIcon className="h-4 w-4 shrink-0" /> : null}
    </button>
  );
}
