import { useEffect } from "react";
import { useAppStore } from "../store";

const DARK_QUERY = "(prefers-color-scheme: dark)";

export function SettingsEffects() {
  const theme = useAppStore((state) => state.settings.theme);
  const accent = useAppStore((state) => state.settings.accent);
  const motion = useAppStore((state) => state.settings.motion);

  useEffect(() => {
    const media = window.matchMedia(DARK_QUERY);
    const apply = () => {
      document.documentElement.classList.toggle(
        "dark",
        theme === "dark" || (theme === "system" && media.matches),
      );
    };
    apply();
    if (theme !== "system") {
      return;
    }
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.accent = accent;
  }, [accent]);

  useEffect(() => {
    document.documentElement.dataset.motion = motion;
  }, [motion]);

  return null;
}
