import { Link, NavLink } from "react-router-dom";
import { X, ShieldAlert } from "lucide-react";
import BrandLogo from "./BrandLogo";

export default function Sidebar({
  navItems = [],
  isOpen = false,
  onClose,
  footerSlot,
}) {
  const sidebarBody = (
    <div className="flex flex-col h-full bg-surface border-r border-subtle">
      <div className="h-16 px-5 flex items-center justify-between border-b border-subtle shrink-0">
        <BrandLogo />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation menu"
          className="lg:hidden rounded-lg p-1.5 text-muted hover:text-main hover:bg-surface-muted transition"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => onClose?.()}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                  isActive
                    ? "bg-primary-soft text-primary"
                    : "text-muted hover:text-main hover:bg-surface-muted"
                }`
              }
            >
              {Icon && <Icon className="h-4 w-4 shrink-0" />}
              <span className="truncate">{item.label}</span>
              {item.badge && (
                <span className="ml-auto rounded-full bg-primary/15 text-primary px-2 py-0.5 text-[10px] font-semibold">
                  {item.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-subtle space-y-2.5">
        <Link
          to="/emergency"
          onClick={() => onClose?.()}
          className="block rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-900/50 px-3 py-2.5 hover:border-rose-400 transition"
        >
          <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span className="text-xs font-semibold">Emergency Help (112)</span>
          </div>
          <p className="text-[11px] text-rose-700/80 dark:text-rose-200/75 mt-1 leading-snug">
            Find nearby hospitals • Not for medical diagnosis.
          </p>
        </Link>
        {footerSlot}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 lg:flex-col z-30">
        {sidebarBody}
      </aside>

      {/* Mobile slide-over drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative w-64 max-w-[80vw] h-full z-50 shadow-xl">
            {sidebarBody}
          </aside>
        </div>
      )}
    </>
  );
}
