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

export const getHostedVideoThumbnail = (videoUrl?: string) => {
  const videoId = hostedVideoId(videoUrl);
  return videoId ? `https://www.dailymotion.com/thumbnail/video/${videoId}` : undefined;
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

/** Player URL for a hosted story video (Dailymotion or YouTube). */
export const getEmbeddedVideoUrl = (videoUrl?: string, autoplay = false) => {
  if (!videoUrl) return undefined;

  const params = new URLSearchParams();
  if (autoplay) params.set("autoplay", "1");

  const videoId = hostedVideoId(videoUrl);
  if (videoId) {
    const query = params.toString();
    return `https://www.dailymotion.com/embed/video/${videoId}${query ? `?${query}` : ""}`;
  }

  const youtubeId = youtubeVideoId(videoUrl);
  if (youtubeId) {
    params.set("rel", "0");
    params.set("modestbranding", "1");
    return `https://www.youtube-nocookie.com/embed/${youtubeId}?${params}`;
  }

  return videoUrl;
};
