import { useReducedMotion } from "motion/react";
import { motionTokens } from "../lib/motion-tokens";

export function useSafeMotion(distance: number = motionTokens.distance.sm) {
  const reduce = useReducedMotion();
  return {
    reduce: Boolean(reduce),
    page: {
      initial: { opacity: 0, y: reduce ? 0 : distance },
      animate: { opacity: 1, y: 0 },
      exit: { opacity: 0, y: reduce ? 0 : -motionTokens.distance.xs },
    },
    item: {
      hidden: { opacity: 0, y: reduce ? 0 : distance },
      visible: { opacity: 1, y: 0 },
    },
  };
}
