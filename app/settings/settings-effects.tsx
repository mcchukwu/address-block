import { useEffect } from "react";
import { useAppStore } from "../store";

const DARK_QUERY = "(prefers-color-scheme: dark)";

export function SettingsEffects() {
  const motion = useAppStore((state) => state.settings.motion);

  useEffect(() => {
    const media = window.matchMedia(DARK_QUERY);
    const apply = () => {
      document.documentElement.classList.toggle("dark", media.matches);
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.motion = motion;
  }, [motion]);

  return null;
}
