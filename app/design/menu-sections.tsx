import { useState } from "react";
import { Button } from "@/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/ui/tooltip";
import { KitSection } from "./kit-section";

export function MenuSections() {
  const [choice, setChoice] = useState("Nothing chosen");

  return (
    <>
      <KitSection id="popover" title="Popover">
        <Popover>
          <PopoverTrigger asChild>
            <Button size="lg" className="min-h-11 px-4">
              Open popover
            </Button>
          </PopoverTrigger>
          <PopoverContent aria-label="Cell actions">
            <PopoverHeader>
              <PopoverTitle>Cell actions</PopoverTitle>
              <PopoverDescription>
                Copy the address or coordinates.
              </PopoverDescription>
            </PopoverHeader>
            <Button variant="outline" className="min-h-11 px-4">
              Copy link
            </Button>
          </PopoverContent>
        </Popover>
      </KitSection>

      <KitSection id="dropdown-menu" title="Dropdown menu">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="lg" className="min-h-11 px-4">
              Open menu
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem
              onSelect={() => setChoice("Coordinates copied")}
            >
              Copy coordinates
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setChoice("Link copied")}>
              Copy link
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled>Remove</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <p data-testid="menu-choice" className="text-sm text-muted-foreground">
          {choice}
        </p>
      </KitSection>

      <KitSection id="tooltip" title="Tooltip">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="outline" size="lg" className="min-h-11 px-4">
              Copy address
            </Button>
          </TooltipTrigger>
          <TooltipContent>Copies the four words.</TooltipContent>
        </Tooltip>
      </KitSection>
    </>
  );
}
