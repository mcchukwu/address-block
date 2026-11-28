import { useState } from "react";
import { Settings } from "lucide-react";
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
import { SettingsBody } from "./settings-body";
import { useWideScreen } from "../use-wide-screen";

const DESCRIPTION = "Changes apply right away and stay on this device.";

export function SettingsControl() {
  const wide = useWideScreen();
  const [open, setOpen] = useState(false);
  const trigger = (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label="Settings"
      className="size-11"
    >
      <Settings aria-hidden="true" className="size-5" />
    </Button>
  );

  if (wide) {
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>{trigger}</DialogTrigger>
        <DialogContent
          data-testid="settings-panel"
          showCloseButton={false}
          className="flex max-h-[calc(100dvh-2rem)] flex-col gap-3 overflow-hidden p-0 sm:max-w-md"
        >
          <DialogHeader className="shrink-0 px-4 pt-4">
            <DialogTitle>Settings</DialogTitle>
            <DialogDescription>{DESCRIPTION}</DialogDescription>
          </DialogHeader>
          <SettingsBody onClose={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger asChild>{trigger}</DrawerTrigger>
      <DrawerContent
        data-testid="settings-panel"
        className="h-[85dvh] max-h-[85dvh] overflow-hidden data-[vaul-drawer-direction=bottom]:max-h-[85dvh]"
      >
        <DrawerHeader className="shrink-0">
          <DrawerTitle>Settings</DrawerTitle>
          <DrawerDescription>{DESCRIPTION}</DrawerDescription>
        </DrawerHeader>
        <SettingsBody onClose={() => setOpen(false)} />
      </DrawerContent>
    </Drawer>
  );
}
