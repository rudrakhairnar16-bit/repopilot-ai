export const motionTokens = {
  duration: {
    instant: 0.1,
    fast: 0.18,
    normal: 0.32,
    slow: 0.52,
  },
  easing: {
    smooth: [0.22, 1, 0.36, 1] as const,
    sharp: [0.4, 0, 0.2, 1] as const,
  },
  distance: {
    xs: 4,
    sm: 8,
    md: 14,
    lg: 22,
  },
  scale: {
    subtle: 0.985,
    press: 0.965,
    pop: 1.015,
  },
  stagger: {
    fast: 0.045,
    normal: 0.06,
  },
};

export const springs = {
  snappy: { type: "spring" as const, stiffness: 380, damping: 32, mass: 0.85 },
  gentle: { type: "spring" as const, stiffness: 220, damping: 26, mass: 0.9 },
  glassPill: { type: "spring" as const, stiffness: 420, damping: 34, mass: 0.78 },
  instant: { type: "spring" as const, stiffness: 560, damping: 38 },
};

export const motionConfig = {
  isLowEnd(): boolean {
    return (
      typeof navigator !== "undefined" &&
      typeof navigator.hardwareConcurrency === "number" &&
      navigator.hardwareConcurrency <= 4
    );
  },
  prefersReduced(): boolean {
    return (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  },
  shouldAnimate({ essential = false } = {}): boolean {
    if (this.prefersReduced()) return false;
    if (!essential && this.isLowEnd()) return false;
    return true;
  },
};
