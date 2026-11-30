import { useEffect, useRef, type RefObject } from "react";

const SPEED_PX_PER_MS = 0.035;

export function wrap(value: number, width: number): number {
  return ((value % width) + width) % width;
}

export function useMarqueeMotion(
  trackRef: RefObject<HTMLDivElement | null>,
): {
  positionRef: RefObject<number>;
  widthRef: RefObject<number>;
} {
  const positionRef = useRef(0);
  const widthRef = useRef(0);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) {
      return;
    }
    const trackElement = track;
    const motionQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    let frame = 0;
    let last = performance.now();

    function step(now: number) {
      const delta = now - last;
      last = now;
      const width = trackElement.scrollWidth / 2;
      const motion = document.documentElement.dataset.motion;
      const reduced =
        motion === "reduced" || (motion !== "full" && motionQuery.matches);
      if (width > 0) {
        widthRef.current = width;
        if (!reduced) {
          positionRef.current = wrap(
            positionRef.current + delta * SPEED_PX_PER_MS,
            width,
          );
        }
        trackElement.style.transform = `translateX(${-positionRef.current}px)`;
      }
      frame = requestAnimationFrame(step);
    }

    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [trackRef]);

  return { positionRef, widthRef };
}
