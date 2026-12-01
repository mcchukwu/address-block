import {
  MEASUREMENT_EVENTS,
  MEASUREMENT_SURFACES,
  campaignFromSearch,
  createMeasurement,
  type MeasurementProperties,
  type MeasurementStorage,
} from "./measurement";

function memoryStorage(): MeasurementStorage & { values: Map<string, string> } {
  const values = new Map<string, string>();
  return {
    values,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
    removeItem: (key) => {
      values.delete(key);
    },
  };
}

function recorder() {
  const sent: Array<[string, MeasurementProperties]> = [];
  return {
    sent,
    send: (event: string, properties: MeasurementProperties) => {
      sent.push([event, properties]);
    },
  };
}

describe("campaign tag", () => {
  it("reads the UTM campaign once and keeps it across navigation", () => {
    const storage = memoryStorage();
    let search = "?utm_campaign=spring_launch&utm_source=newsletter";
    const first = createMeasurement({
      send: () => {},
      storage,
      search: () => search,
    });
    search = "?utm_campaign=later";
    const second = createMeasurement({
      send: () => {},
      storage,
      search: () => search,
    });

    expect(first.campaign()).toBe("spring_launch");
    expect(second.campaign()).toBe("spring_launch");
  });

  it("keeps the first load without a tag empty", () => {
    const storage = memoryStorage();
    let search = "";
    const first = createMeasurement({
      send: () => {},
      storage,
      search: () => search,
    });
    search = "?utm_campaign=later";
    const second = createMeasurement({
      send: () => {},
      storage,
      search: () => search,
    });

    expect(first.campaign()).toBeNull();
    expect(second.campaign()).toBeNull();
  });

  it("drops characters that do not belong in a campaign tag", () => {
    expect(campaignFromSearch("?utm_campaign=%20Spring%20Launch!%20")).toBe(
      "spring-launch",
    );
    expect(campaignFromSearch("?utm_source=newsletter")).toBeNull();
    expect(campaignFromSearch("?utm_campaign=")).toBeNull();
  });

  it("survives storage that is unavailable", () => {
    const measurement = createMeasurement({
      send: () => {},
      storage: {
        getItem: () => {
          throw new Error("blocked");
        },
        setItem: () => {
          throw new Error("blocked");
        },
      },
      search: () => "?utm_campaign=offline",
    });

    expect(measurement.campaign()).toBe("offline");
  });
});

describe("measurement events", () => {
  it("sends every event once with at most the campaign and the surface", () => {
    const storage = memoryStorage();
    const { sent, send } = recorder();
    const measurement = createMeasurement({
      send,
      storage,
      search: () => "?utm_campaign=spring",
    });

    for (const event of MEASUREMENT_EVENTS) {
      measurement.track(event, "map");
    }

    expect(sent).toHaveLength(MEASUREMENT_EVENTS.length);
    for (const event of MEASUREMENT_EVENTS) {
      const payloads = sent.filter(([name]) => name === event);
      expect(payloads, event).toHaveLength(1);
      const properties = payloads[0][1];
      expect(Object.keys(properties).sort()).toEqual([
        "campaign",
        "surface",
      ]);
      expect(properties).toEqual({
        campaign: "spring",
        surface: "map",
      });
    }
  });

  it("carries no coordinates or words even when callers pass them", () => {
    const { sent, send } = recorder();
    const measurement = createMeasurement({
      send,
      storage: memoryStorage(),
      search: () => "?utm_campaign=spring",
    });
    const unsafe = measurement.track as unknown as (
      event: string,
      surface: string,
      extra?: unknown,
    ) => void;

    unsafe("selected", "51.5074,-0.1278");
    unsafe("copied", "map", {
      lat: 51.5074,
      lng: -0.1278,
      words: ["default", "jargon", "ninja", "patient"],
      address: "default.jargon.ninja.patient",
    });

    expect(sent).toHaveLength(1);
    const [event, properties] = sent[0];
    expect(event).toBe("copied");
    expect(Object.keys(properties).sort()).toEqual(["campaign", "surface"]);
    expect(JSON.stringify(properties)).not.toMatch(/-?\d{1,3}\.\d+/);
    expect(JSON.stringify(properties)).not.toContain("jargon");
  });

  it("accepts every declared surface", () => {
    const { sent, send } = recorder();
    const measurement = createMeasurement({
      send,
      storage: memoryStorage(),
      search: () => "",
    });

    for (const surface of MEASUREMENT_SURFACES) {
      measurement.track("selected", surface);
    }

    expect(sent).toHaveLength(MEASUREMENT_SURFACES.length);
    for (const [, properties] of sent) {
      expect(properties).toEqual({ surface: expect.any(String) });
    }
  });
});
