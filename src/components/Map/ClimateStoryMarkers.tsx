import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Marker } from "react-leaflet";
import L from "leaflet";
import { CLIMATE_STORIES } from "../../data/climateStories";
import type { ClimateStory } from "../../types/story";
import { getEmbeddedVideoUrl, getHostedVideoThumbnail } from "../../utils/storyMedia";

interface ClimateStoryMarkersProps {
  visible: boolean;
}

const CATEGORY_COLORS: Record<string, string> = {
  "Urban Heat": "#ef4444",
  "Youth Climate Action": "#ec4899",
  "Coastal Erosion": "#3b82f6",
  Drought: "#f59e0b",
  Flooding: "#6366f1",
  "Water Scarcity": "#06b6d4",
  "Food Security": "#22c55e",
  "Sea Level Rise": "#0ea5e9",
  "Industrial Heat": "#f97316",
  Fisheries: "#14b8a6",
  "Mangrove Depletion": "#15803d",
  Irrigation: "#a16207",
  "Seasonal Migration": "#8b5cf6",
};

// One icon per category, reused: a new icon object on every render made
// react-leaflet call setIcon and rebuild each marker's DOM.
const playIcons = new Map<string, L.DivIcon>();

function getPlayIcon(category: string) {
  let icon = playIcons.get(category);
  if (!icon) {
    icon = createPlayIcon(category);
    playIcons.set(category, icon);
  }
  return icon;
}

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;

function createPlayIcon(category: string) {
  const iconColor = CATEGORY_COLORS[category] || "#444";
  return L.divIcon({
    className: "",
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -17],
    html: `<div class="story-marker">
      <svg viewBox="0 0 24 24" width="22" height="22" fill="${iconColor}">
        <polygon points="8,5 19,12 8,19" />
      </svg>
    </div>`,
  });
}

const ClimateStoryMarkers: React.FC<ClimateStoryMarkersProps> = ({
  visible,
}) => {
  const [activeStory, setActiveStory] = useState<ClimateStory | null>(null);
  // Hosted players load on click: an idle Dailymotion embed shows a still
  // card with no play button, and the iframe is heavy to load up front.
  const [playingStoryId, setPlayingStoryId] = useState<string | null>(null);
  const fullStoryUrl = activeStory?.externalUrl || activeStory?.videoUrl;
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  // Dialog behaviour: focus the close button on open, close on Escape, and
  // return focus to where it was.
  useEffect(() => {
    if (!activeStory) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActiveStory(null);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [activeStory]);

  if (!visible) return null;

  return (
    <>
      {CLIMATE_STORIES.map((story) => {
        return (
          <Marker
            key={story.id}
            position={[story.lat, story.lng]}
            icon={getPlayIcon(story.category)}
            zIndexOffset={1000}
            eventHandlers={{ click: () => setActiveStory(story) }}
          />
        );
      })}

      {activeStory && createPortal(
        <div className="story-modal-overlay" onClick={() => setActiveStory(null)}>
          <div
            className="story-modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="story-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              ref={closeButtonRef}
              type="button"
              className="story-modal-close"
              aria-label="Close story"
              onClick={() => setActiveStory(null)}
            >
              ×
            </button>
            <div className="story-popup-content">
              <h2
                className="story-popup-city"
                style={{ color: CATEGORY_COLORS[activeStory.category] || "#e94560" }}
              >
                {activeStory.city}
              </h2>
              <h3 id="story-modal-title" className="story-popup-title">{activeStory.title}</h3>
              <p className="story-popup-description">{activeStory.description}</p>
              {activeStory.videoSrc && (
                <div className="story-popup-video">
                  <video
                    src={activeStory.videoSrc}
                    controls
                    autoPlay={!prefersReducedMotion()}
                    loop
                    muted
                    playsInline
                    poster={activeStory.poster?.large}
                    preload="metadata"
                    style={{ width: "100%", borderRadius: "10px" }}
                  />
                </div>
              )}
              {!activeStory.videoSrc && activeStory.videoUrl && (
                <div className="story-popup-video">
                  {playingStoryId === activeStory.id ? (
                    <iframe
                      src={getEmbeddedVideoUrl(activeStory.videoUrl, true)}
                      title={activeStory.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; fullscreen; gyroscope; picture-in-picture"
                      allowFullScreen
                      referrerPolicy="strict-origin-when-cross-origin"
                    />
                  ) : (
                    <button
                      type="button"
                      className="story-popup-video-start"
                      aria-label={`Play video: ${activeStory.title}`}
                      onClick={() => setPlayingStoryId(activeStory.id)}
                    >
                      {getHostedVideoThumbnail(activeStory.videoUrl) && (
                        <img
                          src={getHostedVideoThumbnail(activeStory.videoUrl)}
                          alt=""
                          loading="lazy"
                          referrerPolicy="no-referrer"
                        />
                      )}
                      <span className="story-popup-video-play" aria-hidden="true">
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
                      </span>
                    </button>
                  )}
                </div>
              )}
              {fullStoryUrl && (
                <a
                  href={fullStoryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="story-popup-link"
                >
                  View Full Story
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17L17 7"/><path d="M7 7h10v10"/></svg>
                </a>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
};

export default ClimateStoryMarkers;
