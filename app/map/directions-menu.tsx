import { Navigation } from "lucide-react";
import { Button } from "@/ui/button";
import { ActionSheet, SHEET_ITEM } from "./action-sheet";
import {
  DIRECTIONS_LABELS,
  directionsHref,
  directionsOrder,
} from "./directions";
import type { LatLng } from "./types";

interface DirectionsMenuProps {
  point: LatLng;
}

export function DirectionsMenu({ point }: DirectionsMenuProps) {
  const order = directionsOrder(navigator.userAgent);

  return (
    <ActionSheet
      title="Directions"
      description="Open this cell in a maps app."
      trigger={
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="min-h-11 w-full gap-2 px-0"
          aria-label="Directions"
          data-testid="directions-action"
        >
          <Navigation aria-hidden="true" />
        </Button>
      }
    >
      {(close) =>
        order.map((provider) => (
          <Button
            key={provider}
            asChild
            variant="ghost"
            className={SHEET_ITEM}
          >
            <a
              href={directionsHref(provider, point)}
              target="_blank"
              rel="noopener noreferrer"
              data-testid={`directions-${provider}`}
              onClick={close}
            >
              {DIRECTIONS_LABELS[provider]}
            </a>
          </Button>
        ))
      }
    </ActionSheet>
  );
}
