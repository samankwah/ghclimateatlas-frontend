// Coastline overlay that renders colored line segments for sea level rise visualization.
// Each segment corresponds to a coastal district and is colored/weighted by its sea level value.

import { GeoJSON } from "react-leaflet";
import { useCallback, useEffect, useRef, useState } from "react";
import type { GeoJSON as LeafletGeoJSON, PathOptions, Layer } from "leaflet";
import type { Feature, FeatureCollection } from "geojson";
import { formatValue, formatChange } from "../../utils/colorScales";

interface CoastlineLayerProps {
  visible: boolean;
  valueMap: Map<string, number>;
  colorFn: (value: number, min: number, max: number) => string;
  minValue: number;
  maxValue: number;
  onDistrictClick: (districtId: string) => void;
  selectedDistrictId: string | null;
  showChange?: boolean;
  unit: string;
}

// Min/max line weight in pixels — thin for near-term, thick band for end-century
const MIN_WEIGHT = 1.5;
const MAX_WEIGHT = 12;
// Power curve exponent — amplifies visual differences at higher values
const WEIGHT_POWER = 1.5;

const CoastlineLayer: React.FC<CoastlineLayerProps> = ({
  visible,
  valueMap,
  colorFn,
  minValue,
  maxValue,
  onDistrictClick,
  selectedDistrictId,
  showChange = false,
  unit,
}) => {
  // Lazy-load the GeoJSON so its ~322 kB stays out of the main bundle, which
  // otherwise has to parse before the map can render at all.
  const [data, setData] = useState<FeatureCollection | null>(null);

  useEffect(() => {
    if (!visible || data) return;
    let cancelled = false;
    import("../../assets/ghana_coastline_segments.geojson").then((mod) => {
      if (cancelled) return;
      const raw = (mod.default ?? mod) as unknown as { features: Feature[] };
      setData({ type: "FeatureCollection", features: raw.features });
    });
    return () => {
      cancelled = true;
    };
  }, [visible, data]);

  const getWeight = useCallback(
    (value: number): number => {
      if (maxValue === minValue) return (MIN_WEIGHT + MAX_WEIGHT) / 2;
      const t = Math.max(0, Math.min(1, (value - minValue) / (maxValue - minValue)));
      const tCurved = Math.pow(t, WEIGHT_POWER);
      return MIN_WEIGHT + tCurved * (MAX_WEIGHT - MIN_WEIGHT);
    },
    [minValue, maxValue]
  );

  const style = useCallback(
    (feature: Feature | undefined): PathOptions => {
      if (!feature?.properties) {
        return { color: "#feb24c", weight: MIN_WEIGHT, opacity: 0.9 };
      }

      const districtId = feature.properties.district_id as string;
      const value = valueMap.get(districtId);
      const isSelected = districtId === selectedDistrictId;

      if (value === undefined) {
        return {
          color: "#fed976",
          weight: MIN_WEIGHT,
          opacity: 0.6,
          lineCap: "round",
          lineJoin: "round",
        };
      }

      return {
        color: colorFn(value, minValue, maxValue),
        weight: isSelected ? getWeight(value) + 3 : getWeight(value),
        opacity: isSelected ? 1 : 0.92,
        lineCap: "round",
        lineJoin: "round",
      };
    },
    [valueMap, colorFn, minValue, maxValue, selectedDistrictId, getWeight]
  );

  // Tooltip text for one segment, read from the latest values.
  const tooltipFor = useCallback(
    (feature: Feature): string => {
      const districtId = feature.properties?.district_id as string;
      const value = valueMap.get(districtId);
      const formattedValue =
        value !== undefined
          ? showChange
            ? formatChange(value, unit)
            : formatValue(value, unit)
          : "No data";

      return `
        <strong>${feature.properties?.district_name as string}</strong><br/>
        ${feature.properties?.region as string}<br/>
        Direct coastal exposure<br/>
        ${formattedValue}
      `;
    },
    [valueMap, showChange, unit]
  );

  // onEachFeature only runs when the layer mounts, so it reads the latest
  // click handler and tooltip builder through refs. That lets the layer stay
  // mounted across variable/period/scenario changes: react-leaflet restyles it
  // when `style` changes, and the effect below refreshes the tooltips.
  const onDistrictClickRef = useRef(onDistrictClick);
  const tooltipForRef = useRef(tooltipFor);
  useEffect(() => {
    onDistrictClickRef.current = onDistrictClick;
    tooltipForRef.current = tooltipFor;
  }, [onDistrictClick, tooltipFor]);

  const onEachFeature = useCallback((feature: Feature, layer: Layer) => {
    const districtId = feature.properties?.district_id as string;
    layer.bindTooltip(tooltipForRef.current(feature), { sticky: true });
    layer.on({
      click: () => onDistrictClickRef.current(districtId),
    });
  }, []);

  const geoJsonRef = useRef<LeafletGeoJSON | null>(null);
  useEffect(() => {
    geoJsonRef.current?.eachLayer((layer) => {
      const feature = (layer as Layer & { feature?: Feature }).feature;
      if (feature) layer.setTooltipContent(tooltipFor(feature));
    });
  }, [tooltipFor, data]);

  if (!visible || !data) return null;

  return (
    <GeoJSON
      ref={geoJsonRef}
      data={data}
      style={style}
      onEachFeature={onEachFeature}
    />
  );
};

export default CoastlineLayer;
