import type { MapError } from "../../utils/mapError";

const MESSAGES: Record<Exclude<MapError, null>, { title: string; body: string }> = {
  districts: {
    title: "Unable to load map data",
    body: "Could not connect to the server. Please try again later.",
  },
  climate: {
    title: "Unable to load climate data",
    body: "The map is ready, but the values for this selection did not load.",
  },
};

interface MapErrorOverlayProps {
  error: Exclude<MapError, null>;
  onRetry: () => void;
}

const MapErrorOverlay = ({ error, onRetry }: MapErrorOverlayProps) => {
  const { title, body } = MESSAGES[error];
  return (
    <div className="error-overlay" role="alert">
      <div className="error-content">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
        <h3>{title}</h3>
        <p>{body}</p>
        <button className="retry-btn" type="button" onClick={onRetry}>
          Retry
        </button>
      </div>
    </div>
  );
};

export default MapErrorOverlay;
