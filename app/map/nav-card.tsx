import { ChevronRight } from "lucide-react";
import { Link } from "react-router";
import { Button } from "@/ui/button";

const CARD =
  "group flex min-h-36 w-full flex-col items-start justify-between gap-6 whitespace-normal rounded-none bg-card p-5 text-left hover:bg-foreground/10";

export function NavCard({
  number,
  title,
  detail,
  testId,
  to,
  onClick,
}: {
  number: string;
  title: string;
  detail: string;
  testId: string;
  to?: string;
  onClick?: () => void;
}) {
  const content = (
    <>
      <span className="text-xs font-medium tracking-[0.18em] text-muted-foreground">
        {number}
      </span>
      <span className="grid w-full gap-2">
        <span className="flex items-center justify-between gap-3">
          <span className="text-xl font-semibold sm:text-2xl">{title}</span>
          <ChevronRight
            aria-hidden="true"
            className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
          />
        </span>
        <span className="text-sm text-muted-foreground">{detail}</span>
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
