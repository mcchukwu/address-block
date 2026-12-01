import { useEffect, useRef } from "react";
import { Button } from "@/ui/button";
import { useAppStore } from "../store";

const SHARE_COACH_LINE = "Send these words with Share.";

export function ShareCoach() {
  const open = useAppStore((state) => state.shareCoachOpen);
  const dismiss = useAppStore((state) => state.dismissShareCoach);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    function onKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape") {
        dismiss();
      }
    }
    function onPointerDown(event: PointerEvent): void {
      const panel = panelRef.current;
      if (
        panel !== null &&
        event.target instanceof Node &&
        panel.contains(event.target)
      ) {
        return;
      }
      dismiss();
    }
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open, dismiss]);

  if (!open) {
    return null;
  }

  return (
    <div
      ref={panelRef}
      data-testid="share-coach"
      role="status"
      className="relative mb-2 rounded-lg bg-foreground px-3 py-1 text-background shadow-panel"
      onClick={dismiss}
    >
      <div className="flex items-center gap-2">
        <p className="m-0 min-w-0 flex-1 text-sm leading-5">
          {SHARE_COACH_LINE}
        </p>
        <Button
          type="button"
          variant="ghost"
          className="min-h-11 shrink-0 px-2 text-background hover:bg-background/15 hover:text-background"
          onClick={dismiss}
        >
          Got it
        </Button>
      </div>
      <span
        aria-hidden="true"
        className="absolute -bottom-1 left-[37.2%] size-2 -translate-x-1/2 rotate-45 bg-foreground"
      />
    </div>
  );
}
