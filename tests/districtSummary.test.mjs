import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { buildDistrictSeries } from "../src/utils/districtSummary.ts";

const summary = (overrides = {}) => ({
  district_id: "GH-SAV-NORTH",
  district_name: "North East Gonja",
  region: "Savannah",
  variable: "annual_mean_temp",
  variable_name: "Annual Mean Temperature",
  scenario: "rcp45",
  unit: "°C",
  grid_resolution_km: 4,
  periods: [
    { period: "baseline", p10: 28.51, p50: 28.57, p90: 28.64, grid_point_count: 358 },
    { period: "2030", p10: 29.07, p50: 29.25, p90: 29.53, grid_point_count: 358 },
    { period: "2050", p10: 29.51, p50: 29.71, p90: 29.99, grid_point_count: 358 },
    { period: "2080", p10: 29.9, p50: 30.13, p90: 30.68, grid_point_count: 350 },
  ],
  ...overrides,
});

test("builds the panel's chart points and statistics from one summary", () => {
  const { data, statistics } = buildDistrictSeries([summary()], "2080");

  assert.deepEqual(
    data.map(({ period, year, label, low, median, high, value }) => [period, year, label, low, median, high, value]),
    [
      ["baseline", 2005, "Baseline", 28.51, 28.57, 28.64, 28.57],
      ["2030", 2035, "2030s", 29.07, 29.25, 29.53, 29.25],
      ["2050", 2065, "2050s", 29.51, 29.71, 29.99, 29.71],
      ["2080", 2080, "2080s", 29.9, 30.13, 30.68, 30.13],
    ],
  );
  assert.deepEqual(statistics, {
    baseline: { low: 28.51, median: 28.57, high: 28.64 },
    future: { low: 29.9, median: 30.13, high: 30.68 },
    gridPointCount: 350,
    gridResolutionKm: 4,
  });
});

test("statistics follow the selected period, and baseline gives none", () => {
  assert.equal(buildDistrictSeries([summary()], "2030").statistics?.future.median, 29.25);
  assert.equal(buildDistrictSeries([summary()], "2030").statistics?.gridPointCount, 358);
  assert.equal(buildDistrictSeries([summary()], "baseline").statistics, null);
});

test("fills a missing percentile from its neighbours and skips empty periods", () => {
  const sparse = summary({
    periods: [
      { period: "baseline", p10: null, p50: 28.5, p90: null, grid_point_count: null },
      { period: "2030", p10: null, p50: null, p90: null, grid_point_count: null },
      { period: "2050", p10: 29.4, p50: 29.7, p90: 30.0, grid_point_count: null },
      { period: "2080", p10: 29.9, p50: 30.1, p90: 30.6, grid_point_count: null },
    ],
  });
  const { data, statistics } = buildDistrictSeries([sparse], "2080");

  assert.deepEqual(data.map((point) => point.period), ["baseline", "2050", "2080"]);
  assert.deepEqual(statistics?.baseline, { low: 28.5, median: 28.5, high: 28.5 });
  assert.equal(statistics?.gridPointCount, null);
  assert.equal(statistics?.gridResolutionKm, null);
});

test("combines several source variables like the map does", () => {
  const second = summary({
    variable: "other",
    periods: summary().periods.map((entry) => ({
      ...entry,
      p10: entry.p10 + 1,
      p50: entry.p50 + 1,
      p90: entry.p90 + 1,
    })),
  });
  const { data } = buildDistrictSeries([summary(), second], "2080", "mean");
  assert.equal(data[0].median, 29.1);
  assert.equal(buildDistrictSeries([summary(), second], "2080", "sum").data[0].median, 58.1);
});

test("the panel makes one summary request instead of national tables", async () => {
  const hook = await readFile(new URL("../src/hooks/useDistrictTimeSeries.ts", import.meta.url), "utf8");
  assert.match(hook, /fetchDistrictSummary\(districtId!, sourceVariableId, scenario\)/);
  assert.doesNotMatch(hook, /fetchClimateComparison|fetchClimateData/);
});
