import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { FALLBACK_HEADLINE_VALUES, formatHeadlineFigures } from "../src/utils/headlineFigures.ts";

// /api/climate/headlines as served for the December 2026 data import.
const API_RESPONSE = {
  period: "2080",
  temperature_change: { value: 1.49, unit: "°C", scenario: "rcp45" },
  rainfall_change_percent: { value: 1.09, unit: "%", scenario: "rcp45" },
  sea_level_rise: { low: 0.41, high: 0.73, unit: "m", scenarios: ["ssp126", "ssp585"] },
};

test("formats the API's headline figures for the header", () => {
  assert.deepEqual(formatHeadlineFigures(API_RESPONSE), {
    temperature: "+1.5°C",
    rainfall: "+1.1%",
    seaLevel: "0.4–0.7m",
  });
});

test("the built-in values match the data they stand in for", () => {
  assert.deepEqual(FALLBACK_HEADLINE_VALUES, formatHeadlineFigures(API_RESPONSE));
});

test("negative changes keep their sign and zero gets none", () => {
  const drier = { ...API_RESPONSE, rainfall_change_percent: { value: -0.52, unit: "%", scenario: "rcp85" } };
  assert.equal(formatHeadlineFigures(drier).rainfall, "-0.5%");
  const flat = { ...API_RESPONSE, rainfall_change_percent: { value: 0.01, unit: "%", scenario: "rcp45" } };
  assert.equal(formatHeadlineFigures(flat).rainfall, "0.0%");
});

test("the header reads its figures from the API, not from typed-in numbers", async () => {
  const site = await readFile(new URL("../src/components/PublicSite/PublicSite.tsx", import.meta.url), "utf8");
  assert.match(site, /fetchHeadlineFigures/);
  assert.doesNotMatch(site, /value: "\+1\.8%"/);
});
