import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { mapsApiKey, type MapColorTheme } from "../config";
import type { AppCamera } from "../store-schema";
import { track, type MeasurementSurface } from "../measurement/measurement";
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
  surface: Extract<MeasurementSurface, "map" | "embed">;
}

export function useGoogleMap(input: UseGoogleMapInput): {
  adapter: GoogleMapAdapter | null;
  failure: MapFailureKind | null;
  retry: () => void;
} {
  const [adapter, setAdapter] = useState<GoogleMapAdapter | null>(null);
  const [failure, setFailure] = useState<MapFailureKind | null>(null);
  const [attempt, setAttempt] = useState(0);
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
      .then((mountedNow) => {
        if (disposed) {
          map.destroy();
          return;
        }
        if (!mountedNow) {
          map.destroy();
          return;
        }
        mounted = true;
        setAdapter(map);
        track("map_loaded", current.surface);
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
  }, [attempt, input.hostRef, input.mapId, input.mapTheme]);

  useEffect(() => {
    if (!adapter) {
      return;
    }
    adapter.setMapType(input.mapType);
    adapter.setGridVisible(input.gridVisible);
    adapter.setGridStrength(input.gridStrength);
  }, [adapter, input.mapType, input.gridVisible, input.gridStrength]);

  const retry = useCallback(() => {
    setAdapter(null);
    setFailure(null);
    setAttempt((value) => value + 1);
  }, []);

  return { adapter, failure, retry };
}
