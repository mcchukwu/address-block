import { useAppStore } from "../store";
import { Button } from "@/ui/button";
import { SettingsForm } from "./settings-form";

export function SettingsBody({ onClose }: { onClose: () => void }) {
  const resetSettings = useAppStore((state) => state.resetSettings);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        data-testid="settings-scroll"
        className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-y-contain px-4 pb-3"
      >
        <SettingsForm />
      </div>
      <footer
        data-testid="settings-footer"
        className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border bg-popover px-4 pt-3 pb-[calc(1rem_+_env(safe-area-inset-bottom))]"
      >
        <Button
          type="button"
          variant="outline"
          className="min-h-11 px-4"
          onClick={resetSettings}
        >
          Reset settings
        </Button>
        <Button type="button" className="min-h-11 px-4" onClick={onClose}>
          Close
        </Button>
      </footer>
    </div>
  );
}
