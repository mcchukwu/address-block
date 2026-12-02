import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/ui/button";

const FEEDBACK_MS = 1600;

export function CopyButton({
  value,
  label,
  testId,
  compact = false,
}: {
  value: string;
  label: string;
  testId: string;
  compact?: boolean;
}) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) {
        window.clearTimeout(timer.current);
      }
    },
    [],
  );

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(value);
      setState("copied");
    } catch {
      setState("failed");
    }
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
    }
    timer.current = window.setTimeout(() => setState("idle"), FEEDBACK_MS);
  }

  return (
    <span className="inline-flex items-center gap-1">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-11 shrink-0"
        aria-label={label}
        data-testid={testId}
        data-copied={state === "copied"}
        onClick={() => {
          void copy();
        }}
      >
        {state === "copied" ? (
          <Check className="copy-check" aria-hidden="true" />
        ) : (
          <Copy aria-hidden="true" />
        )}
      </Button>
      <span
        role="status"
        data-testid={`${testId}-status`}
        className={
          compact
            ? "sr-only"
            : "min-w-14 text-xs text-muted-foreground"
        }
      >
        {state === "copied"
          ? "Copied"
          : state === "failed"
            ? "Select and copy"
            : ""}
      </span>
    </span>
  );
}
