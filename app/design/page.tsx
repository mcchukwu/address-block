import { MotionProvider } from "@/ui/motion";
import { Toaster } from "@/ui/sonner";
import { TooltipProvider } from "@/ui/tooltip";
import { ButtonSection } from "./button-section";
import { DialogSection } from "./dialog-section";
import { DrawerSection } from "./drawer-section";
import { FeedbackSections } from "./feedback-sections";
import { FormSections } from "./form-sections";
import { InputSection } from "./input-section";
import { MenuSections } from "./menu-sections";

export function DesignPage() {
  return (
    <MotionProvider>
      <TooltipProvider>
        <main
          data-testid="design-page"
          className="h-dvh overflow-y-auto bg-background text-foreground"
        >
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 p-4">
            <header className="flex flex-col gap-1">
              <h1 className="text-2xl font-semibold">UI kit</h1>
              <p className="text-sm text-muted-foreground">
                Every component and state in the kit. Development only.
              </p>
            </header>
            <div className="relative grid gap-4 md:grid-cols-2">
              <ButtonSection />
              <InputSection />
              <DialogSection />
              <DrawerSection />
              <MenuSections />
              <FeedbackSections />
              <FormSections />
            </div>
          </div>
        </main>
        <Toaster position="bottom-right" />
      </TooltipProvider>
    </MotionProvider>
  );
}
