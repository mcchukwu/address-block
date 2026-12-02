import { CopyButton } from "./copy-button";

export function CodeBlock({
  label,
  code,
  testId,
  copyTestId,
}: {
  label: string;
  code: string;
  testId: string;
  copyTestId: string;
}) {
  return (
    <figure className="m-0 min-w-0 overflow-hidden rounded-lg border border-border bg-card">
      <figcaption className="flex items-center justify-between gap-2 border-b border-border py-1 pr-2 pl-4">
        <span className="text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase">
          {label}
        </span>
        <CopyButton
          value={code}
          label={`Copy ${label}`}
          testId={copyTestId}
          compact
        />
      </figcaption>
      <pre
        data-testid={testId}
        tabIndex={0}
        aria-label={`${label} code`}
        className="m-0 overflow-x-auto p-4 text-sm leading-6"
      >
        <code className="font-mono text-foreground">{code}</code>
      </pre>
    </figure>
  );
}
