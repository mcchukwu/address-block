import type { Sources } from "./audit.ts";
import { pluralBase } from "./forms.ts";
import { spellingCandidates } from "./spelling.ts";

const IRREGULAR_PLURALS: Readonly<Record<string, string>> = {
  man: "men",
  woman: "women",
  foot: "feet",
  tooth: "teeth",
  goose: "geese",
  mouse: "mice",
  louse: "lice",
  ox: "oxen",
  die: "dice",
  penny: "pence",
};

export interface PairIndex {
  words: Set<string>;
  prefixes: Set<string>;
  letterWildcards: Set<string>;
  letterShorter: Set<string>;
  phones: Map<number, Set<string>>;
  phoneWildcards: Map<number, Set<string>>;
  phoneShorter: Map<number, Set<string>>;
}

export function createPairIndex(): PairIndex {
  return {
    words: new Set(),
    prefixes: new Set(),
    letterWildcards: new Set(),
    letterShorter: new Set(),
    phones: new Map(),
    phoneWildcards: new Map(),
    phoneShorter: new Map(),
  };
}

function addTo(map: Map<number, Set<string>>, length: number, value: string): void {
  const group = map.get(length);
  if (group === undefined) {
    map.set(length, new Set([value]));
  } else {
    group.add(value);
  }
}

function eachPosition(
  values: readonly string[],
  visit: (position: number) => void,
): void {
  for (let position = 0; position < values.length; position += 1) {
    visit(position);
  }
}

function pluralForms(word: string): string[] {
  const forms = new Set([`${word}s`, `${word}es`]);
  if (word.endsWith("y") && !/[aeiou]y$/.test(word)) {
    forms.add(`${word.slice(0, -1)}ies`);
  }
  if (word.endsWith("fe")) {
    forms.add(`${word.slice(0, -2)}ves`);
  } else if (word.endsWith("f")) {
    forms.add(`${word.slice(0, -1)}ves`);
  }
  const irregular = IRREGULAR_PLURALS[word];
  if (irregular !== undefined) {
    forms.add(irregular);
  }
  return [...forms];
}

function spellingPartners(
  word: string,
  pairs: Sources["usUkPairs"],
): string[] {
  const partners = new Set(spellingCandidates(word));
  if (word.endsWith("or")) {
    partners.add(`${word}our`);
  }
  if (word.endsWith("ize")) {
    partners.add(`${word.slice(0, -3)}ise`);
  }
  if (word.endsWith("yze")) {
    partners.add(`${word.slice(0, -3)}yse`);
  }
  if (word.endsWith("og")) {
    partners.add(`${word}ue`);
  }
  for (const [first, second] of pairs) {
    if (first === word) {
      partners.add(second);
    } else if (second === word) {
      partners.add(first);
    }
  }
  return [...partners];
}

export function addWord(index: PairIndex, word: string, sources: Sources): void {
  index.words.add(word);
  index.prefixes.add(word.slice(0, 4));
  for (let position = 0; position < word.length; position += 1) {
    index.letterWildcards.add(
      `${word.length}|${word.slice(0, position)}*${word.slice(position + 1)}`,
    );
    index.letterShorter.add(
      `${word.length - 1}|${word.slice(0, position)}${word.slice(position + 1)}`,
    );
  }
  for (const phones of sources.pronunciations.get(word) ?? []) {
    const length = phones.length;
    addTo(index.phones, length, phones.join(" "));
    eachPosition(phones, (position) => {
      const wildcard = phones.map((phone, at) =>
        at === position ? "*" : phone,
      );
      addTo(index.phoneWildcards, length, wildcard.join(" "));
    });
    eachPosition(phones, (position) => {
      const shorter = phones.filter((_, at) => at !== position);
      addTo(index.phoneShorter, length - 1, shorter.join(" "));
    });
  }
}

export function conflicts(
  index: PairIndex,
  word: string,
  sources: Sources,
): boolean {
  if (index.prefixes.has(word.slice(0, 4))) {
    return true;
  }
  for (let position = 0; position < word.length; position += 1) {
    if (
      index.letterWildcards.has(
        `${word.length}|${word.slice(0, position)}*${word.slice(position + 1)}`,
      )
    ) {
      return true;
    }
    if (index.words.has(word.slice(0, position) + word.slice(position + 1))) {
      return true;
    }
  }
  if (index.letterShorter.has(`${word.length}|${word}`)) {
    return true;
  }
  if (pluralBase(word, index.words) !== undefined) {
    return true;
  }
  if (pluralForms(word).some((form) => index.words.has(form))) {
    return true;
  }
  if (
    spellingPartners(word, sources.usUkPairs).some((partner) =>
      index.words.has(partner),
    )
  ) {
    return true;
  }
  for (const phones of sources.pronunciations.get(word) ?? []) {
    const length = phones.length;
    const spoken = phones.join(" ");
    if (index.phones.get(length)?.has(spoken) === true) {
      return true;
    }
    if (index.phoneShorter.get(length)?.has(spoken) === true) {
      return true;
    }
    for (let position = 0; position < length; position += 1) {
      const wildcard = phones
        .map((phone, at) => (at === position ? "*" : phone))
        .join(" ");
      if (index.phoneWildcards.get(length)?.has(wildcard) === true) {
        return true;
      }
      const shorter = phones.filter((_, at) => at !== position).join(" ");
      if (index.phones.get(length - 1)?.has(shorter) === true) {
        return true;
      }
    }
  }
  return false;
}
