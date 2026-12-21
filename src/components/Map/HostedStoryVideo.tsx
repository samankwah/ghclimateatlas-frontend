import { useState } from "react";
import { getEmbeddedVideoUrl, getHostedVideoSiteName, getHostedVideoThumbnail } from "../../utils/storyMedia";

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
 * A story video hosted on YouTube or Dailymotion. It shows the thumbnail and
 * loads the player on click; when the video cannot be embedded (Dailymotion
 * without a Player ID answers 403 "Forbidden"), the thumbnail links to the
 * video's own page instead.
 */
const HostedStoryVideo = ({ title, videoUrl }: HostedStoryVideoProps) => {
  const [playing, setPlaying] = useState(false);
  const embedUrl = getEmbeddedVideoUrl(videoUrl, true);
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
      {playing ? (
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
          onClick={() => setPlaying(true)}
        >
          {thumbnail}
          <PlayBadge />
        </button>
      )}
    </div>
  );
};

export default HostedStoryVideo;
