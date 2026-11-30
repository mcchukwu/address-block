import { hardFinding, wordsKey, type Finding } from "./finding.ts";
import type { Variant } from "./phones.ts";

export function homophoneFindings(variants: readonly Variant[]): Finding[] {
  const groups = new Map<string, Set<string>>();
  for (const variant of variants) {
    const key = variant.phones.join(" ");
    const group = groups.get(key);
    if (group === undefined) {
      groups.set(key, new Set([variant.word]));
    } else {
      group.add(variant.word);
    }
  }

  const pairs = new Map<string, [string, string, string]>();
  for (const [pronunciation, group] of groups) {
    const words = [...group].sort();
    for (let first = 0; first < words.length; first += 1) {
      for (let second = first + 1; second < words.length; second += 1) {
        pairs.set(wordsKey([words[first], words[second]]), [
          words[first],
          words[second],
          pronunciation,
        ]);
      }
    }
  }

  return [...pairs.values()].map(([first, second, pronunciation]) =>
    hardFinding(
      "homophone",
      [first, second],
      `"${first}" and "${second}" are pronounced the same (${pronunciation})`,
    ),
  );
}
