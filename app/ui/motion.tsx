import { AnimatePresence, LazyMotion, MotionConfig, domAnimation, m } from "motion/react";
import { useSyncExternalStore, type ReactNode } from "react";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeToReducedMotion(onChange: () => void): () => void {
  const media = window.matchMedia(REDUCED_MOTION_QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function prefersReducedMotion(): boolean {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

export function useReducedMotionPreference(): boolean {
  return useSyncExternalStore(
    subscribeToReducedMotion,
    prefersReducedMotion,
    () => false,
  );
}

export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}

export function Presence({
  show,
  children,
}: {
  show: boolean;
  children: ReactNode;
}) {
  const reducedMotion = useReducedMotionPreference();

  return (
    <AnimatePresence initial={false}>
      {show ? (
        reducedMotion ? (
          <div data-presence-item>{children}</div>
        ) : (
          // Motion takes seconds; these mirror --motion-slow and --motion-ease-enter.
          <m.div
            data-presence-item
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
          >
            {children}
          </m.div>
        )
      ) : null}
    </AnimatePresence>
  );
}

