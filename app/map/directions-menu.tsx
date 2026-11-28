import { Navigation } from "lucide-react";
import { Button } from "@/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/ui/dropdown-menu";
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
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="min-h-11 gap-2 px-3"
          aria-label="Directions"
          data-testid="directions-action"
        >
          <Navigation aria-hidden="true" />
          Directions
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-52">
        {order.map((provider) => (
          <DropdownMenuItem key={provider} asChild className="min-h-11">
            <a
              href={directionsHref(provider, point)}
              target="_blank"
              rel="noopener noreferrer"
              data-testid={`directions-${provider}`}
            >
              {DIRECTIONS_LABELS[provider]}
            </a>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
