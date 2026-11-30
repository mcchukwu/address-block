import { Button } from "@/ui/button";
import { ActionSheet } from "./action-sheet";
import { FIRST_RUN_LINE, HOW_IT_WORKS } from "./first-run-content";

interface FirstRunProps {
  onTryExample: () => void;
}

const LINK =
  "inline-flex min-h-11 items-center rounded-md px-2 text-sm font-medium underline decoration-border underline-offset-4 hover:decoration-foreground focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-ring";

export function FirstRun({ onTryExample }: FirstRunProps) {
  return (
    <div
      data-testid="first-run"
      className="mb-3 lg:absolute lg:inset-x-0 lg:top-full lg:mt-4 lg:mb-0 lg:rounded-lg lg:border lg:border-border lg:bg-card lg:p-3 lg:shadow-panel"
    >
      <p
        data-testid="first-run-line"
        className="m-0 text-sm leading-5 text-muted-foreground"
      >
        {FIRST_RUN_LINE}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="min-h-11 rounded-full px-3"
          data-testid="try-example"
          onClick={onTryExample}
        >
          Try an example
        </Button>
        <ActionSheet
          testId="how-it-works"
          title="How it works"
          description={HOW_IT_WORKS}
          trigger={
            <button type="button" className={LINK}>
              How it works
            </button>
          }
        >
          {(close) => (
            <Button
              type="button"
              variant="secondary"
              className="mt-2 min-h-11 w-full"
              onClick={close}
            >
              Got it
            </Button>
          )}
        </ActionSheet>
      </div>
    </div>
  );
}
