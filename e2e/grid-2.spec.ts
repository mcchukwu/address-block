import { expect, test } from "@playwright/test";
import { GRID_ROW_DEGREES } from "../spec/grid-2";
import { openMap } from "./support";

const FORMER_ABUJA_SEAM_ROW = 333_824;
const FORMER_ABUJA_SEAM_LATITUDE =
  FORMER_ABUJA_SEAM_ROW * GRID_ROW_DEGREES;

test("the former Abuja seam no longer breaks the vertical grid lines", async ({
  page,
}) => {
  await openMap(page);
  await page.evaluate(
    ({ lat, lng }) => {
      window.__map.panTo(lat, lng);
    },
    { lat: FORMER_ABUJA_SEAM_LATITUDE, lng: 7.49508 },
  );
  await page.waitForTimeout(400);

  const lines = await page.evaluate(
    () => window.__gridLog.grid?.geometry.coordinates ?? [],
  );
  const vertical = lines.filter(([start, end]) => start[0] === end[0]);
  expect(vertical.length).toBeGreaterThan(0);

  const spans = new Set(
    vertical.map(([start, end]) => `${start[1]}:${end[1]}`),
  );
  expect(
    spans.size,
    `vertical line spans: ${[...spans].join(", ")}`,
  ).toBe(1);
});
