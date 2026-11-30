export interface Variant {
  word: string;
  phones: readonly string[];
}

export function variantKey(variant: Variant): string {
  return `${variant.word}\t${variant.phones.join(" ")}`;
}

export function groupByLength(
  variants: readonly Variant[],
): Map<number, Variant[]> {
  const groups = new Map<number, Variant[]>();
  for (const variant of variants) {
    const length = variant.phones.length;
    const group = groups.get(length);
    if (group === undefined) {
      groups.set(length, [variant]);
    } else {
      group.push(variant);
    }
  }
  return groups;
}

export function oneSubstitution(
  first: readonly string[],
  second: readonly string[],
): boolean {
  if (first.length !== second.length) {
    return false;
  }
  let differences = 0;
  for (let index = 0; index < first.length; index += 1) {
    if (first[index] !== second[index]) {
      differences += 1;
      if (differences > 1) {
        return false;
      }
    }
  }
  return differences === 1;
}

export function oneInsertion(
  shorter: readonly string[],
  longer: readonly string[],
): boolean {
  if (longer.length !== shorter.length + 1) {
    return false;
  }
  let shortIndex = 0;
  let longIndex = 0;
  let skipped = false;
  while (shortIndex < shorter.length && longIndex < longer.length) {
    if (shorter[shortIndex] === longer[longIndex]) {
      shortIndex += 1;
      longIndex += 1;
    } else if (skipped) {
      return false;
    } else {
      skipped = true;
      longIndex += 1;
    }
  }
  return (
    shortIndex === shorter.length &&
    (skipped || longIndex === longer.length - 1)
  );
}
