import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const HASH = /^[0-9a-f]{64}$/;
const VERSION = /^words-\d+$/;

function read(path: string): string {
  return readFileSync(path, "utf8");
}

function capture(text: string, pattern: RegExp): string | undefined {
  return text.match(pattern)?.[1];
}

export function checkFreeze(root: string): string[] {
  const errors: string[] = [];
  const spec = join(root, "spec");
  let registry: Record<string, unknown>;
  try {
    registry = JSON.parse(read(join(spec, "word-lists.json"))) as Record<
      string,
      unknown
    >;
  } catch {
    return ["cannot read spec/word-lists.json"];
  }
  if (
    registry === null ||
    typeof registry !== "object" ||
    Array.isArray(registry)
  ) {
    return ["spec/word-lists.json must be an object"];
  }
  for (const [version, hash] of Object.entries(registry)) {
    if (!VERSION.test(version)) {
      errors.push(`registry has an invalid version: ${version}`);
    }
    if (typeof hash !== "string" || !HASH.test(hash)) {
      errors.push(`registry has an invalid hash for ${version}`);
    }
  }

  const files = readdirSync(spec).filter((name) => /^words-\d+\.txt$/.test(name));
  if (files.length !== 1) {
    errors.push(`expected one word list in spec, found ${files.length}`);
    return errors;
  }
  const version = files[0].replace(/\.txt$/, "");
  const expected = registry[version];
  if (typeof expected !== "string") {
    errors.push(`registry has no entry for ${version}`);
  } else {
    const hash = createHash("sha256")
      .update(read(join(spec, files[0])))
      .digest("hex");
    if (hash !== expected) {
      errors.push(`${files[0]} hash does not match the registry`);
    }
  }

  const typescript = read(join(spec, `${version}.ts`));
  const tsVersion = capture(typescript, /WORD_LIST_VERSION\s*=\s*'([^']+)'/);
  const tsHash = capture(typescript, /WORD_LIST_SHA256\s*=\s*'([^']+)'/);
  if (tsVersion !== version) {
    errors.push(`typescript version ${tsVersion ?? "missing"} does not match ${version}`);
  }
  if (typeof expected === "string" && tsHash !== expected) {
    errors.push("typescript hash does not match the registry");
  }

  const go = read(join(spec, "data.go"));
  const goVersion = capture(go, /WordListVersion\s*=\s*"([^"]+)"/);
  const goHash = capture(go, /WordListSHA256\s*=\s*"([^"]+)"/);
  if (goVersion !== version) {
    errors.push(`go version ${goVersion ?? "missing"} does not match ${version}`);
  }
  if (typeof expected === "string" && goHash !== expected) {
    errors.push("go hash does not match the registry");
  }

  const dart = read(join(root, "packages", "dart", "lib", "src", "address.dart"));
  const dartVersion = capture(dart, /wordListVersion\s*=\s*'([^']+)'/);
  const dartHash = capture(dart, /wordListSha256\s*=\s*'([^']+)'/);
  if (dartVersion !== version) {
    errors.push(`dart version ${dartVersion ?? "missing"} does not match ${version}`);
  }
  if (typeof expected === "string" && dartHash !== expected) {
    errors.push("dart hash does not match the registry");
  }

  return errors;
}
