import { useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "@/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/ui/drawer";
import { useWideScreen } from "../use-wide-screen";

interface SurfaceProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  testId: string;
  children: ReactNode;
  onClosed?: () => void;
}

export function Surface({
  open,
  onOpenChange,
  title,
  description,
  testId,
  children,
  onClosed,
}: SurfaceProps) {
  const wide = useWideScreen();
  const [snap, setSnap] = useState<number | string | null>(1);

  function closed(event: Event): void {
    event.preventDefault();
    onClosed?.();
  }

  if (wide) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          data-testid={testId}
          showCloseButton={false}
          onCloseAutoFocus={closed}
          className="flex max-h-[calc(100dvh-2rem)] flex-col gap-3 overflow-hidden p-0 sm:max-w-md"
        >
          <DialogHeader className="flex-row items-start justify-between gap-2 px-4 pt-4">
            <div className="grid gap-1">
              <DialogTitle>{title}</DialogTitle>
              <DialogDescription>{description}</DialogDescription>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Close ${title.toLowerCase()}`}
              className="size-11 shrink-0"
              onClick={() => onOpenChange(false)}
            >
              <X aria-hidden="true" />
            </Button>
          </DialogHeader>
          {children}
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer
      open={open}
      onOpenChange={onOpenChange}
      snapPoints={[0.55, 1]}
      activeSnapPoint={snap}
      setActiveSnapPoint={setSnap}
    >
      <DrawerContent
        data-testid={testId}
        className="h-[calc(100dvh-4rem)] max-h-[calc(100dvh-4rem)] overflow-hidden data-[vaul-drawer-direction=bottom]:max-h-[calc(100dvh-4rem)]"
        onCloseAutoFocus={closed}
      >
        <DrawerHeader className="flex-row items-start justify-between gap-2 text-left">
          <div className="grid gap-1">
            <DrawerTitle>{title}</DrawerTitle>
            <DrawerDescription>{description}</DrawerDescription>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Close ${title.toLowerCase()}`}
            className="size-11 shrink-0"
            onClick={() => onOpenChange(false)}
          >
            <X aria-hidden="true" />
          </Button>
        </DrawerHeader>
        {children}
      </DrawerContent>
    </Drawer>
  );
}
