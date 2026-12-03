import { ERROR_REPORTER, inspect } from "./guard-rules";

const rulesFor = (file: string, content: string): string[] =>
  inspect(file, content).map((violation) => violation.rule);

describe("guard", () => {
  it("flags legacy project names", () => {
    expect(rulesFor("app/a.ts", ["ang", "ular"].join(""))).toContain(
      "legacy-name",
    );
    expect(rulesFor("app/a.ts", "react-router")).toEqual([]);
  });

  it("allows the repository name while flagging retired names", () => {
    const oldBrand = ["whereto", "box"].join("");
    const oldHost = [
      ["address", "block"].join("-"),
      "vercel",
      "app",
    ].join(".");
    const oldName = ["address", "block"].join("-");
    const oldBlock = ["address", "block"].join("");

    expect(rulesFor("app/a.tsx", `Visit ${oldBrand}`)).toContain(
      "legacy-name",
    );
    expect(rulesFor("app/a.tsx", `Visit ${oldHost}`)).toContain(
      "legacy-name",
    );
    expect(rulesFor("README.md", `# Address ${oldBlock}`)).toContain(
      "legacy-name",
    );
    expect(rulesFor("app/a.tsx", `Visit ${oldName}`)).toEqual([]);
    expect(rulesFor("README.md", `# ${oldName}`)).toEqual([]);
    expect(rulesFor("package.json", oldHost)).toEqual([]);
    expect(rulesFor("packages/npm/package.json", oldName)).toEqual([]);
    expect(rulesFor("vercel.json", oldHost)).toEqual([]);
    expect(rulesFor(".vercel/project.json", oldHost)).toEqual([]);
    expect(rulesFor("app/storage-keys.ts", `"${oldName}:store"`)).toEqual([]);
    expect(rulesFor("README.md", `from "${oldName}"`)).toEqual([]);
  });

  it("flags the brand name outside the app", () => {
    const brandName = ["Where", "hood"].join("");
    expect(rulesFor("README.md", `# ${brandName}`)).toContain("brand-name");
    expect(rulesFor("spec/README.md", brandName)).toContain("brand-name");
    expect(rulesFor("app/map/a.tsx", brandName)).toEqual([]);
    expect(rulesFor("public/robots.txt", brandName)).toEqual([]);
    expect(rulesFor("public/sitemap.xml", brandName)).toEqual([]);
    expect(rulesFor("vercel.json", brandName)).toEqual([]);
  });

  it("keeps vendored word audit data out of the legacy name scan", () => {
    const word = ["ang", "ular"].join("");
    expect(rulesFor("scripts/word-audit/data/cmudict.dict", word)).toEqual([]);
    expect(rulesFor("scripts/word-audit/data/ldnoobw/en", word)).toEqual([]);
  });

  it("flags em dashes", () => {
    const dash = String.fromCodePoint(0x2014);
    expect(rulesFor("spec/a.md", `left ${dash} right`)).toContain("em-dash");
    expect(rulesFor("spec/a.md", "left - right")).toEqual([]);
  });

  it("flags placeholder markers", () => {
    const todo = ["TO", "DO"].join("");
    const fixme = ["FIX", "ME"].join("");
    expect(rulesFor("app/a.ts", `// ${todo}: later`)).toContain("placeholder");
    expect(rulesFor("app/a.ts", `// ${fixme}: later`)).toContain("placeholder");
    expect(rulesFor("app/a.ts", "// finished")).toEqual([]);
  });

  it("flags console calls outside the error reporter", () => {
    const call = ["con", "sole.log('value')"].join("");
    const optional = ["con", "sole?.log('value')"].join("");
    const computed = ["con", 'sole["log"]("value")'].join("");
    expect(rulesFor("app/map/a.ts", call)).toContain("console");
    expect(rulesFor("app/map/a.ts", optional)).toContain("console");
    expect(rulesFor("app/map/a.ts", computed)).toContain("console");
    expect(rulesFor("app/map/a.ts", "const value = 1")).toEqual([]);
    expect(rulesFor(ERROR_REPORTER, call)).toEqual([]);
  });

  it("flags explicit any", () => {
    const keyword = "any";
    expect(rulesFor("app/a.ts", `const value: ${keyword} = input`)).toContain(
      "explicit-any",
    );
    expect(rulesFor("app/a.ts", `const value = input as ${keyword}`)).toContain(
      "explicit-any",
    );
    expect(rulesFor("app/a.ts", `type Value = ${keyword}`)).toContain(
      "explicit-any",
    );
    expect(
      rulesFor("app/a.ts", `const value: string | ${keyword} = input`),
    ).toContain("explicit-any");
    expect(
      rulesFor("app/a.ts", `function value<T = ${keyword}>() {}`),
    ).toContain("explicit-any");
    expect(rulesFor("app/a.ts", "const value: number = 1")).toEqual([]);
  });

  it("flags raw hex colours outside the token file", () => {
    const hexShort = ["#", "fff"].join("");
    const hexLong = ["#", "a1b2c3"].join("");
    const hexAlpha = ["#", "11223344"].join("");

    expect(rulesFor("app/map/a.tsx", `const colour = "${hexShort}"`)).toContain(
      "raw-hex",
    );
    expect(rulesFor("app/styles.css", `color: ${hexLong};`)).toContain(
      "raw-hex",
    );
    expect(rulesFor("app/styles.css", `background: ${hexAlpha};`)).toContain(
      "raw-hex",
    );
    expect(rulesFor("spec/notes.md", `colour ${hexLong}`)).toContain(
      "raw-hex",
    );
    expect(rulesFor("app/tokens.css", `--accent: ${hexLong};`)).toEqual([]);
    expect(
      rulesFor("app/map/a.tsx", "const colour = 'oklch(0.5 0.1 150)'"),
    ).toEqual([]);
    expect(rulesFor("app/styles.css", "#root { height: 100% }")).toEqual([]);
  });

  it("flags source files over 200 lines", () => {
    expect(rulesFor("app/map/a.ts", "line\n".repeat(201))).toContain(
      "line-limit",
    );
    expect(rulesFor("app/map/a.ts", "line\n".repeat(200))).toEqual([]);
    expect(rulesFor("api/main.go", "line\n".repeat(201))).toContain(
      "line-limit",
    );
  });

  it("exempts tests, data and generated files from the line limit", () => {
    const long = "line\n".repeat(201);
    expect(rulesFor("app/map/a.test.ts", long)).toEqual([]);
    expect(rulesFor("e2e/a.spec.ts", long)).toEqual([]);
    expect(rulesFor("app/__tests__/a.ts", long)).toEqual([]);
    expect(rulesFor("api/main_test.go", long)).toEqual([]);
    expect(rulesFor("spec/verify.go", long)).toEqual([]);
    expect(rulesFor("spec/verify-2.go", long)).toEqual([]);
    expect(rulesFor("spec/cmd/verify/main.go", long)).toEqual([]);
    expect(rulesFor("spec/cmd/verify-2/main.go", long)).toEqual([]);
    expect(rulesFor("spec/words-4.ts", long)).toEqual([]);
    expect(rulesFor("app/data/cells.ts", long)).toEqual([]);
    expect(rulesFor("app/map/cells.data.ts", long)).toEqual([]);
    expect(rulesFor("app/generated/client.ts", long)).toEqual([]);
    expect(rulesFor("app/client.generated.ts", long)).toEqual([]);
    expect(rulesFor("app/ui/dropdown-menu.tsx", long)).toEqual([]);
  });
});
