import { defaultPersistedState } from "../store-schema";
import { isReturningVisitor } from "./landing-state";

describe("landing state", () => {
  it("treats a fresh store as a first visit", () => {
    expect(isReturningVisitor(defaultPersistedState())).toBe(false);
  });

  it("treats a stored selection as a returning visitor", () => {
    expect(
      isReturningVisitor({
        ...defaultPersistedState(),
        selectedCell: "240476:124453",
      }),
    ).toBe(true);
  });

  it("treats a stored camera as a returning visitor", () => {
    expect(
      isReturningVisitor({
        ...defaultPersistedState(),
        camera: { center: { lat: 6.5244, lng: 3.3792 }, zoom: 20 },
      }),
    ).toBe(true);
  });

  it("treats saved places as a returning visitor", () => {
    expect(
      isReturningVisitor({
        ...defaultPersistedState(),
        saved: [{ cell: "240476:124453", name: "Home" }],
      }),
    ).toBe(true);
  });
});
