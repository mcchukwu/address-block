import { pulseEnabled } from "./pulse";

describe("selection pulse", () => {
  it("follows the system preference in the system motion setting", () => {
    expect(pulseEnabled("system", false)).toBe(true);
    expect(pulseEnabled("system", true)).toBe(false);
  });

  it("lets the explicit motion setting win", () => {
    expect(pulseEnabled("reduced", false)).toBe(false);
    expect(pulseEnabled("full", true)).toBe(true);
  });
});
