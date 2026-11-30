import { useEffect } from "react";
import { useSearchParams } from "react-router";
import {
  parseEmbedOrigin,
  pickerMessageFor,
} from "../embed/picker-message";
import { MapScreen } from "../map/screen";
import { MapsScript } from "../map/maps-script";
import { useAppStore } from "../store";

export default function EmbedRoute() {
  const [params] = useSearchParams();
  const origin = parseEmbedOrigin(params.get("origin"));
  const selectedCell = useAppStore((state) => state.selectedCell);

  useEffect(() => {
    if (origin === null || selectedCell === null) {
      return;
    }
    window.parent.postMessage(pickerMessageFor(selectedCell), origin);
  }, [origin, selectedCell]);

  return (
    <>
      <MapsScript />
      <MapScreen embedded />
    </>
  );
}
