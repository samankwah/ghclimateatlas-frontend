import { useQueries } from "@tanstack/react-query";
import { fetchDistrictSummary } from "../api/climate";
import type { DistrictSummary, Period, Scenario } from "../types/climate";
import { getDerivedClimateVariable } from "../utils/derivedClimate";
import {
  buildDistrictSeries,
  type DistrictStatistics,
  type TimeSeriesPoint,
} from "../utils/districtSummary";

export type { DistrictStatistics, TimeSeriesPoint } from "../utils/districtSummary";

interface UseDistrictTimeSeriesResult {
  data: TimeSeriesPoint[];
  statistics: DistrictStatistics | null;
  isLoading: boolean;
  error: Error | null;
}

/**
 * The district panel's baseline and future ranges. One /districts/{id}/summary
 * request per source variable (one for every variable today) replaces the 13
 * national-table requests the panel used to make per district.
 */
export const useDistrictTimeSeries = (
  districtId: string | null,
  variable: string,
  scenario: Scenario,
  selectedPeriod: Period = "2080",
): UseDistrictTimeSeriesResult => {
  const definition = getDerivedClimateVariable(variable);
  const sourceVariableIds = definition?.sourceVariableIds ?? [variable];

  const summaryQueries = useQueries({
    queries: sourceVariableIds.map((sourceVariableId) => ({
      queryKey: ["district-summary", districtId, sourceVariableId, scenario],
      queryFn: () => fetchDistrictSummary(districtId!, sourceVariableId, scenario),
      enabled: !!districtId && !!sourceVariableId,
      staleTime: 5 * 60 * 1000,
    })),
  });

  const isLoading = summaryQueries.some((query) => query.isLoading);
  const error = (summaryQueries.find((query) => query.error)?.error as Error | undefined) ?? null;

  if (isLoading || error || !districtId) {
    return { data: [], statistics: null, isLoading, error };
  }

  const summaries = summaryQueries
    .map((query) => query.data)
    .filter((summary): summary is DistrictSummary => summary !== undefined);
  const { data, statistics } = buildDistrictSeries(
    summaries,
    selectedPeriod,
    definition ? definition.aggregation : null,
  );

  return { data, statistics, isLoading, error };
};
