import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { DistrictSummary } from "../types/climate";

vi.mock("../api/climate", () => ({ fetchDistrictSummary: vi.fn() }));

const { fetchDistrictSummary } = await import("../api/climate");
const { useDistrictTimeSeries } = await import("./useDistrictTimeSeries");
const fetchSummary = vi.mocked(fetchDistrictSummary);

const SUMMARY: DistrictSummary = {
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
    { period: "2080", p10: 29.9, p50: 30.13, p90: 30.68, grid_point_count: 358 },
  ],
};

// One client per test: a wrapper that built its own would start a fresh cache on every render.
let queryClient: QueryClient;
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);

describe("useDistrictTimeSeries", () => {
  beforeEach(() => {
    fetchSummary.mockReset();
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  });

  it("loads a district's panel from one summary request", async () => {
    fetchSummary.mockResolvedValue(SUMMARY);
    const { result } = renderHook(() => useDistrictTimeSeries("GH-SAV-NORTH", "annual_mean_temp", "rcp45", "2080"), {
      wrapper,
    });

    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(fetchSummary).toHaveBeenCalledTimes(1);
    expect(fetchSummary).toHaveBeenCalledWith("GH-SAV-NORTH", "annual_mean_temp", "rcp45");
    expect(result.current.data.map((point) => point.median)).toEqual([28.57, 29.25, 29.71, 30.13]);
    expect(result.current.statistics?.future).toEqual({ low: 29.9, median: 30.13, high: 30.68 });
    expect(result.current.statistics?.gridPointCount).toBe(358);
  });

  it("requests nothing until a district is selected", () => {
    const { result } = renderHook(() => useDistrictTimeSeries(null, "annual_mean_temp", "rcp45"), { wrapper });
    expect(fetchSummary).not.toHaveBeenCalled();
    expect(result.current.data).toEqual([]);
    expect(result.current.statistics).toBeNull();
  });

  it("surfaces a failed request as an error with no data", async () => {
    fetchSummary.mockRejectedValue(new Error("503"));
    const { result } = renderHook(() => useDistrictTimeSeries("GH-SAV-NORTH", "annual_mean_temp", "rcp45"), {
      wrapper,
    });

    await waitFor(() => expect(result.current.error).not.toBeNull());
    expect(result.current.error?.message).toBe("503");
    expect(result.current.data).toEqual([]);
  });
});
