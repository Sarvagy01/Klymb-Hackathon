import { Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import BrandLogo from "../components/layout/BrandLogo";
import ThemeSwitcher from "../components/layout/ThemeSwitcher";

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="min-h-screen bg-canvas text-main flex flex-col">
      <div className="h-16 px-4 sm:px-6 flex items-center justify-between">
        <Link to="/">
          <BrandLogo />
        </Link>
        <ThemeSwitcher />
      </div>

      <div className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md bg-surface border border-subtle rounded-2xl p-6 sm:p-8 shadow-card">
          {(title || subtitle) && (
            <div className="mb-6">
              {title && (
                <h1 className="text-xl font-bold text-main tracking-tight">
                  {title}
                </h1>
              )}
              {subtitle && (
                <p className="text-sm text-muted mt-1">{subtitle}</p>
              )}
            </div>
          )}
          {children}
          <div className="mt-6 pt-4 border-t border-subtle flex items-center gap-2 text-xs text-muted">
            <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
            <span>Protected by role-based access & hashed credentials.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
