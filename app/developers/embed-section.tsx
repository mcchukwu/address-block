import { CodeBlock } from "./code-block";
import {
  EMBED_EVENT_SNIPPET,
  EMBED_SNIPPET,
  SELF_HOSTING_STEPS,
} from "./content";
import { EYEBROW } from "./styles";

export function EmbedSection() {
  return (
    <section
      id="embed"
      aria-labelledby="embed-heading"
      className="scroll-mt-6 py-12 sm:py-16"
    >
      <div className="max-w-3xl">
        <p className={`m-0 ${EYEBROW}`}>Picker</p>
        <h2
          id="embed-heading"
          className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl"
        >
          Self-host the picker
        </h2>
        <p className="mt-4 text-base leading-7 text-muted-foreground sm:text-lg">
          The picker is part of this open app. Deploy your own copy, use your
          own Maps key and point the script at your domain. The loader is under
          2 KB, needs no build step and loads nothing from this site.
        </p>
      </div>

      <div className="mt-8 grid min-w-0 gap-6 lg:grid-cols-2 lg:items-start">
        <div className="grid min-w-0 gap-4">
          <CodeBlock
            label="embed.html"
            code={EMBED_SNIPPET}
            testId="embed-snippet"
            copyTestId="copy-embed-snippet"
          />
          <CodeBlock
            label="listen"
            code={EMBED_EVENT_SNIPPET}
            testId="embed-event-snippet"
            copyTestId="copy-embed-event-snippet"
          />
        </div>

        <ol className="grid gap-3 pl-0">
          {SELF_HOSTING_STEPS.map((step, index) => (
            <li
              key={step.title}
              className="list-none rounded-lg border border-border bg-card p-5"
            >
              <span className="font-mono text-xs text-accent">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-2 text-base font-semibold">{step.title}</h3>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                {step.body}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
