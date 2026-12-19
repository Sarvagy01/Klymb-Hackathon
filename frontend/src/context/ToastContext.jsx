import { createContext, useCallback, useContext, useState } from "react";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";

const ToastContext = createContext(null);

const TOAST_STYLES = {
  success: {
    icon: CheckCircle2,
    classes:
      "border-emerald-200 dark:border-emerald-800/70 bg-surface text-main",
    iconColor: "text-emerald-600 dark:text-emerald-400",
  },
  error: {
    icon: AlertTriangle,
    classes: "border-rose-200 dark:border-rose-800/70 bg-surface text-main",
    iconColor: "text-rose-600 dark:text-rose-400",
  },
  warning: {
    icon: AlertTriangle,
    classes: "border-amber-200 dark:border-amber-800/70 bg-surface text-main",
    iconColor: "text-amber-600 dark:text-amber-400",
  },
  info: {
    icon: Info,
    classes: "border-subtle bg-surface text-main",
    iconColor: "text-primary",
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    ({ title, message, type = "info", duration = 4000 }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, title, message, type }]);
      if (duration > 0) {
        setTimeout(() => dismissToast(id), duration);
      }
      return id;
    },
    [dismissToast]
  );

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2.5 w-full max-w-sm pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((toast) => {
          const meta = TOAST_STYLES[toast.type] || TOAST_STYLES.info;
          const Icon = meta.icon;
          return (
            <div
              key={toast.id}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-lg transition-all ${meta.classes}`}
            >
              <Icon className={`h-5 w-5 shrink-0 mt-0.5 ${meta.iconColor}`} />
              <div className="min-w-0 flex-1">
                {toast.title && (
                  <p className="text-sm font-semibold text-main leading-tight">
                    {toast.title}
                  </p>
                )}
                {toast.message && (
                  <p className="text-xs text-muted mt-1 leading-relaxed">
                    {toast.message}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Close notification"
                className="rounded-md p-1 text-muted hover:text-main hover:bg-surface-muted transition"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used inside a ToastProvider");
  }
  return ctx;
}
