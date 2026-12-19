import { AlertTriangle, RefreshCw } from "lucide-react";
import Button from "./Button";

export default function ErrorState({
  title = "Unable to load data",
  message = "Something went wrong while communicating with the server.",
  onRetry,
  className = "",
}) {
  return (
    <div
      className={`rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/20 p-6 flex flex-col items-center text-center ${className}`}
    >
      <div className="h-11 w-11 rounded-xl bg-rose-100 dark:bg-rose-900/40 text-rose-600 dark:text-rose-400 flex items-center justify-center mb-3">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <h4 className="text-sm font-semibold text-rose-800 dark:text-rose-300">
        {title}
      </h4>
      <p className="text-xs text-rose-700/90 dark:text-rose-200/80 mt-1 max-w-md leading-relaxed">
        {message}
      </p>
      {onRetry && (
        <Button
          variant="outline"
          size="sm"
          leftIcon={RefreshCw}
          onClick={onRetry}
          className="mt-4"
        >
          Try Again
        </Button>
      )}
    </div>
  );
}
