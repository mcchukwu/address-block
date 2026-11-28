import { describe, expect, it } from "vitest";
import { createRecentCache } from "./place-cache";

describe("recent place cache", () => {
  it("returns a stored value and refreshes its position", () => {
    const cache = createRecentCache<string>(2);
    cache.set("a", "A");
    cache.set("b", "B");
    expect(cache.get("a")).toBe("A");
    cache.set("c", "C");
    expect(cache.get("b")).toBeUndefined();
    expect(cache.get("a")).toBe("A");
  });

  it("keeps at most the requested number of entries", () => {
    const cache = createRecentCache<number>(3);
    for (let index = 0; index < 5; index += 1) {
      cache.set(String(index), index);
    }
    expect(cache.size()).toBe(3);
    expect(cache.get("0")).toBeUndefined();
    expect(cache.get("4")).toBe(4);
  });
});
