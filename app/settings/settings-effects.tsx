import { useEffect } from "react";
import { useAppStore } from "../store";

const DARK_QUERY = "(prefers-color-scheme: dark)";

export function SettingsEffects() {
  const theme = useAppStore((state) => state.settings.theme);
  const motion = useAppStore((state) => state.settings.motion);

  useEffect(() => {
    const media = window.matchMedia(DARK_QUERY);
    const root = document.documentElement;
    const apply = () => {
      const dark =
        theme === "dark" || (theme === "system" && media.matches);
      root.classList.toggle("dark", dark);
      root.dataset.theme = theme;
    };
    apply();
    if (theme !== "system") {
      return;
    }
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.motion = motion;
  }, [motion]);

  return null;
}
