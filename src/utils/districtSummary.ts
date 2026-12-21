import type { DistrictSummary, Period } from "../types/climate";
import type { DerivedAggregation } from "./derivedClimate";

export interface TimeSeriesPoint {
  period: Period;
  year: number;
  value: number;
  label: string;
  low: number;
  median: number;
  high: number;
}

export interface DistrictStatistics {
  baseline: { low: number; median: number; high: number };
  future: { low: number; median: number; high: number };
  gridPointCount: number | null;
  gridResolutionKm: number | null;
}

export const PERIOD_CONFIG: { period: Period; year: number; label: string }[] = [
  { period: "baseline", year: 2005, label: "Baseline" },
  { period: "2030", year: 2035, label: "2030s" },
  { period: "2050", year: 2065, label: "2050s" },
  { period: "2080", year: 2080, label: "2080s" },
];

const PERCENTILES = ["p10", "p50", "p90"] as const;
type Percentile = (typeof PERCENTILES)[number];

type Range = { low: number; median: number; high: number };

const buildRange = (
  low: number | undefined,
  median: number | undefined,
  high: number | undefined,
): Range => ({
  low: low ?? median ?? high ?? 0,
  median: median ?? low ?? high ?? 0,
  high: high ?? median ?? low ?? 0,
});

/**
 * One period/percentile value across the source variables. A single source is
 * returned as is; derived variables combine their sources like the map does
 * (mean or sum, rounded to 0.1), and need every source to have a value.
 */
const combineSources = (
  summaries: DistrictSummary[],
  period: Period,
  percentile: Percentile,
  aggregation: DerivedAggregation | null,
): number | undefined => {
  const values = summaries.map(
    (summary) => summary.periods.find((entry) => entry.period === period)?.[percentile] ?? undefined,
  );
  if (values.some((value) => value === undefined)) {
    return undefined;
  }
  const present = values as number[];
  if (!aggregation) {
    return present[0];
  }
  const total = present.reduce((sum, value) => sum + value, 0);
  const combined = aggregation === "mean" ? total / present.length : total;
  return Math.round(combined * 10) / 10;
};

/**
 * Turn /districts/{id}/summary responses (one per source variable) into the
 * chart points and statistics the district panel shows.
 */
export const buildDistrictSeries = (
  summaries: DistrictSummary[],
  selectedPeriod: Period,
  aggregation: DerivedAggregation | null = null,
): { data: TimeSeriesPoint[]; statistics: DistrictStatistics | null } => {
  const data: TimeSeriesPoint[] = [];
  if (!summaries.length) {
    return { data, statistics: null };
  }

  const rangeFor = (period: Period): Range | null => {
    const [low, median, high] = PERCENTILES.map((percentile) =>
      combineSources(summaries, period, percentile, aggregation),
    );
    if (low === undefined && median === undefined && high === undefined) {
      return null;
    }
    return buildRange(low, median, high);
  };

  const baselineRange = rangeFor("baseline");
  if (!baselineRange) {
    return { data, statistics: null };
  }

  let selectedFutureRange: Range | null = null;
  PERIOD_CONFIG.forEach((config) => {
    const range = config.period === "baseline" ? baselineRange : rangeFor(config.period);
    if (!range) {
      return;
    }
    data.push({ period: config.period, year: config.year, value: range.median, label: config.label, ...range });
    if (config.period !== "baseline" && config.period === selectedPeriod) {
      selectedFutureRange = range;
    }
  });

  if (!selectedFutureRange) {
    return { data, statistics: null };
  }

  // Grid counts describe the first source variable, as the panel always showed.
  const primary = summaries[0];
  const gridPointCount =
    primary.periods.find((entry) => entry.period === selectedPeriod)?.grid_point_count ?? null;
  return {
    data,
    statistics: {
      baseline: baselineRange,
      future: selectedFutureRange,
      gridPointCount,
      // The resolution only means something next to a count.
      gridResolutionKm: gridPointCount !== null ? primary.grid_resolution_km : null,
    },
  };
};
