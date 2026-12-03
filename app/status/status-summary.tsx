import { SERVICES, STATUS_UPDATED } from "./content";
import { formatStatusDate, OVERALL_COPY, overallState } from "./overall";
import { OVERALL_STYLE } from "./status-style";

export function StatusSummary() {
  const state = overallState(SERVICES);
  const copy = OVERALL_COPY[state];
  const style = OVERALL_STYLE[state];
  const Icon = style.icon;

  return (
    <div
      data-testid="status-overall"
      className={`rounded-xl border p-5 ${style.panel}`}
    >
      <div className="flex items-start gap-3">
        <Icon
          aria-hidden="true"
          className={`mt-0.5 size-5 shrink-0 ${style.iconTone}`}
        />
        <div>
          <p className="font-medium">{copy.label}</p>
          <p className="mt-1 text-sm text-muted-foreground">{copy.detail}</p>
        </div>
      </div>
      <p className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">
        Last reviewed{" "}
        <time dateTime={STATUS_UPDATED}>
          {formatStatusDate(STATUS_UPDATED)}
        </time>
        . This page is updated by hand when a service changes.
      </p>
    </div>
  );
}
