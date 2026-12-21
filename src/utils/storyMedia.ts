import { DAILYMOTION_PLAYER_ID } from "../config/features";

const hostedVideoId = (videoUrl?: string) => {
  if (!videoUrl) return undefined;

  try {
    const url = new URL(videoUrl);
    const host = url.hostname.replace(/^www\./, "");

    if (host === "dailymotion.com") {
      return url.pathname.match(/^\/video\/([^_/?]+)/)?.[1];
    }

    if (host === "dai.ly") {
      return url.pathname.split("/").filter(Boolean)[0];
    }
  } catch {
    return undefined;
  }

  return undefined;
};

const youtubeVideoId = (videoUrl: string) => {
  try {
    const url = new URL(videoUrl);
    const host = url.hostname.replace(/^www\./, "");
    if (host === "youtu.be") return url.pathname.slice(1) || undefined;
    if (host === "youtube.com" || host === "m.youtube.com") {
      if (url.pathname === "/watch") return url.searchParams.get("v") ?? undefined;
      if (url.pathname.startsWith("/embed/")) return url.pathname.split("/embed/")[1] || undefined;
    }
  } catch {
    return undefined;
  }
  return undefined;
};

export const getHostedVideoThumbnail = (videoUrl?: string) => {
  const videoId = hostedVideoId(videoUrl);
  if (videoId) return `https://www.dailymotion.com/thumbnail/video/${videoId}`;
  const youtubeId = videoUrl ? youtubeVideoId(videoUrl) : undefined;
  return youtubeId ? `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg` : undefined;
};

/** The site a hosted video lives on, for "Watch on …" labels. */
export const getHostedVideoSiteName = (videoUrl?: string) => {
  if (hostedVideoId(videoUrl)) return "Dailymotion";
  if (videoUrl && youtubeVideoId(videoUrl)) return "YouTube";
  return "the video site";
};


/**
 * Player URL for a hosted story video, or undefined when it cannot be
 * embedded: Dailymotion answers 403 "Forbidden" to embeds without a Player ID,
 * so without one, callers should link to the video page instead.
 */
export const getEmbeddedVideoUrl = (
  videoUrl?: string,
  autoplay = false,
  dailymotionPlayerId: string = DAILYMOTION_PLAYER_ID,
  muted = false,
) => {
  if (!videoUrl) return undefined;

  const params = new URLSearchParams();
  if (autoplay) params.set("autoplay", "1");

  const videoId = hostedVideoId(videoUrl);
  if (videoId) {
    if (!/^[a-z0-9]+$/i.test(dailymotionPlayerId)) return undefined;
    if (muted) params.set("mute", "true");
    params.set("video", videoId);
    return `https://geo.dailymotion.com/player/${dailymotionPlayerId}.html?${params}`;
  }

  const youtubeId = youtubeVideoId(videoUrl);
  if (youtubeId) {
    if (muted) params.set("mute", "1");
    params.set("rel", "0");
    params.set("modestbranding", "1");
    return `https://www.youtube-nocookie.com/embed/${youtubeId}?${params}`;
  }

  return undefined;
};

/** Whether the viewer asked the system to reduce motion (no autoplay then). */
export const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
