import type { PersistedState } from "../store-schema";

export function isReturningVisitor(state: PersistedState): boolean {
  return (
    state.selectedCell !== null ||
    state.camera !== null ||
    state.saved.length > 0
  );
}
