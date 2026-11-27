export const ERROR_REPORTER = "app/error-reporter.ts";
const TOKEN_FILE = "app/tokens.css";

const LEGACY_NAME = /\b(?:angular|abiso)\b/i;
const EM_DASH = /\u2014/;
const PLACEHOLDER = /\b(?:TODO|FIXME)\b/;
const CONSOLE_CALL = /\bconsole\s*(?:\?\.|\.|\[)/;
const EXPLICIT_ANY =
  /(?:[:=,<|&>]\s*any\b|\bas\s+any\b|\bsatisfies\s+any\b|\bany\s*(?:\[\]|[|&>]))/;
const RAW_HEX = /#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/;

const SCRIPT_FILE = /\.(?:[cm]?[jt]sx?)$/;
const TS_FILE = /\.(?:[cm]?tsx?)$/;
const SOURCE_FILE = /\.(?:[cm]?[jt]sx?|go|css)$/;
const LINE_EXEMPT =
  /(?:^|\/)(?:e2e|tests?|__tests__|data|build|generated)\/|\.(?:test|spec|gen|data|generated)\.[cm]?[jt]sx?$|_test\.go$|(?:^|\/)verify(?:-\d+)?\.go$|^spec\/words-[^/]+\.ts$/;

const MAX_SOURCE_LINES = 200;

// The guard implements these checks and reports their failures, so it is
// exempt from matching its own source text.
const GUARD_FILES = new Set(["scripts/guard.mjs", "scripts/guard-rules.ts"]);

type Rule =
  | "legacy-name"
  | "em-dash"
  | "placeholder"
  | "console"
  | "explicit-any"
  | "raw-hex"
  | "line-limit";

interface Violation {
  rule: Rule;
  detail: string;
}

function lineCount(content: string): number {
  if (content.length === 0) {
    return 0;
  }

  const lines = content.split("\n").length;
  return content.endsWith("\n") ? lines - 1 : lines;
}

export function inspect(file: string, content: string): Violation[] {
  const violations: Violation[] = [];
  const add = (rule: Rule, detail: string) => violations.push({ rule, detail });

  if (!GUARD_FILES.has(file)) {
    if (LEGACY_NAME.test(content)) {
      add("legacy-name", "legacy project name");
    }
    if (EM_DASH.test(content)) {
      add("em-dash", "em dash (U+2014)");
    }
    if (PLACEHOLDER.test(content)) {
      add("placeholder", "placeholder marker (TODO or FIXME)");
    }
  }

  if (
    !GUARD_FILES.has(file) &&
    SCRIPT_FILE.test(file) &&
    file !== ERROR_REPORTER &&
    CONSOLE_CALL.test(content)
  ) {
    add("console", "console call outside the error reporter");
  }

  if (
    !GUARD_FILES.has(file) &&
    TS_FILE.test(file) &&
    EXPLICIT_ANY.test(content)
  ) {
    add("explicit-any", "explicit any");
  }

  if (
    !GUARD_FILES.has(file) &&
    file !== TOKEN_FILE &&
    RAW_HEX.test(content)
  ) {
    add("raw-hex", "raw hex colour outside the token file");
  }

  if (SOURCE_FILE.test(file) && !LINE_EXEMPT.test(file)) {
    const count = lineCount(content);
    if (count > MAX_SOURCE_LINES) {
      add(
        "line-limit",
        `source file has ${count} lines (limit ${MAX_SOURCE_LINES})`,
      );
    }
  }

  return violations;
}
