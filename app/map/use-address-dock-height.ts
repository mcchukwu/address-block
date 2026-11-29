import { useEffect, useRef, type RefObject } from "react";

const ATTRIBUTION_GAP = 8;

/** Publishes the dock height so overlays above it can stay clear. */
export function useAddressDockHeight(): {
  mainRef: RefObject<HTMLElement | null>;
  dockRef: RefObject<HTMLElement | null>;
} {
  const mainRef = useRef<HTMLElement>(null);
  const dockRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const dock = dockRef.current;
    const main = mainRef.current;
    if (!dock || !main) {
      return;
    }
    const apply = () => {
      const rect = dock.getBoundingClientRect();
      const height = Math.ceil(rect.height);
      const bottomDocked = Math.abs(rect.bottom - window.innerHeight) <= 1;
      main.style.setProperty("--address-dock-height", `${height}px`);
      main.style.setProperty(
        "--map-attribution-offset",
        bottomDocked ? `${height + ATTRIBUTION_GAP}px` : "0px",
      );
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(dock);
    return () => {
      observer.disconnect();
      main.style.removeProperty("--address-dock-height");
      main.style.removeProperty("--map-attribution-offset");
    };
  }, []);

  return { mainRef, dockRef };
}
