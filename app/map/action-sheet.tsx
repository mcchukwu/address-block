import { useState, type ComponentProps, type ReactNode } from "react";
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
import { useWideScreen } from "../use-wide-screen";

export const SHEET_ITEM = "min-h-11 w-full justify-start gap-2 px-3";

interface ActionSheetProps {
  trigger: ReactNode;
  title: string;
  description: string;
  children: (close: () => void) => ReactNode;
  testId?: string;
}

export function ActionSheet({
  trigger,
  title,
  description,
  children,
  testId = "action-sheet",
}: ActionSheetProps) {
  const wide = useWideScreen();
  const [open, setOpen] = useState(false);
  const [snap, setSnap] = useState<number | string | null>(0.6);
  const close = () => setOpen(false);

  if (wide) {
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>{trigger}</DialogTrigger>
        <DialogContent data-testid={testId} className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <div className="grid max-h-[60dvh] gap-1 overflow-y-auto">
            {children(close)}
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer
      open={open}
      onOpenChange={setOpen}
      snapPoints={[0.6, 1]}
      activeSnapPoint={snap}
      setActiveSnapPoint={setSnap}
    >
      <DrawerTrigger asChild>{trigger}</DrawerTrigger>
      <DrawerContent
        data-testid={testId}
        className="h-[calc(100dvh-4rem)] max-h-[calc(100dvh-4rem)] overflow-hidden data-[vaul-drawer-direction=bottom]:max-h-[calc(100dvh-4rem)]"
      >
        <DrawerHeader className="text-left">
          <DrawerTitle>{title}</DrawerTitle>
          <DrawerDescription>{description}</DrawerDescription>
        </DrawerHeader>
        <div className="grid gap-1 overflow-y-auto px-3 pb-[calc(1rem_+_env(safe-area-inset-bottom))]">
          {children(close)}
        </div>
      </DrawerContent>
    </Drawer>
  );
}

export function ActionSheetButton({
  children,
  onClick,
  ...props
}: ComponentProps<typeof Button>) {
  return (
    <Button
      type="button"
      variant="ghost"
      className={SHEET_ITEM}
      onClick={onClick}
      {...props}
    >
      {children}
    </Button>
  );
}
