import { useSyncExternalStore } from "react";

const WIDE_QUERY = "(min-width: 768px)";

function subscribe(onChange: () => void): () => void {
  const media = window.matchMedia(WIDE_QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function snapshot(): boolean {
  return window.matchMedia(WIDE_QUERY).matches;
}

export function useWideScreen(): boolean {
  return useSyncExternalStore(subscribe, snapshot, () => false);
}
