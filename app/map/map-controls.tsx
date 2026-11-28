import { Map as MapIcon, Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/ui/dropdown-menu";
import type {
  ControlSide,
  MapControlName,
  MapControlSetting,
} from "../store-schema";
import { LocateControl } from "./locate-control";
import { MAP_TYPES, toMapType, type LatLng, type MapType } from "./types";

const SIDE_CLASS: Record<ControlSide, string> = {
  left: "left-[calc(1rem_+_env(safe-area-inset-left))]",
  right: "right-[calc(1rem_+_env(safe-area-inset-right))]",
};

const CONTROL_CLASS =
  "rounded-lg border border-border bg-card/95 p-1 shadow-panel backdrop-blur";

interface MapControlsProps {
  controls: Record<MapControlName, MapControlSetting>;
  mapType: MapType;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onMapTypeChange: (type: MapType) => void;
  onLocate: (position: LatLng) => void;
}

export function MapControls({
  controls,
  mapType,
  onZoomIn,
  onZoomOut,
  onMapTypeChange,
  onLocate,
}: MapControlsProps) {
  const sides: readonly ControlSide[] = ["left", "right"];

  return (
    <div
      data-testid="map-controls"
      role="group"
      aria-label="Map controls"
      className="pointer-events-none absolute inset-0 z-20"
    >
      {sides.map((side) => {
        const zoom = controls.zoom.visible && controls.zoom.side === side;
        const mapTypeControl =
          controls.mapType.visible && controls.mapType.side === side;
        const locate = side === "right";
        if (!zoom && !mapTypeControl && !locate) {
          return null;
        }
        return (
          <div
            key={side}
            data-testid={`map-controls-${side}`}
            data-side={side}
            className={cn(
              "pointer-events-auto absolute top-1/2 flex -translate-y-1/2 flex-col gap-2",
              SIDE_CLASS[side],
            )}
          >
            {zoom ? (
              <div
                data-testid="map-control-zoom"
                data-side={side}
                className={cn("flex flex-col gap-1", CONTROL_CLASS)}
              >
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-11"
                  aria-label="Zoom in"
                  onClick={onZoomIn}
                >
                  <Plus aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-11"
                  aria-label="Zoom out"
                  onClick={onZoomOut}
                >
                  <Minus aria-hidden="true" />
                </Button>
              </div>
            ) : null}
            {mapTypeControl ? (
              <div
                data-testid="map-control-map-type-shell"
                className={cn("flex", CONTROL_CLASS)}
              >
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      data-testid="map-control-map-type"
                      data-side={side}
                      className="size-11"
                      aria-label="Map type"
                    >
                      <MapIcon aria-hidden="true" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align={side === "left" ? "start" : "end"}
                    sideOffset={8}
                    className="w-40"
                  >
                    <DropdownMenuRadioGroup
                      value={mapType}
                      onValueChange={(value) =>
                        onMapTypeChange(toMapType(value))
                      }
                    >
                      {MAP_TYPES.map((option) => (
                        <DropdownMenuRadioItem
                          key={option.value}
                          value={option.value}
                          className="min-h-11"
                        >
                          {option.label}
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ) : null}
            {locate ? (
              <div className={cn("flex", CONTROL_CLASS)}>
                <LocateControl onLocated={onLocate} />
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
