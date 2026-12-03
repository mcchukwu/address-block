import { describe, expect, it } from "vitest";
import {
  INCIDENTS,
  PROVIDERS,
  SERVICES,
  STATUS_UPDATED,
  type Service,
} from "./content";
import { formatStatusDate, OVERALL_COPY, overallState } from "./overall";

function service(state: Service["state"]): Service {
  return { id: state, name: state, detail: state, state };
}

describe("overallState", () => {
  it("treats an empty list as operational", () => {
    expect(overallState([])).toBe("operational");
  });

  it("returns the worst service state", () => {
    expect(overallState([service("operational"), service("degraded")])).toBe(
      "degraded",
    );
    expect(overallState([service("degraded"), service("outage")])).toBe(
      "outage",
    );
    expect(
      overallState([service("maintenance"), service("degraded")]),
    ).toBe("degraded");
    expect(overallState([service("operational"), service("maintenance")])).toBe(
      "maintenance",
    );
  });

  it("has copy for every state", () => {
    for (const state of [
      "operational",
      "maintenance",
      "degraded",
      "outage",
    ] as const) {
      expect(OVERALL_COPY[state].label).not.toBe("");
      expect(OVERALL_COPY[state].detail).not.toBe("");
    }
  });
});

describe("status content", () => {
  it("formats the reviewed date", () => {
    expect(formatStatusDate("2026-12-03")).toBe("3 December 2026");
  });

  it("uses valid dates", () => {
    expect(Number.isNaN(Date.parse(`${STATUS_UPDATED}T00:00:00Z`))).toBe(false);
    for (const incident of INCIDENTS) {
      expect(Number.isNaN(Date.parse(`${incident.date}T00:00:00Z`))).toBe(
        false,
      );
      expect(incident.date <= STATUS_UPDATED).toBe(true);
    }
  });

  it("lists incidents newest first", () => {
    const dates = INCIDENTS.map((incident) => incident.date);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it("has unique, complete services", () => {
    const ids = new Set(SERVICES.map((item) => item.id));

    expect(ids.size).toBe(SERVICES.length);
    for (const item of SERVICES) {
      expect(item.name).not.toBe("");
      expect(item.detail).not.toBe("");
    }
  });

  it("uses https provider links", () => {
    for (const provider of PROVIDERS) {
      expect(new URL(provider.statusUrl).protocol).toBe("https:");
    }
  });
});
