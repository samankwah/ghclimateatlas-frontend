export type MapError = "districts" | "climate" | null;

/**
 * Which error the map shows, if any. District boundaries come first: without
 * them there is no map to colour. Climate values only count as failed once a
 * load has finished with nothing to show; a failed refetch keeps the old values.
 */
export const getMapError = ({
  districtsError,
  climateError,
  hasClimateData,
  loadingClimate,
}: {
  districtsError: boolean;
  climateError: boolean;
  hasClimateData: boolean;
  loadingClimate: boolean;
}): MapError => {
  if (districtsError) return "districts";
  if (climateError && !hasClimateData && !loadingClimate) return "climate";
  return null;
};
