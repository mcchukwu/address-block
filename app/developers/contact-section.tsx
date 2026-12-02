import { track } from "../measurement/measurement";
import {
  DEVELOPERS_EMAIL,
  DEVELOPERS_MAILTO_URL,
} from "./content";
import { EYEBROW, PRIMARY } from "./styles";

export function ContactSection() {
  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="scroll-mt-6 py-12 sm:py-16"
    >
      <div className="rounded-xl border border-border bg-card p-6 sm:p-10">
        <p className={`m-0 ${EYEBROW}`}>Talk to us</p>
        <h2
          id="contact-heading"
          className="mt-3 max-w-2xl text-2xl font-semibold tracking-tight text-balance sm:text-3xl"
        >
          Tell us what you need to build.
        </h2>
        <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground">
          An address field, a dataset, another language or an integration. The
          link opens your mail app with the subject filled in. There is no form
          and no signup, so nothing leaves your device until you send the mail.
        </p>
        <a
          href={DEVELOPERS_MAILTO_URL}
          data-testid="dev-contact"
          onClick={() => track("dev_interest", "developers")}
          className={`${PRIMARY} mt-6`}
        >
          Tell us what you need
        </a>
        <p className="mt-4 text-sm text-muted-foreground">
          Or write to{" "}
          <span className="font-mono text-foreground">{DEVELOPERS_EMAIL}</span>.
        </p>
      </div>
    </section>
  );
}
