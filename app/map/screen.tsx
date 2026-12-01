import { useEffect, useRef } from "react";
import { track } from "../measurement/measurement";
import { MapCanvas } from "./map-canvas";
import { MapStatus } from "./map-status";
import { useStartView } from "./use-start-view";

export function MapScreen({
  code,
  embedded = false,
}: {
  code?: string;
  embedded?: boolean;
}) {
  const opened = useRef(false);
  const startView = useStartView(code);

  useEffect(() => {
    if (opened.current) {
      return;
    }
    opened.current = true;
    track("map_opened", embedded ? "embed" : "map");
  }, [embedded]);

  if (startView === null) {
    return (
      <main className="relative h-dvh w-full overflow-hidden">
        <h1 className="sr-only">Map</h1>
        <MapStatus ready={false} failure={null} />
      </main>
    );
  }
  return (
    <MapCanvas code={code} embedded={embedded} startView={startView} />
  );
}
