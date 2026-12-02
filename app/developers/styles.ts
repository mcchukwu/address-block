const FOCUS =
  "focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-ring";

export const PRIMARY = `inline-flex min-h-12 items-center justify-center rounded-lg border border-transparent bg-primary px-5 text-base font-medium text-primary-foreground transition-colors hover:bg-primary/80 ${FOCUS}`;

export const SECONDARY = `inline-flex min-h-12 items-center justify-center rounded-lg border border-border bg-background px-5 text-base font-medium transition-colors hover:bg-muted ${FOCUS}`;

export const FLAT_LINK = `inline-flex min-h-11 items-center underline decoration-border underline-offset-4 hover:decoration-foreground ${FOCUS}`;

export const EYEBROW =
  "text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase";
