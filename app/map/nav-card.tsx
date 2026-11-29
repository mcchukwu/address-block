import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { Button } from "@/ui/button";
import { CONTROL_HOVER } from "./control-style";

const CARD = `group flex min-h-14 w-full min-w-0 items-center gap-3 rounded-lg border border-transparent bg-transparent p-2 text-left sm:min-h-32 sm:flex-col sm:items-start sm:justify-between sm:gap-4 sm:rounded-lg sm:border-border sm:bg-card sm:p-5 sm:whitespace-normal ${CONTROL_HOVER}`;

export function NavCard({
  title,
  icon,
  testId,
  to,
  onClick,
}: {
  title: string;
  icon: ReactNode;
  testId: string;
  to?: string;
  onClick?: () => void;
}) {
  const content = (
    <>
      <span className="flex size-6 shrink-0 items-center justify-center text-muted-foreground sm:size-7">
        {icon}
      </span>
      <span className="grid min-w-0 flex-1 gap-2 sm:w-full sm:flex-none">
        <span className="flex min-w-0 items-center justify-between gap-3">
          <span className="min-w-0 text-base font-semibold break-words sm:text-xl">
            {title}
          </span>
          <ChevronRight
            aria-hidden="true"
            className="hidden size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 sm:block"
          />
        </span>
      </span>
    </>
  );
  if (to) {
    return (
      <Button asChild variant="ghost" className={CARD}>
        <Link to={to} data-testid={testId} onClick={onClick}>
          {content}
        </Link>
      </Button>
    );
  }
  return (
    <Button
      type="button"
      variant="ghost"
      className={CARD}
      data-testid={testId}
      onClick={onClick}
    >
      {content}
    </Button>
  );
}
