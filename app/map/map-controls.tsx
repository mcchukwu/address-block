import type { ReactNode } from "react";
import { Check, Map as MapIcon, Minus, Plus, Satellite } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/ui/button";
import type {
  MapControlName,
  MapControlSetting,
} from "../store-schema";
import { ActionSheet, ActionSheetButton, SHEET_ITEM } from "./action-sheet";
import { CONTROL_HOVER } from "./control-style";
import { LocateControl } from "./locate-control";
import { MAP_TYPES, type LatLng, type MapType } from "./types";

const CONTROL_CLASS =
  "pointer-events-auto flex w-[3.25rem] flex-col items-center gap-1 rounded-lg border border-border bg-card p-1 shadow-panel";

interface MapControlsProps {
  controls: Record<MapControlName, MapControlSetting>;
  mapType: MapType;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onMapTypeChange: (type: MapType) => void;
  onLocate: (position: LatLng, accuracy: number) => void;
  showCheckSpot: boolean;
  checkingSpot: boolean;
  onCheckSpot: () => void;
  indicator?: ReactNode;
}

export function MapControls({
  controls,
  mapType,
  onZoomIn,
  onZoomOut,
  onMapTypeChange,
  onLocate,
  showCheckSpot,
  checkingSpot,
  onCheckSpot,
  indicator,
}: MapControlsProps) {
  const hasControls =
    Boolean(indicator) ||
    controls.zoom.visible ||
    controls.mapType.visible ||
    controls.locate.visible ||
    (showCheckSpot && controls.checkSpot.visible);

  if (!hasControls) {
    return null;
  }

  return (
    <div
      data-testid="map-controls"
      role="group"
      aria-label="Map controls"
      className={cn(
        "absolute right-[calc(1rem_+_env(safe-area-inset-right))] bottom-[calc(var(--address-dock-height,9rem)_+_3rem_+_env(safe-area-inset-bottom))] z-20 lg:bottom-[calc(3rem_+_env(safe-area-inset-bottom))]",
        CONTROL_CLASS,
      )}
    >
      {indicator ? (
        <div className="flex items-center justify-center">{indicator}</div>
      ) : null}

      {controls.zoom.visible ? (
        <div
          data-testid="map-control-zoom"
          data-side={controls.zoom.side}
          className="flex flex-col items-center gap-1"
        >
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className={cn("size-11", CONTROL_HOVER)}
            aria-label="Zoom in"
            onClick={onZoomIn}
          >
            <Plus aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className={cn("size-11", CONTROL_HOVER)}
            aria-label="Zoom out"
            onClick={onZoomOut}
          >
            <Minus aria-hidden="true" />
          </Button>
        </div>
      ) : null}

      {controls.mapType.visible ? (
        <div
          data-testid="map-control-map-type-shell"
          data-side={controls.mapType.side}
          className="flex"
        >
          <ActionSheet
            title="Map type"
            description="Choose how the map is drawn."
            trigger={
              <Button
                type="button"
                variant="ghost"
                size="icon"
                data-testid="map-control-map-type"
                data-side={controls.mapType.side}
                className={cn("size-11", CONTROL_HOVER)}
                aria-label="Map type"
              >
                <MapIcon aria-hidden="true" />
              </Button>
            }
          >
            {(close) =>
              MAP_TYPES.map((option) => (
                <ActionSheetButton
                  key={option.value}
                  aria-pressed={option.value === mapType}
                  className={cn(SHEET_ITEM, "justify-between")}
                  onClick={() => {
                    onMapTypeChange(option.value);
                    close();
                  }}
                >
                  {option.label}
                  {option.value === mapType ? (
                    <Check aria-hidden="true" />
                  ) : null}
                </ActionSheetButton>
              ))
            }
          </ActionSheet>
        </div>
      ) : null}

      {showCheckSpot && controls.checkSpot.visible ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          data-testid="map-control-check-spot"
          aria-label="Check spot"
          aria-pressed={checkingSpot}
          className={cn(
            "size-11",
            CONTROL_HOVER,
            checkingSpot && "bg-hover text-foreground",
          )}
          onClick={onCheckSpot}
        >
          <Satellite aria-hidden="true" />
        </Button>
      ) : null}

      {controls.locate.visible ? (
        <LocateControl onLocated={onLocate} />
      ) : null}
    </div>
  );
}
