/** National figures from /api/climate/headlines (end of century). */
export interface HeadlineFigures {
  period: string;
  temperature_change: { value: number; unit: string; scenario: string };
  rainfall_change_percent: { value: number; unit: string; scenario: string };
  sea_level_rise: { low: number; high: number; unit: string; scenarios: string[] };
}

export interface HeadlineIndicatorValues {
  temperature: string;
  rainfall: string;
  seaLevel: string;
}

const signed = (value: number, decimals: number): string => {
  const rounded = Number(value.toFixed(decimals));
  return `${rounded > 0 ? "+" : ""}${rounded.toFixed(decimals)}`;
};

export const formatHeadlineFigures = (figures: HeadlineFigures): HeadlineIndicatorValues => ({
  temperature: `${signed(figures.temperature_change.value, 1)}${figures.temperature_change.unit}`,
  rainfall: `${signed(figures.rainfall_change_percent.value, 1)}%`,
  seaLevel: `${figures.sea_level_rise.low.toFixed(1)}–${figures.sea_level_rise.high.toFixed(1)}${figures.sea_level_rise.unit}`,
});

/**
 * Shown until the API answers, and if it cannot. Same slices as the API, from
 * the data imported in December 2026: tests/headlineFigures.test.mjs keeps
 * them equal to formatting the API's values from that import.
 */
export const FALLBACK_HEADLINE_VALUES: HeadlineIndicatorValues = {
  temperature: "+1.5°C",
  rainfall: "+1.1%",
  seaLevel: "0.4–0.7m",
};
