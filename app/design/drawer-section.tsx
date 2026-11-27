import { useState } from "react";
import { Button } from "@/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/ui/drawer";
import { KitSection } from "./kit-section";

export function DrawerSection() {
  const [snap, setSnap] = useState<number | string | null>(0.35);

  return (
    <KitSection id="drawer" title="Drawer">
      <Drawer
        snapPoints={[0.35, 0.75, 1]}
        activeSnapPoint={snap}
        setActiveSnapPoint={setSnap}
      >
        <DrawerTrigger asChild>
          <Button size="lg" className="min-h-11 px-4">
            Open drawer
          </Button>
        </DrawerTrigger>
        <DrawerContent className="mt-0 h-dvh max-h-none data-[vaul-drawer-direction=bottom]:mt-0 data-[vaul-drawer-direction=bottom]:max-h-none">
          <DrawerHeader>
            <DrawerTitle>Saved places</DrawerTitle>
            <DrawerDescription>Choose a saved place.</DrawerDescription>
          </DrawerHeader>
          <div className="flex flex-wrap gap-2 p-4">
            <Button
              variant="outline"
              className="min-h-11 px-4"
              onClick={() => setSnap(0.35)}
            >
              Half height
            </Button>
            <Button
              variant="outline"
              className="min-h-11 px-4"
              onClick={() => setSnap(1)}
            >
              Full height
            </Button>
          </div>
          <DrawerFooter>
            <DrawerClose asChild>
              <Button variant="outline" className="min-h-11 px-4">
                Close drawer
              </Button>
            </DrawerClose>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </KitSection>
  );
}
