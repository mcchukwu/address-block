import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PRIVACY_DATA_FLOWS } from "./privacy-data-flows";

const DOCUMENT = "docs/privacy-data-flows.md";

function documentedFlows(): string[] {
  const text = readFileSync(join(process.cwd(), DOCUMENT), "utf8");
  return text
    .split("\n")
    .filter((line) => line.startsWith("- "))
    .map((line) => line.slice(2).trim());
}

describe("privacy data flows", () => {
  it("matches the list in the repo docs", () => {
    expect(documentedFlows()).toEqual([...PRIVACY_DATA_FLOWS]);
  });

  it("keeps every flow on one line in the docs", () => {
    const text = readFileSync(join(process.cwd(), DOCUMENT), "utf8");

    expect(documentedFlows()).toHaveLength(PRIVACY_DATA_FLOWS.length);
    expect(text).not.toMatch(/^- .*\n {2,}\S/m);
  });
});
