import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  LayoutDashboard,
  FolderSearch,
  GitBranch,
  ShieldAlert,
  FlaskConical,
  FileBarChart2,
  Menu,
  X,
  Play,
  Loader2,
  Database,
} from "lucide-react";
import { cn } from "../lib/utils";
import { springs, motionTokens } from "../lib/motion-tokens";
import { useRepoPilot } from "../context/RepoPilotContext";
import { Button, StatusDot, ToastViewport } from "./ui";

export const NAV_ITEMS = [
  { key: "overview", path: "/overview", label: "Overview", icon: LayoutDashboard },
  { key: "analyze", path: "/analyze", label: "Analyze", icon: FolderSearch },
  { key: "impact", path: "/impact", label: "Impact graph", icon: GitBranch },
  { key: "risk", path: "/risk", label: "Risk intelligence", icon: ShieldAlert },
  { key: "tests", path: "/tests", label: "Test planner", icon: FlaskConical },
  { key: "reports", path: "/reports", label: "Reports", icon: FileBarChart2 },
] as const;

function BrandMark() {
  return (
    <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-gradient-to-br from-sky-400/25 via-blue-500/15 to-emerald-400/20 shadow-[0_1px_0_0_rgba(255,255,255,0.28)_inset,0_8px_20px_-8px_rgba(56,189,248,0.5)]">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="7" cy="7" r="2.75" fill="#60A5FA" />
        <circle cx="17" cy="7" r="2.75" stroke="#E2E8F0" strokeWidth="1.75" />
        <circle cx="12" cy="17.25" r="3" fill="#34D399" />
        <path d="M8.3 9.4L10.7 14.5" stroke="#60A5FA" strokeWidth="1.75" strokeLinecap="round" />
        <path d="M15.7 9.4L13.3 14.5" stroke="rgba(226,232,240,0.8)" strokeWidth="1.75" strokeLinecap="round" />
      </svg>
    </div>
  );
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const location = useLocation();
  const { analysis, sourceLabel, changedModule, backendOnline, modules, runLoadSample, loading } =
    useRepoPilot();

  const isActive = (path: string, key: string) =>
    location.pathname === path || (key === "overview" && location.pathname === "/");

  return (
    <div className="flex h-full min-h-0 flex-col p-4 overflow-y-auto">
      <Link
        to="/overview"
        onClick={onNavigate}
        className="flex items-center gap-3 px-2 py-2 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
      >
        <BrandMark />
        <div className="min-w-0">
          <div className="text-[15px] font-semibold tracking-[-0.015em] text-white leading-tight truncate">
            RepoPilot AI
          </div>
          <div className="text-[11px] text-slate-400 leading-tight mt-0.5 truncate">
            Change-risk studio
          </div>
        </div>
      </Link>

      <nav aria-label="Primary navigation" className="mt-6 flex flex-col gap-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path, item.key);
          return (
            <Link
              key={item.key}
              to={item.path}
              onClick={onNavigate}
              className={cn(
                "relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70",
                active ? "text-white" : "text-slate-400 hover:text-slate-100 hover:bg-white/[0.04]",
              )}
            >
              {active && (
                <motion.span
                  layoutId="sidebar-active-glass"
                  transition={springs.glassPill}
                  className="absolute inset-0 -z-10 rounded-xl liquid-pill"
                />
              )}
              <Icon
                size={16}
                strokeWidth={1.75}
                className={cn("shrink-0", active ? "text-sky-300" : "text-slate-400")}
              />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto pt-4 space-y-3">
        <div className="liquid-glass-subtle rounded-2xl p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
              <Database size={13} strokeWidth={1.75} className="text-slate-400" />
              Active workspace
            </span>
            <StatusDot
              tone={
                backendOnline === true
                  ? "emerald"
                  : backendOnline === false
                  ? "rose"
                  : "amber"
              }
              live={backendOnline === true}
            />
          </div>

          {analysis ? (
            <div className="space-y-1.5">
              <div className="font-mono text-xs text-white truncate" title={sourceLabel}>
                {sourceLabel || "Repository"}
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
                <span>{modules.length} modules</span>
                <span>{analysis.graph?.edges?.length ?? 0} edges</span>
              </div>
              {changedModule && (
                <div className="pt-1.5 border-t border-white/[0.07] text-[11px] text-slate-400 flex items-center justify-between gap-2">
                  <span className="shrink-0">Focus</span>
                  <span className="font-mono text-sky-300 truncate">{changedModule}</span>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-[11px] text-slate-400 leading-relaxed">
                No repository loaded yet.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => void runLoadSample()}
                disabled={loading.analyze}
              >
                {loading.analyze ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <Play size={12} strokeWidth={2} />
                )}
                Load sample
              </Button>
            </div>
          )}
        </div>

        <div className="px-2 flex items-center justify-between text-[11px] text-slate-400">
          <span>
            {backendOnline === true
              ? "AST engine online"
              : backendOnline === false
              ? "Backend offline"
              : "Connecting..."}
          </span>
          <span className="font-mono text-[10.5px] text-slate-500">v0.1</span>
        </div>
      </div>
    </div>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const {
    sourceLabel,
    changedModule,
    runLoadSample,
    loading,
    toasts,
    dismissToast,
  } = useRepoPilot();

  const currentNav =
    NAV_ITEMS.find(
      (n) =>
        location.pathname === n.path ||
        (n.key === "overview" && location.pathname === "/"),
    ) ?? NAV_ITEMS[0];

  return (
    <div className="relative min-h-screen flex text-slate-100">
      {/* Optical atmospheric backdrop */}
      <div className="optical-canvas" aria-hidden="true">
        <div className="optical-orb optical-orb-1" />
        <div className="optical-orb optical-orb-2" />
        <div className="optical-orb optical-orb-3" />
      </div>

      {/* Desktop floating glass sidebar */}
      <aside className="hidden lg:flex lg:w-[264px] shrink-0 p-4 pr-0 sticky top-0 h-screen z-20">
        <div className="liquid-glass-elevated w-full rounded-[24px] overflow-hidden flex flex-col">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile slide-over glass navigation */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              key="mobile-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: motionTokens.duration.fast }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
            />
            <motion.aside
              key="mobile-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Navigation menu"
              initial={{ x: -280, opacity: 0.6 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -280, opacity: 0.4 }}
              transition={springs.gentle}
              className="fixed inset-y-3 left-3 z-50 w-[264px] max-h-[calc(100dvh-24px)] flex flex-col liquid-glass-elevated rounded-[24px] overflow-hidden lg:hidden"
            >
              <button
                type="button"
                aria-label="Close navigation"
                onClick={() => setMobileOpen(false)}
                className="absolute top-4 right-4 z-10 flex h-8 w-8 items-center justify-center rounded-xl text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              >
                <X size={16} strokeWidth={1.75} />
              </button>
              <SidebarContent onNavigate={() => setMobileOpen(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main content region */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col">
        {/* Slim floating command topbar */}
        <header className="sticky top-0 z-20 px-4 pt-4 lg:px-6">
          <div className="liquid-glass rounded-2xl px-4 h-14 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                aria-label="Open navigation"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              >
                <Menu size={18} strokeWidth={1.75} />
              </button>
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-sm font-medium text-white truncate">
                  {currentNav.label}
                </span>
                {sourceLabel && (
                  <>
                    <span className="hidden sm:inline text-slate-500">/</span>
                    <span className="hidden sm:inline font-mono text-xs text-slate-300 truncate max-w-[180px]">
                      {sourceLabel}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {changedModule && (
                <Link
                  to="/impact"
                  className="hidden md:inline-flex items-center gap-2 rounded-full border border-sky-400/25 bg-sky-500/12 px-3 py-1 text-xs text-sky-200 hover:bg-sky-500/20 transition-colors"
                >
                  <StatusDot tone="blue" />
                  <span className="font-mono">{changedModule}</span>
                </Link>
              )}
              <Button
                variant="outline"
                size="sm"
                aria-label="Load sample repository"
                onClick={() => void runLoadSample()}
                disabled={loading.analyze}
              >
                {loading.analyze ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <Play size={12} strokeWidth={2} />
                )}
                <span className="hidden sm:inline">Load sample</span>
              </Button>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 lg:px-6 lg:py-7 w-full max-w-[1480px] mx-auto">
          {children}
        </main>
      </div>

      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
