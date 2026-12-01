import { useEffect, useRef, useState, type RefObject } from "react";
import { mapsApiKey, type MapColorTheme } from "../config";
import type { AppCamera } from "../store-schema";
import { GoogleMapAdapter } from "./google-adapter";
import type { MapFailureKind, MapType } from "./types";

interface UseGoogleMapInput {
  hostRef: RefObject<HTMLDivElement | null>;
  camera: AppCamera;
  mapId: string;
  mapTheme: MapColorTheme;
  mapType: MapType;
  gridVisible: boolean;
  gridStrength: number;
  gridZoomThreshold: number;
}

export function useGoogleMap(input: UseGoogleMapInput): {
  adapter: GoogleMapAdapter | null;
  failure: MapFailureKind | null;
} {
  const [adapter, setAdapter] = useState<GoogleMapAdapter | null>(null);
  const [failure, setFailure] = useState<MapFailureKind | null>(null);
  const inputRef = useRef(input);
  inputRef.current = input;
  const cameraRef = useRef<AppCamera>(input.camera);

  useEffect(() => {
    const host = input.hostRef.current;
    if (!host) {
      return;
    }
    const current = inputRef.current;
    const map = new GoogleMapAdapter();
    map.setMapType(current.mapType);
    map.setGridVisible(current.gridVisible);
    map.setGridStrength(current.gridStrength);
    const controller = new AbortController();
    let disposed = false;
    let mounted = false;
    const offError = map.on("error", (error) => {
      if (!disposed) {
        setFailure(error.kind);
      }
    });
    const offIdle = map.on("idle", (viewport) => {
      cameraRef.current = viewport;
    });
    void map
      .mount(host, {
        center: cameraRef.current.center,
        zoom: cameraRef.current.zoom,
        mapId: current.mapId,
        apiKey: mapsApiKey,
        mapType: current.mapType,
        colorScheme: current.mapTheme,
        gridZoomThreshold: current.gridZoomThreshold,
        signal: controller.signal,
      })
      .then(() => {
        if (disposed) {
          map.destroy();
          return;
        }
        mounted = true;
        setAdapter(map);
      });
    return () => {
      disposed = true;
      controller.abort();
      offError();
      offIdle();
      if (mounted) {
        cameraRef.current = { center: map.getCenter(), zoom: map.getZoom() };
      }
      map.destroy();
      host.replaceChildren();
      setAdapter(null);
      setFailure(null);
    };
  }, [input.hostRef, input.mapId, input.mapTheme]);

  useEffect(() => {
    if (!adapter) {
      return;
    }
    adapter.setMapType(input.mapType);
    adapter.setGridVisible(input.gridVisible);
    adapter.setGridStrength(input.gridStrength);
  }, [adapter, input.mapType, input.gridVisible, input.gridStrength]);

  return { adapter, failure };
}
