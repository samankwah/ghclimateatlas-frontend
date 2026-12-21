import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getMapError } from "../../utils/mapError";
import MapErrorOverlay from "./MapErrorOverlay";

afterEach(cleanup);

describe("getMapError", () => {
  const ok = { districtsError: false, climateError: false, hasClimateData: true, loadingClimate: false };

  it("shows nothing while everything loads or has loaded", () => {
    expect(getMapError(ok)).toBeNull();
    expect(getMapError({ ...ok, hasClimateData: false, loadingClimate: true })).toBeNull();
  });

  it("reports a district boundary failure before anything else", () => {
    expect(getMapError({ ...ok, districtsError: true, climateError: true, hasClimateData: false })).toBe("districts");
  });

  it("reports climate values only once a load has finished empty", () => {
    expect(getMapError({ ...ok, climateError: true, hasClimateData: false })).toBe("climate");
    expect(getMapError({ ...ok, climateError: true, hasClimateData: false, loadingClimate: true })).toBeNull();
    // A failed refetch keeps showing the values already on the map.
    expect(getMapError({ ...ok, climateError: true })).toBeNull();
  });
});

describe("MapErrorOverlay", () => {
  it("announces the climate error and retries on click", () => {
    const onRetry = vi.fn();
    render(<MapErrorOverlay error="climate" onRetry={onRetry} />);

    expect(screen.getByRole("alert").textContent).toContain("Unable to load climate data");
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("explains a district boundary failure", () => {
    render(<MapErrorOverlay error="districts" onRetry={() => {}} />);
    expect(screen.getByRole("heading").textContent).toBe("Unable to load map data");
  });
});
