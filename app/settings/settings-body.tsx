import { useAppStore } from "../store";
import { Button } from "@/ui/button";
import { SettingsForm } from "./settings-form";

export function SettingsBody({ onClose }: { onClose: () => void }) {
  const resetSettings = useAppStore((state) => state.resetSettings);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 px-4 pb-[calc(1rem_+_env(safe-area-inset-bottom))]">
      <SettingsForm />
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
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
