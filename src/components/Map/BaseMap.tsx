// Basemap layer: Esri World Light Gray raster tiles (see constants/basemap.ts).
//
// Added imperatively through useMap() rather than as a react-leaflet <TileLayer>
// so the readiness signal that clears the map loading skeleton is wired once,
// with a timeout for when tiles never arrive.

import { useEffect, useRef } from "react";
import { useMap } from "react-leaflet";
import L from "leaflet";
import {
  BASEMAP_ATTRIBUTION,
  BASEMAP_MAX_ZOOM,
  BASEMAP_READY_TIMEOUT_MS,
  BASEMAP_URL,
} from "../../constants/basemap";

interface BaseMapProps {
  /**
   * Fired once, as soon as the visible basemap tiles have painted (or after
   * BASEMAP_READY_TIMEOUT_MS). Used to dismiss the map loading skeleton.
   */
  onReady?: () => void;
}

const BaseMap: React.FC<BaseMapProps> = ({ onReady }) => {
  const map = useMap();

  // Kept in a ref so a changing callback identity never re-runs the effect and
  // tears the basemap down mid-load.
  const onReadyRef = useRef<(() => void) | undefined>(undefined);
  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  useEffect(() => {
    let notified = false;

    const notifyReady = () => {
      if (notified) return;
      notified = true;
      clearTimeout(readyTimeoutId);
      onReadyRef.current?.();
    };

    // Never let the skeleton outlive this, even with no network at all.
    const readyTimeoutId = setTimeout(notifyReady, BASEMAP_READY_TIMEOUT_MS);

    const layer = L.tileLayer(BASEMAP_URL, {
      attribution: BASEMAP_ATTRIBUTION,
      maxZoom: BASEMAP_MAX_ZOOM,
      // Keep rendering the zoom-16 tiles when zoomed in further.
      maxNativeZoom: BASEMAP_MAX_ZOOM,
      pane: "tilePane",
    });
    // Leaflet fires `load` once every visible tile has painted.
    layer.once("load", notifyReady);
    layer.addTo(map);

    return () => {
      notified = true;
      clearTimeout(readyTimeoutId);
      map.removeLayer(layer);
    };
  }, [map]);

  return null;
};

export default BaseMap;
