import { encodeCellAddress } from "#spec/address";
import { cellBoundsFor, cellCenterFor, cellIdFor } from "#spec/grid";

export interface HeroCell {
  id: string;
  words: readonly [string, string, string, string];
}

function buildHeroCells(): HeroCell[] {
  const base = cellCenterFor(cellIdFor({ lat: 9.05785, lng: 7.49508 }));
  const baseBounds = cellBoundsFor(cellIdFor(base));
  const latStep = baseBounds.north - baseBounds.south;
  const lngStep = baseBounds.east - baseBounds.west;
  const cells: HeroCell[] = [];

  for (let row = 0; row < 3; row += 1) {
    for (let column = 0; column < 3; column += 1) {
      const id = cellIdFor({
        lat: base.lat + (1 - row) * latStep,
        lng: base.lng + (column - 1) * lngStep,
      });
      cells.push({ id, words: encodeCellAddress(id).words });
    }
  }

  return cells;
}

export const HERO_CELLS = buildHeroCells();
export const HERO_CENTER_INDEX = 4;
