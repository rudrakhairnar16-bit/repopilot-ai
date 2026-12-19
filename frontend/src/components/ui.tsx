import { type ComponentPropsWithoutRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, CheckCircle2, AlertCircle, Info } from "lucide-react";
import { cn } from "../lib/utils";
import { motionTokens, springs } from "../lib/motion-tokens";
import type { ToastItem } from "../context/RepoPilotContext";

export interface ButtonProps extends Omit<ComponentPropsWithoutRef<"button">, "onAnimationStart" | "onDrag" | "onDragStart" | "onDragEnd"> {
  variant?: "default" | "primary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg" | "icon";
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  disabled,
  children,
  ...rest
}: ButtonProps) {
  const sizes: Record<string, string> = {
    sm: "h-8 px-3 text-xs rounded-xl gap-1.5",
    md: "h-10 px-4 text-sm rounded-xl gap-2",
    lg: "h-11 px-5 text-sm rounded-2xl gap-2",
    icon: "h-9 w-9 rounded-xl",
  };

  const variants: Record<string, string> = {
    default:
      "bg-white/95 text-slate-950 hover:bg-white shadow-[0_6px_20px_-6px_rgba(255,255,255,0.28),0_1px_0_0_rgba(255,255,255,0.9)_inset]",
    primary:
      "bg-gradient-to-b from-sky-400 to-blue-600 text-white border border-sky-300/40 shadow-[0_10px_28px_-10px_rgba(59,130,246,0.75),0_1px_0_0_rgba(255,255,255,0.35)_inset] hover:from-sky-300 hover:to-blue-500",
    outline:
      "liquid-pill text-slate-100 hover:bg-white/14 hover:border-white/25",
    ghost:
      "text-slate-300 hover:text-white hover:bg-white/8 border border-transparent",
    danger:
      "bg-rose-500/20 text-rose-200 border border-rose-400/35 hover:bg-rose-500/30 shadow-[0_1px_0_0_rgba(255,255,255,0.1)_inset]",
  };

  return (
    <motion.button
      whileHover={disabled ? undefined : { scale: motionTokens.scale.pop }}
      whileTap={disabled ? undefined : { scale: motionTokens.scale.press }}
      transition={springs.snappy}
      disabled={disabled}
      className={cn(
        "inline-flex items-center justify-center font-medium select-none cursor-pointer transition-[background-color,border-color,color,box-shadow,opacity] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#060a14] disabled:pointer-events-none disabled:opacity-45",
        sizes[size],
        variants[variant],
        className,
      )}
      {...rest}
    >
      {children}
    </motion.button>
  );
}

export function Card({
  className,
  elevated = false,
  children,
}: {
  className?: string;
  elevated?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        elevated ? "liquid-glass-elevated" : "liquid-glass",
        "rounded-2xl overflow-hidden",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("flex flex-col gap-1 px-6 pt-5 pb-3", className)}>
      {children}
    </div>
  );
}

export function CardTitle({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <h3
      className={cn(
        "text-[15px] font-semibold tracking-[-0.01em] text-slate-50 leading-snug",
        className,
      )}
    >
      {children}
    </h3>
  );
}

export function CardDescription({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <p className={cn("text-xs text-slate-400 leading-relaxed", className)}>
      {children}
    </p>
  );
}

export function CardContent({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={cn("px-6 pb-6", className)}>{children}</div>;
}

export function Badge({
  className,
  variant = "neutral",
  children,
}: {
  className?: string;
  variant?: "neutral" | "blue" | "rose" | "amber" | "emerald" | "outline";
  children: React.ReactNode;
}) {
  const variants: Record<string, string> = {
    neutral: "bg-white/8 text-slate-200 border-white/14",
    blue: "bg-sky-500/16 text-sky-200 border-sky-400/32",
    rose: "bg-rose-500/16 text-rose-200 border-rose-400/32",
    amber: "bg-amber-500/16 text-amber-200 border-amber-400/32",
    emerald: "bg-emerald-500/16 text-emerald-200 border-emerald-400/32",
    outline: "bg-transparent text-slate-300 border-white/18",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap tabular-nums",
        variants[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function StatusDot({
  tone = "neutral",
  live = false,
  className,
}: {
  tone?: "blue" | "rose" | "amber" | "emerald" | "neutral";
  live?: boolean;
  className?: string;
}) {
  const colors: Record<string, string> = {
    blue: "bg-sky-400",
    rose: "bg-rose-400",
    amber: "bg-amber-400",
    emerald: "bg-emerald-400",
    neutral: "bg-slate-400",
  };
  return (
    <span className={cn("relative inline-flex h-2 w-2 shrink-0", className)}>
      {live && (
        <span
          className={cn(
            "absolute inline-flex h-full w-full animate-ping rounded-full opacity-55",
            colors[tone],
          )}
        />
      )}
      <span
        className={cn("relative inline-flex h-2 w-2 rounded-full", colors[tone])}
      />
    </span>
  );
}

export function Input(props: ComponentPropsWithoutRef<"input">) {
  return (
    <input
      {...props}
      className={cn(
        "liquid-glass-input flex h-10 w-full rounded-xl px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 disabled:cursor-not-allowed disabled:opacity-50",
        props.className,
      )}
    />
  );
}

export function Label({
  className,
  htmlFor,
  children,
}: {
  className?: string;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className={cn("block text-xs font-medium text-slate-300", className)}
    >
      {children}
    </label>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  layoutId,
  className,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  layoutId: string;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={cn(
        "relative inline-flex w-full rounded-2xl bg-slate-950/55 p-1 border border-white/10 shadow-[inset_0_1px_2px_rgba(0,0,0,0.45)]",
        className,
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              "relative z-10 flex-1 rounded-xl px-3 py-2 text-xs font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70",
              active ? "text-white" : "text-slate-400 hover:text-slate-200",
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={springs.glassPill}
                className="absolute inset-0 -z-10 rounded-xl liquid-pill"
              />
            )}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function ToastViewport({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}) {
  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
    >
      <AnimatePresence mode="sync">
        {toasts.map((t) => {
          const Icon =
            t.tone === "success"
              ? CheckCircle2
              : t.tone === "error"
              ? AlertCircle
              : Info;
          const iconTone =
            t.tone === "success"
              ? "text-emerald-400"
              : t.tone === "error"
              ? "text-rose-400"
              : "text-sky-400";
          return (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: motionTokens.distance.md, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: motionTokens.distance.xs, scale: 0.96 }}
              transition={springs.snappy}
              className="pointer-events-auto liquid-glass-elevated flex items-start gap-3 rounded-2xl px-4 py-3 text-xs text-slate-100"
            >
              <Icon size={16} strokeWidth={1.75} className={cn("mt-0.5 shrink-0", iconTone)} />
              <span className="flex-1 leading-relaxed">{t.message}</span>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => onDismiss(t.id)}
                className="text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X size={14} strokeWidth={1.75} />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "rounded-xl bg-white/[0.06] animate-pulse",
        className,
      )}
    />
  );
}
