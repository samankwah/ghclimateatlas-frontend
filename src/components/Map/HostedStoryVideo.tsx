import { useState } from "react";
import { DAILYMOTION_PLAYER_ID } from "../../config/features";
import {
  getEmbeddedVideoUrl,
  getHostedVideoSiteName,
  getHostedVideoThumbnail,
  prefersReducedMotion,
} from "../../utils/storyMedia";

interface HostedStoryVideoProps {
  title: string;
  videoUrl: string;
}

const PlayBadge = () => (
  <span className="story-popup-video-play" aria-hidden="true">
    <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
  </span>
);

/**
 * A story video hosted on YouTube or Dailymotion. It starts playing muted as
 * the popup opens (browsers only autoplay without sound), like the local MP4
 * stories; with reduced motion requested, it shows the thumbnail and plays on
 * click, with sound. When the video cannot be embedded (Dailymotion
 * without a Player ID answers 403 "Forbidden"), the thumbnail links to the
 * video's own page instead.
 */
const HostedStoryVideo = ({ title, videoUrl }: HostedStoryVideoProps) => {
  // Read once per popup: the component is keyed by story.
  const [autoStart] = useState(() => !prefersReducedMotion());
  const [clicked, setClicked] = useState(false);
  const embedUrl = getEmbeddedVideoUrl(videoUrl, true, DAILYMOTION_PLAYER_ID, autoStart && !clicked);
  const thumbnailUrl = getHostedVideoThumbnail(videoUrl);
  const siteName = getHostedVideoSiteName(videoUrl);
  const thumbnail = thumbnailUrl && (
    <img src={thumbnailUrl} alt="" loading="lazy" referrerPolicy="no-referrer" />
  );

  if (!embedUrl) {
    return (
      <div className="story-popup-video">
        <a
          className="story-popup-video-start"
          href={videoUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Watch ${title} on ${siteName} (opens in a new tab)`}
        >
          {thumbnail}
          <PlayBadge />
          <span className="story-popup-video-external">Watch on {siteName} ↗</span>
        </a>
      </div>
    );
  }

  return (
    <div className="story-popup-video">
      {autoStart || clicked ? (
        <iframe
          src={embedUrl}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; fullscreen; gyroscope; picture-in-picture"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        <button
          type="button"
          className="story-popup-video-start"
          aria-label={`Play video: ${title}`}
          onClick={() => setClicked(true)}
        >
          {thumbnail}
          <PlayBadge />
        </button>
      )}
    </div>
  );
};

export default HostedStoryVideo;
