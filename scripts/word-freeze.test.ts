import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkFreeze } from "./word-freeze-rules.ts";

const WORDS = "alpha\nbravo\ncharlie\n";
const HASH = createHash("sha256").update(WORDS).digest("hex");

interface Fixture {
  registry?: string;
  list?: string;
  typescript?: string;
  go?: string;
  dart?: string;
  extraList?: boolean;
}

function fixture(overrides: Fixture = {}): string {
  const root = mkdtempSync(join(tmpdir(), "address-block-freeze-"));
  const spec = join(root, "spec");
  const dart = join(root, "packages", "dart", "lib", "src");
  mkdirSync(spec, { recursive: true });
  mkdirSync(dart, { recursive: true });
  writeFileSync(
    join(spec, "word-lists.json"),
    overrides.registry ?? JSON.stringify({ "words-4": HASH }, null, 2),
  );
  writeFileSync(join(spec, "words-4.txt"), overrides.list ?? WORDS);
  writeFileSync(
    join(spec, "words-4.ts"),
    overrides.typescript ??
      [
        `export const WORD_LIST_VERSION = 'words-4';`,
        `export const WORD_LIST_SHA256 = '${HASH}';`,
        "",
      ].join("\n"),
  );
  writeFileSync(
    join(spec, "data.go"),
    overrides.go ??
      [
        "const (",
        '\tWordListVersion = "words-4"',
        `\tWordListSHA256 = "${HASH}"`,
        ")",
        "",
      ].join("\n"),
  );
  writeFileSync(
    join(dart, "address.dart"),
    overrides.dart ??
      [
        "const String wordListVersion = 'words-4';",
        `const String wordListSha256 = '${HASH}';`,
        "",
      ].join("\n"),
  );
  if (overrides.extraList === true) {
    writeFileSync(join(spec, "words-5.txt"), WORDS);
  }
  return root;
}

function withFixture(
  overrides: Fixture,
  run: (root: string) => void,
): void {
  const root = fixture(overrides);
  try {
    run(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

describe("word freeze", () => {
  it("passes when the list and every implementation agree", () => {
    withFixture({}, (root) => {
      expect(checkFreeze(root)).toEqual([]);
    });
  });

  it("fails when a word changes without a new version", () => {
    withFixture({ list: "alpha\nbravo\ncharlie\ndelta\n" }, (root) => {
      expect(checkFreeze(root).join("\n")).toMatch(/hash/i);
    });
  });

  it("fails when TypeScript names a different version", () => {
    withFixture(
      { typescript: "export const WORD_LIST_VERSION = 'words-5';\n" },
      (root) => {
        expect(checkFreeze(root).join("\n")).toMatch(/typescript/i);
      },
    );
  });

  it("fails when Go pins a different hash", () => {
    withFixture(
      {
        go: [
          "const (",
          '\tWordListVersion = "words-4"',
          `\tWordListSHA256 = "${"a".repeat(64)}"`,
          ")",
          "",
        ].join("\n"),
      },
      (root) => {
        expect(checkFreeze(root).join("\n")).toMatch(/go/i);
      },
    );
  });

  it("fails when Dart names a different version", () => {
    withFixture(
      { dart: "const String wordListVersion = 'words-3';\n" },
      (root) => {
        expect(checkFreeze(root).join("\n")).toMatch(/dart/i);
      },
    );
  });

  it("fails when more than one word list file exists", () => {
    withFixture({ extraList: true }, (root) => {
      expect(checkFreeze(root).join("\n")).toMatch(/one word list/i);
    });
  });

  it("fails when the registry has no entry for the current list", () => {
    withFixture({ registry: JSON.stringify({ "words-3": HASH }) }, (root) => {
      expect(checkFreeze(root).join("\n")).toMatch(/registry/i);
    });
  });
});
