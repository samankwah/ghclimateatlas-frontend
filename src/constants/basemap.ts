// Basemap provider configuration.
//
// The atlas uses Esri's World Light Gray Base raster tiles: a pale-grey canvas
// that keeps the district colours readable, needs no API key and paints with a
// single request per tile.
//
// It previously tried OpenFreeMap's vector "positron" style first through
// MapLibre, with these tiles as the fallback. MapLibre's web worker was never
// emitted by the production build, so the vector style always timed out and
// every visitor ended up on these tiles anyway, ~10 s later and after
// downloading ~1 MB of MapLibre. Esri is now the only basemap.
//
// Changing provider should only require editing this file.

/**
 * Esri World Light Gray Base raster tiles.
 * Note the `{z}/{y}/{x}` ordering — ArcGIS REST puts row (y) before column (x).
 */
export const BASEMAP_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}";

/** World_Light_Gray_Base has no tiles beyond zoom 16. */
export const BASEMAP_MAX_ZOOM = 16;

/** Required by Esri's terms of use whenever their tiles are displayed. */
export const BASEMAP_ATTRIBUTION =
  'Tiles &copy; <a href="https://www.esri.com/" target="_blank" rel="noopener noreferrer">Esri</a> ' +
  "&mdash; Esri, DeLorme, NAVTEQ";

/**
 * Hard cap on how long the map may report "not ready".
 *
 * The basemap signals readiness once its visible tiles have painted. If the
 * device is offline that never happens, so this guarantees the loading skeleton
 * always clears rather than covering the map forever.
 */
export const BASEMAP_READY_TIMEOUT_MS = 6_000;
