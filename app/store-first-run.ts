interface StoredView {
  selectedCell: unknown;
  camera: unknown;
  saved: readonly unknown[];
}

export function firstRunFromStore(value: unknown, view: StoredView): boolean {
  if (typeof value === "boolean") {
    return value;
  }
  // Snapshots written before the story have no flag. A stored view means the
  // visitor has already used the map, so only an empty store is a first run.
  return (
    view.selectedCell === null &&
    view.camera === null &&
    view.saved.length === 0
  );
}
