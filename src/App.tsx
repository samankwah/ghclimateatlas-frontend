// Ghana Climate Atlas - Main Application (Redesigned UI)

import { API_BASE } from "./api/climate";

// Fire a health-check immediately on script load to wake the backend.
// This runs before React mounts, giving the backend time to spin up.
fetch(`${API_BASE}/health`).catch(() => {});

import { useState, useMemo, useCallback, useEffect, lazy, Suspense } from "react";
import GhanaMap from "./components/Map/GhanaMap";
import MapSkeleton from "./components/Map/MapSkeleton";
import Legend from "./components/Map/Legend";
import Header from "./components/Header/Header";
import MapLayerToggles from "./components/Sidebar/MapLayerToggles";
import { buildDataRequestGeographyOptions } from "./components/Downloads/dataRequestForm";
import TimelineBar from "./components/Timeline/TimelineBar";
import CategoryTabs, { type Category } from "./components/Categories/CategoryTabs";
import DistrictSearch from "./components/Search/DistrictSearch";
import WeatherLoader from "./components/WeatherLoader";

import CookieConsent from "./components/CookieConsent/CookieConsent";
import { CookieConsentProvider } from "./hooks/useCookieConsent";
const DistrictDetailPanel = lazy(() => import("./components/InfoPanel/DistrictDetailPanel"));
const HelpOverlay = lazy(() => import("./components/Help/HelpOverlay"));
const TourOverlay = lazy(() => import("./components/Tour/TourOverlay"));
// The request form is ~1,000 lines and opens rarely: load it on first open.
const ClimateDataRequestModal = lazy(() => import("./components/Downloads/ClimateDataRequestModal"));
import {
  useDistricts,
  useClimateVariables,
  useClimateData,
  useClimateComparison,
} from "./hooks/useClimateData";
import { buildRangeFromClimateResponse } from "./utils/derivedClimate";
import { useMapControls } from "./hooks/useMapControls";
import type { ColorScaleType } from "./utils/colorScales";
import type { Scenario, Period } from "./types/climate";
import {
  getPeriodRangeLabel,
  getScenarioLabel,
  isSeaLevelVariableId,
} from "./utils/climateLabels";
import { getFixedDisplayRange } from "./utils/displayRanges";
import { PUBLIC_SITE_ENABLED } from "./config/features";
import { navigateBackFromMap, replaceCurrentHistoryUrl } from "./utils/publicRouting";
import "./App.css";

function ClimateAtlas() {
  // Map layer toggles state
  const [showGrid] = useState(true);

  const [showWater, setShowWater] = useState(true);
  const [showStories, setShowStories] = useState(true);
  const [mobileControlsOpen, setMobileControlsOpen] = useState(false);
  const [mobileHeaderActionsOpen, setMobileHeaderActionsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(
    () => typeof window !== "undefined" && new URLSearchParams(window.location.search).get("tour") === "1",
  );
  const [dataRequestOpen, setDataRequestOpen] = useState(false);

  // Category tab state
  const [activeCategory, setActiveCategory] = useState<Category>("temperature");
  const [selectedParameterId, setSelectedParameterId] = useState<string | null>(null);
  const [selectedParameterLabel, setSelectedParameterLabel] = useState<string | null>(null);

  // Map controls state
  const {
    variable,
    period,
    scenario,
    selectedDistrictId,
    showChange,
    setVariable,
    setPeriod,
    setScenario,
    selectDistrict,
    toggleShowChange,
  } = useMapControls();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("tour") !== "1") return;

    params.delete("tour");
    const query = params.toString();
    const nextUrl = `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`;
    replaceCurrentHistoryUrl(nextUrl);
  }, []);

  const handleNavigateBack = useCallback(() => {
    navigateBackFromMap();
  }, []);

  const handleParameterSelect = useCallback((variableId: string, parameterId: string) => {
    setSelectedParameterId(parameterId);
    setVariable(variableId);
  }, [setVariable]);


  // Data fetching
  const { data: districts, isLoading: loadingDistricts, isError: districtsError, refetch: refetchDistricts } = useDistricts();

  // Set once the basemap has painted, so the map skeleton reflects what the
  // user can actually see rather than only data-fetch state.
  const [basemapReady, setBasemapReady] = useState(false);
  const handleBasemapReady = useCallback(() => setBasemapReady(true), []);
  const { data: variables } = useClimateVariables();
  const {
    data: climateData,
    isLoading: loadingClimate,
    isFetching: fetchingClimate,
    error: climateError,
    refetch: refetchClimate,
  } = useClimateData(variable, period, scenario);
  const { data: comparisonData } = useClimateComparison(variable, period, scenario);
  // The district panel always compares against 2080, whatever the map period;
  // only fetch it once a district is open.
  const { data: panelComparisonData } = useClimateComparison(
    variable,
    "2080",
    scenario,
    !!selectedDistrictId,
  );
  const rangeData = useMemo(
    () => buildRangeFromClimateResponse(climateData),
    [climateData]
  );

  // Get current variable info
  const currentVariable = useMemo(
    () => variables?.find((v) => v.id === variable),
    [variables, variable]
  );

  const selectedDistrictFeature = useMemo(
    () =>
      selectedDistrictId
        ? districts?.features.find((feature) => feature.properties.id === selectedDistrictId)
        : undefined,
    [districts, selectedDistrictId],
  );

  const geographyOptions = useMemo(() => {
    const districtItems = (districts?.features ?? []).map((feature) => ({
        id: feature.properties.id,
        name: feature.properties.name,
        region: feature.properties.region,
      }));

    return buildDataRequestGeographyOptions(districtItems);
  }, [districts]);

  const effectiveVariable = useMemo(() => {
    if (!currentVariable) return currentVariable;

    if (selectedParameterId === "wet_days") {
      return {
        ...currentVariable,
        id: "wet_days",
        name: "Wet Days",
        description: "Number of days per year with measurable precipitation",
        unit: "days",
        color_scale: "precipitation",
      };
    }

    return currentVariable;
  }, [currentVariable, selectedParameterId]);

  const displayedClimateData = useMemo(() => {
    if (!climateData?.data) return climateData?.data;
    if (selectedParameterId !== "wet_days") return climateData.data;

    return climateData.data.map((entry) => ({
      ...entry,
      value: Math.max(0, 365 - entry.value),
    }));
  }, [climateData, selectedParameterId]);

  const displayedComparisonData = useMemo(() => {
    if (!comparisonData?.data) return comparisonData?.data;
    if (selectedParameterId !== "wet_days") return comparisonData.data;

    return comparisonData.data.map((entry) => {
      const baseline = Math.max(0, 365 - entry.baseline);
      const future = Math.max(0, 365 - entry.future);
      const change = future - baseline;
      const changePercent = baseline !== 0 ? (change / baseline) * 100 : 0;

      return {
        ...entry,
        baseline,
        future,
        change,
        change_percent: changePercent,
      };
    });
  }, [comparisonData, selectedParameterId]);

  const displayedPanelComparisonData = useMemo(() => {
    if (!panelComparisonData?.data) return panelComparisonData?.data;
    if (selectedParameterId !== "wet_days") return panelComparisonData.data;

    return panelComparisonData.data.map((entry) => {
      const baseline = Math.max(0, 365 - entry.baseline);
      const future = Math.max(0, 365 - entry.future);
      const change = future - baseline;
      const changePercent = baseline !== 0 ? (change / baseline) * 100 : 0;

      return {
        ...entry,
        baseline,
        future,
        change,
        change_percent: changePercent,
      };
    });
  }, [panelComparisonData, selectedParameterId]);

  const displayedRangeData = useMemo(() => {
    if (!rangeData) return rangeData;
    if (selectedParameterId !== "wet_days") return rangeData;

    return {
      min: Math.max(0, 365 - rangeData.max),
      max: Math.max(0, 365 - rangeData.min),
      mean: Math.max(0, 365 - rangeData.mean),
    };
  }, [rangeData, selectedParameterId]);

  const fixedDisplayRange = useMemo(() => {
    if (showChange || !effectiveVariable) {
      return undefined;
    }

    if (selectedParameterId === "wet_days") {
      return { min: 0, max: 365 };
    }

    return getFixedDisplayRange(effectiveVariable.id, effectiveVariable.color_scale);
  }, [effectiveVariable, selectedParameterId, showChange]);

  // Calculate min/max for color scale
  const { minValue, maxValue } = useMemo(() => {
    if (showChange && displayedComparisonData) {
      const changes = displayedComparisonData.map((d) => d.change);
      const absMax = Math.max(...changes.map(Math.abs));
      return { minValue: -absMax, maxValue: absMax };
    }
    if (fixedDisplayRange) {
      return { minValue: fixedDisplayRange.min, maxValue: fixedDisplayRange.max };
    }
    if (displayedRangeData) {
      return { minValue: displayedRangeData.min, maxValue: displayedRangeData.max };
    }
    return { minValue: 0, maxValue: 100 };
  }, [displayedRangeData, displayedComparisonData, fixedDisplayRange, showChange]);

  // Get color scale type
  const colorScaleType: ColorScaleType = useMemo(() => {
    if (showChange) {
      return effectiveVariable?.category === "precipitation"
        ? "diverging_precip"
        : "diverging";
    }
    return (effectiveVariable?.color_scale as ColorScaleType) || "temperature";
  }, [effectiveVariable, showChange]);

  const handleOpenHelp = useCallback(() => {
    setMobileHeaderActionsOpen(false);
    setTourOpen(false);
    setHelpOpen(true);
  }, []);

  const handleOpenTour = useCallback(() => {
    setMobileHeaderActionsOpen(false);
    setHelpOpen(false);
    setTourOpen(true);
  }, []);

  useEffect(() => {
    const variableLabel =
      selectedParameterLabel?.trim() ||
      effectiveVariable?.name ||
      "Climate Atlas";

    const districtName = selectedDistrictFeature?.properties.name || null;
    const scenarioTitle =
      period === "baseline"
        ? "Historical"
        : isSeaLevelVariableId(effectiveVariable?.id)
          ? scenario.toUpperCase()
          : getScenarioLabel(scenario);

    document.title = districtName
      ? `${districtName} | ${variableLabel} | ${scenarioTitle} ${getPeriodRangeLabel(period)} | Ghana Climate Atlas`
      : `${variableLabel} | ${scenarioTitle} ${getPeriodRangeLabel(period)} | Ghana Climate Atlas`;
  }, [
    effectiveVariable,
    period,
    scenario,
    selectedDistrictFeature,
    selectedParameterLabel,
  ]);

  return (
    <div className="climate-atlas-redesign">
      {/* Header with Legend */}
      <Header
        variable={effectiveVariable}
        period={period}
        scenario={scenario}
        minValue={minValue}
        maxValue={maxValue}
        colorScaleType={colorScaleType}
        showChange={showChange}
        parameterLabel={selectedParameterLabel}
        nationalAverage={displayedRangeData?.mean}
        unit={effectiveVariable?.unit}
        mobileActionsOpen={mobileHeaderActionsOpen}
        onToggleMobileActions={() => setMobileHeaderActionsOpen((open) => !open)}
        onOpenHelp={handleOpenHelp}
        onOpenTour={handleOpenTour}
        onCloseMobileActions={() => setMobileHeaderActionsOpen(false)}
        onNavigateBack={PUBLIC_SITE_ENABLED ? handleNavigateBack : undefined}
      />

      {/* Map container - full bleed with all floating overlays inside */}
      <div className="map-container">
        {/* Map area */}
        <div className="map-area">
          <Legend
            variable={effectiveVariable}
            minValue={minValue}
            maxValue={maxValue}
            colorScaleType={colorScaleType}
            showChange={showChange}
            className="floating-map-legend"
            floating
          />

          {districtsError && (
            <div className="error-overlay">
              <div className="error-content">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                <h3>Unable to load map data</h3>
                <p>Could not connect to the server. Please try again later.</p>
                <button className="retry-btn" onClick={() => refetchDistricts()}>
                  Retry
                </button>
              </div>
            </div>
          )}

          {!districtsError && climateError && !climateData && !loadingClimate && (
            <div className="error-overlay" role="alert">
              <div className="error-content">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                <h3>Unable to load climate data</h3>
                <p>The map is ready, but the values for this selection did not load.</p>
                <button className="retry-btn" onClick={() => void refetchClimate()}>
                  Retry
                </button>
              </div>
            </div>
          )}

          {/* Skeleton scoped to map area only — header + controls remain visible.
              Gated on the basemap having actually painted as well as the data
              having arrived; tracking data alone used to clear this while the
              basemap was still blank. */}
          {(!basemapReady || loadingDistricts || (loadingClimate && !climateData)) &&
            !districtsError &&
            !(climateError && !loadingClimate) && (
              <MapSkeleton
                label={basemapReady ? "Loading climate data…" : "Loading the map…"}
              />
            )}

          {/* Subtle top-bar indicator while fetching new data in background */}
          {fetchingClimate && climateData && (
            <div className="fetching-indicator" />
          )}

          <GhanaMap
            districts={districts}
            climateData={displayedClimateData}
            comparisonData={displayedComparisonData}
            showChange={showChange}
            activeVariableId={variable}
            colorScaleType={colorScaleType}
            minValue={minValue}
            maxValue={maxValue}
            selectedDistrictId={selectedDistrictId}
            onDistrictClick={selectDistrict}

            unit={effectiveVariable?.unit || ""}
            showGrid={showGrid}
            showWater={showWater}
            showStories={showStories}
            onBasemapReady={handleBasemapReady}
          />
        </div>

        <MapLayerToggles
          showStories={showStories}
          showWater={showWater}
          onToggleWater={() => setShowWater(!showWater)}
          onToggleStories={() => setShowStories(!showStories)}
          onOpenDataRequest={() => setDataRequestOpen(true)}
          showChange={showChange}
          onToggleChange={toggleShowChange}
          changeToggleAvailable={period !== "baseline"}
          searchContent={
            <DistrictSearch
              districts={districts}
              onSelectDistrict={selectDistrict}
            />
          }
        />


        {/* District detail panel (sliding side panel) */}
        {selectedDistrictId && (() => {
          // Find district info from GeoJSON
          const districtFeature = selectedDistrictFeature;
          const districtName = districtFeature?.properties.name || selectedDistrictId;
          const regionName = districtFeature?.properties.region || "Ghana";

          // Find comparison data for this district (use panel comparison data which always fetches 2080)
          const districtComparison = displayedPanelComparisonData?.find(
            (d) => d.district_id === selectedDistrictId
          );

          // Find baseline value from climate data
          const baselineValue = displayedClimateData?.find(
            (d) => d.district_id === selectedDistrictId
          )?.value;

          return (
            <Suspense fallback={<div className="loading-overlay"><WeatherLoader /></div>}>
              <DistrictDetailPanel
                districtId={selectedDistrictId}
                districtName={districtName}
                regionName={regionName}
                variable={variable}
                variableInfo={effectiveVariable}
                scenario={scenario as Scenario}
                period={period as Period}
                comparisonData={districtComparison}
                baselineValue={baselineValue}
                showChange={showChange}
                onClose={() => selectDistrict(null)}
              />
            </Suspense>
          );
        })()}

      </div>

      {/* Bottom control bar */}
      <div className={`bottom-control-bar ${mobileControlsOpen ? "mobile-expanded" : "mobile-collapsed"} ${selectedDistrictId ? "panel-open" : ""}`}>
        <button
          className="mobile-panel-toggle"
          onClick={() => setMobileControlsOpen((o) => !o)}
          aria-label={mobileControlsOpen ? "Collapse controls" : "Expand controls"}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="6 12 12 6 18 12" />
            <polyline points="6 18 12 12 18 18" />
          </svg>
        </button>
        <div className="bottom-control-content">
          <TimelineBar
            selectedPeriod={period}
            onPeriodChange={setPeriod}
            variableId={variable}
            scenario={scenario}
            onScenarioChange={setScenario}
          />
          <CategoryTabs
            activeCategory={activeCategory}
            onCategoryChange={setActiveCategory}
            onParameterSelect={handleParameterSelect}
            onParameterLabelChange={setSelectedParameterLabel}
            scenario={scenario as Scenario}
            period={period as Period}
            legend={{
              variable: effectiveVariable,
              minValue,
              maxValue,
              colorScaleType,
              showChange,
            }}
            availableVariables={variables}
            controlsExpanded={mobileControlsOpen}
          />
        </div>
      </div>

      {helpOpen && (
        <Suspense fallback={null}>
          <HelpOverlay onClose={() => setHelpOpen(false)} onStartTour={handleOpenTour} />
        </Suspense>
      )}
      {dataRequestOpen && (
        <Suspense fallback={null}>
          <ClimateDataRequestModal
            open={dataRequestOpen}
            regionOptions={geographyOptions.regionOptions}
            districtOptions={geographyOptions.districtOptions}
            geographyOptionsLoading={loadingDistricts}
            geographyOptionsError={districtsError}
            onClose={() => setDataRequestOpen(false)}
          />
        </Suspense>
      )}
      {tourOpen && (
        <Suspense fallback={null}>
          <TourOverlay onClose={() => setTourOpen(false)} />
        </Suspense>
      )}
    </div>
  );
}

function App() {
  return (
    <CookieConsentProvider>
      <ClimateAtlas />
      <CookieConsent />
    </CookieConsentProvider>
  );
}

export default App;
