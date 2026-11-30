import { hardFinding, type Finding } from "./finding.ts";

export function offensiveFindings(
  words: readonly string[],
  offensive: ReadonlyMap<string, readonly string[]>,
): Finding[] {
  return words.flatMap((word) => {
    const languages = offensive.get(word.toLowerCase());
    if (languages === undefined || languages.length === 0) {
      return [];
    }
    return [
      hardFinding(
        "offensive",
        [word],
        `"${word}" appears in the ${[...languages].sort().join(", ")} offensive word list`,
      ),
    ];
  });
}
