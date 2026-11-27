import type { ReactNode } from "react";

interface KitSectionProps {
  id: string;
  title: string;
  children: ReactNode;
}

export function KitSection({ id, title, children }: KitSectionProps) {
  return (
    <section
      data-kit={id}
      aria-labelledby={`kit-${id}`}
      className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 text-card-foreground"
    >
      <h2
        id={`kit-${id}`}
        className="text-xs font-semibold tracking-[0.08em] text-muted-foreground uppercase"
      >
        {title}
      </h2>
      {children}
    </section>
  );
}
