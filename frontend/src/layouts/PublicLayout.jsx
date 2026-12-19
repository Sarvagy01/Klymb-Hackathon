import { Link } from "react-router-dom";
import BrandLogo from "../components/layout/BrandLogo";
import ThemeSwitcher from "../components/layout/ThemeSwitcher";
import { getRoleHomePath, useAuth } from "../context/AuthContext";

export default function PublicLayout({ children }) {
  const { isAuthenticated, user } = useAuth();

  return (
    <div className="min-h-screen bg-canvas text-main flex flex-col">
      <header className="sticky top-0 z-20 h-16 bg-surface/90 backdrop-blur-md border-b border-subtle">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <Link to="/" className="focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded-lg">
            <BrandLogo />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-muted">
            <Link to="/" className="hover:text-main transition">
              Overview
            </Link>
            <Link to="/emergency" className="text-rose-600 dark:text-rose-400 hover:underline font-semibold transition">
              Emergency Help
            </Link>
            <Link to="/design-system" className="hover:text-main transition">
              UI Preview
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeSwitcher />
            {isAuthenticated && user ? (
              <Link
                to={getRoleHomePath(user.role)}
                className="inline-flex items-center justify-center h-9 px-3.5 rounded-lg bg-primary text-white dark:text-slate-950 text-xs sm:text-sm font-medium hover:bg-primary-hover transition"
              >
                Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center h-9 px-3 rounded-lg border border-subtle bg-surface text-main text-xs sm:text-sm font-medium hover:bg-surface-muted transition"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="hidden sm:inline-flex items-center justify-center h-9 px-3.5 rounded-lg bg-primary text-white dark:text-slate-950 text-xs sm:text-sm font-medium hover:bg-primary-hover transition"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-subtle bg-surface py-6 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted">
          <p>MediQueue — Smart Hospital Rush Management System</p>
          <p>Queue coordination & information tool — not medical diagnosis.</p>
        </div>
      </footer>
    </div>
  );
}
