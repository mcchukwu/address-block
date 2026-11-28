import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { Button } from "@/ui/button";
import { CONTROL_HOVER } from "./control-style";

const CARD = `group flex min-h-14 w-full items-center gap-3 whitespace-nowrap rounded-lg bg-transparent p-2 text-left sm:min-h-36 sm:flex-col sm:items-start sm:justify-between sm:gap-6 sm:whitespace-normal sm:rounded-none sm:bg-card sm:p-5 ${CONTROL_HOVER}`;

export function NavCard({
  number,
  title,
  detail,
  icon,
  testId,
  to,
  onClick,
}: {
  number: string;
  title: string;
  detail: string;
  icon: ReactNode;
  testId: string;
  to?: string;
  onClick?: () => void;
}) {
  const content = (
    <>
      <span className="hidden text-xs font-medium tracking-[0.18em] text-muted-foreground sm:block">
        {number}
      </span>
      <span className="flex w-full min-w-0 items-center gap-3 sm:grid sm:gap-2">
        <span className="flex size-6 shrink-0 items-center justify-center text-muted-foreground sm:hidden">
          {icon}
        </span>
        <span className="grid min-w-0 flex-1 gap-2">
          <span className="flex items-center justify-between gap-3">
            <span className="text-base font-semibold sm:text-xl">{title}</span>
            <ChevronRight
              aria-hidden="true"
              className="hidden size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 sm:block"
            />
          </span>
          <span className="hidden text-sm text-muted-foreground sm:block">
            {detail}
          </span>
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
