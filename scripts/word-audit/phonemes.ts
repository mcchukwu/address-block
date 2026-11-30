import { hardFinding, wordsKey, type Finding } from "./finding.ts";
import {
  groupByLength,
  oneInsertion,
  oneSubstitution,
  type Variant,
} from "./phones.ts";

export function phonemeFindings(
  variants: readonly Variant[],
  homophones: ReadonlySet<string>,
): Finding[] {
  const byLength = groupByLength(variants);
  const pairs = new Map<string, [string, string, string, string]>();

  for (const group of byLength.values()) {
    for (let first = 0; first < group.length; first += 1) {
      for (let second = first + 1; second < group.length; second += 1) {
        const left = group[first];
        const right = group[second];
        if (left.word === right.word) {
          continue;
        }
        const key = wordsKey([left.word, right.word]);
        if (homophones.has(key) || pairs.has(key)) {
          continue;
        }
        if (oneSubstitution(left.phones, right.phones)) {
          pairs.set(key, [
            left.word,
            right.word,
            left.phones.join(" "),
            right.phones.join(" "),
          ]);
        }
      }
    }
  }

  const lengths = [...byLength.keys()].sort((first, second) => first - second);
  for (const length of lengths) {
    const shorterGroup = byLength.get(length);
    const longerGroup = byLength.get(length + 1);
    if (shorterGroup === undefined || longerGroup === undefined) {
      continue;
    }
    for (const shorter of shorterGroup) {
      for (const longer of longerGroup) {
        if (shorter.word === longer.word) {
          continue;
        }
        const key = wordsKey([shorter.word, longer.word]);
        if (homophones.has(key) || pairs.has(key)) {
          continue;
        }
        if (oneInsertion(shorter.phones, longer.phones)) {
          pairs.set(key, [
            shorter.word,
            longer.word,
            shorter.phones.join(" "),
            longer.phones.join(" "),
          ]);
        }
      }
    }
  }

  return [...pairs.values()].map(([first, second, firstPhones, secondPhones]) =>
    hardFinding(
      "phoneme",
      [first, second],
      `"${first}" and "${second}" differ by one phoneme (${firstPhones} / ${secondPhones})`,
    ),
  );
}
