import { useEffect, useRef } from "react";
import { useSearchParams } from "react-router";
import {
  parseEmbedOrigin,
  pickerMessageFor,
} from "../embed/picker-message";
import { MapScreen } from "../map/screen";
import { track } from "../measurement/measurement";
import { useAppStore } from "../store";

export default function EmbedRoute() {
  const [params] = useSearchParams();
  const origin = parseEmbedOrigin(params.get("origin"));
  const selectedCell = useAppStore((state) => state.selectedCell);
  const used = useRef(false);

  useEffect(() => {
    if (used.current) {
      return;
    }
    used.current = true;
    track("embed_used", "embed");
  }, []);

  useEffect(() => {
    if (origin === null || selectedCell === null) {
      return;
    }
    window.parent.postMessage(pickerMessageFor(selectedCell), origin);
  }, [origin, selectedCell]);

  return <MapScreen embedded />;
}
