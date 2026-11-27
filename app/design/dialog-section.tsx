import { Button } from "@/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/ui/dialog";
import { KitSection } from "./kit-section";

export function DialogSection() {
  return (
    <KitSection id="dialog" title="Dialog">
      <Dialog>
        <DialogTrigger asChild>
          <Button size="lg" className="min-h-11 px-4">
            Open dialog
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Share this cell</DialogTitle>
            <DialogDescription>
              Anyone with the link can open it.
            </DialogDescription>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            The link points at the selected 3 m cell.
          </p>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" className="min-h-11 px-4">
                Close dialog
              </Button>
            </DialogClose>
            <Button className="min-h-11 px-4">Copy link</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </KitSection>
  );
}
