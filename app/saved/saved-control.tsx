import { useState } from "react";
import { Bookmark } from "lucide-react";
import { Button } from "@/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/ui/drawer";
import { SAVED_PLACES_LIMIT } from "../saved-places";
import { useAppStore } from "../store";
import { useWideScreen } from "../use-wide-screen";
import { SavedList } from "./saved-list";

const DESCRIPTION = `Up to ${SAVED_PLACES_LIMIT} places, kept on this device.`;

export function SavedPlacesControl() {
  const wide = useWideScreen();
  const count = useAppStore((state) => state.saved.length);
  const [open, setOpen] = useState(false);
  const trigger = (
    <Button
      type="button"
      variant="ghost"
      aria-label="Saved places"
      data-testid="saved-trigger"
      className="min-h-11 min-w-11 gap-1 px-2"
    >
      <Bookmark aria-hidden="true" className="size-5" />
      {count > 0 ? (
        <span
          aria-hidden="true"
          data-testid="saved-count"
          className="text-xs font-semibold tabular-nums"
        >
          {count}
        </span>
      ) : null}
    </Button>
  );

  if (wide) {
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>{trigger}</DialogTrigger>
        <DialogContent
          data-testid="saved-panel"
          showCloseButton={false}
          className="flex max-h-[calc(100dvh-2rem)] flex-col gap-3 overflow-hidden p-0 sm:max-w-md"
        >
          <DialogHeader className="shrink-0 px-4 pt-4">
            <DialogTitle>Saved places</DialogTitle>
            <DialogDescription>{DESCRIPTION}</DialogDescription>
          </DialogHeader>
          <SavedList onClose={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger asChild>{trigger}</DrawerTrigger>
      <DrawerContent
        data-testid="saved-panel"
        className="h-[85dvh] max-h-[85dvh] overflow-hidden data-[vaul-drawer-direction=bottom]:max-h-[85dvh]"
      >
        <DrawerHeader className="shrink-0">
          <DrawerTitle>Saved places</DrawerTitle>
          <DrawerDescription>{DESCRIPTION}</DrawerDescription>
        </DrawerHeader>
        <SavedList onClose={() => setOpen(false)} />
      </DrawerContent>
    </Drawer>
  );
}
