import { useState } from "react";
import { LocateFixed } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/ui/dialog";
import {
  LOCATE_ACTION,
  LOCATE_COPY,
  accuracyQuality,
  accuracyText,
  permissionFor,
  positionFor,
  type AccuracyQuality,
  type LocateState,
} from "./locate";
import { CONTROL_HOVER } from "./control-style";
import type { LatLng } from "./types";

type ViewState = "idle" | "locating" | LocateState;

const ACCURACY_TONE: Record<AccuracyQuality, string> = {
  close: "text-success",
  approximate: "text-warning",
  wide: "text-destructive",
};

interface LocateControlProps {
  onLocated: (position: LatLng, accuracy: number) => void;
}

export function LocateControl({ onLocated }: LocateControlProps) {
  const [state, setState] = useState<ViewState>("idle");
  const [accuracy, setAccuracy] = useState<number | null>(null);

  async function request(): Promise<void> {
    const geolocation = navigator.geolocation;
    if (!geolocation) {
      setState("unavailable");
      return;
    }
    setState("locating");
    setAccuracy(null);
    const outcome = await positionFor((success, error, options) =>
      geolocation.getCurrentPosition(success, error, options),
    );
    if (outcome.kind === "position") {
      onLocated(outcome.position, outcome.accuracy);
      setAccuracy(outcome.accuracy);
      setState("granted");
      return;
    }
    setState(outcome.kind);
  }

  async function begin(): Promise<void> {
    const geolocation = navigator.geolocation;
    if (!geolocation) {
      setState("unavailable");
      return;
    }
    const permissions = navigator.permissions;
    const permission = await permissionFor(
      true,
      permissions ? () => permissions.query({ name: "geolocation" }) : null,
    );
    if (permission === "granted") {
      await request();
      return;
    }
    setState(permission);
  }

  function act(): void {
    if (state === "prompt") {
      void request();
    } else if (state === "denied" || state === "timeout") {
      void begin();
    } else {
      setAccuracy(null);
      setState("idle");
    }
  }

  const open = state !== "idle";
  const copy =
    state === "idle"
      ? ""
      : state === "locating"
        ? "Finding your location."
        : LOCATE_COPY[state];
  const accuracyNote =
    state === "granted" && accuracy !== null ? accuracyText(accuracy) : null;
  const quality = accuracy !== null ? accuracyQuality(accuracy) : null;
  const action =
    state === "idle" || state === "locating" ? null : LOCATE_ACTION[state];

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className={`size-11 ${CONTROL_HOVER}`}
        aria-label="Locate me"
        data-testid="map-control-locate"
        onClick={() => void begin()}
      >
        <LocateFixed aria-hidden="true" />
      </Button>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next) {
            setAccuracy(null);
            setState("idle");
          }
        }}
      >
        <DialogContent data-testid="locate-dialog">
          <DialogHeader>
            <DialogTitle>Locate</DialogTitle>
            <DialogDescription data-testid="locate-copy">
              {copy}
            </DialogDescription>
            {quality && accuracyNote ? (
              <p
                data-testid="locate-accuracy"
                data-quality={quality}
                className={cn(
                  "m-0 text-sm",
                  ACCURACY_TONE[quality],
                  quality === "wide" &&
                    "rounded-md bg-destructive/10 px-2 py-1 ring-1 ring-destructive/30",
                )}
              >
                {accuracyNote}
              </p>
            ) : null}
          </DialogHeader>
          {action ? (
            <DialogFooter>
              <Button
                type="button"
                className="min-h-11"
                data-testid="locate-action"
                onClick={act}
              >
                {action}
              </Button>
            </DialogFooter>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
