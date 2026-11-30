export const SAMPLE_ADDRESS = "default.jargon.ninja.patient";
export const SAMPLE_WORDS = [
  "default",
  "jargon",
  "ninja",
  "patient",
] as const;

export const REPOSITORY_URL = "https://github.com/mcchukwu/address-block";
export const SPEC_URL = `${REPOSITORY_URL}/tree/main/spec`;
export const CONTACT_URL = `${REPOSITORY_URL}/issues`;

export const STEPS = [
  {
    title: "Tap your spot",
    body: "The map shows a 3 metre square.",
  },
  {
    title: "Get four words",
    body: "They are short, common and checked.",
  },
  {
    title: "Send them",
    body: "The link opens the exact spot.",
  },
] as const;

export const PROOF_POINTS = [
  {
    label: "3 m precision.",
    detail: "Every 3 m square has its own four words.",
  },
  {
    label: "Words work offline.",
    detail: "The words and the code do. The map needs a connection.",
  },
  {
    label: "No account.",
    detail: "Free, no sign up, no ads. Saved places stay on your device.",
  },
  {
    label: "Open spec in three languages.",
    detail: "TypeScript, Go and Dart share one frozen spec and vectors.",
  },
  {
    label: "Embed anywhere.",
    detail: "Embed the picker or use the open packages.",
  },
] as const;

export type ProofPoint = (typeof PROOF_POINTS)[number];
