import { useEffect, useState } from "react";
import type { MapColorTheme } from "../config";

function readTheme(): MapColorTheme {
  return typeof document !== "undefined" &&
    document.documentElement.classList.contains("dark")
    ? "dark"
    : "light";
}

export function useMapTheme(): MapColorTheme {
  const [theme, setTheme] = useState<MapColorTheme>(readTheme);

  useEffect(() => {
    const root = document.documentElement;
    const update = () => setTheme(readTheme());
    const observer = new MutationObserver(update);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    update();
    return () => observer.disconnect();
  }, []);

  return theme;
}
