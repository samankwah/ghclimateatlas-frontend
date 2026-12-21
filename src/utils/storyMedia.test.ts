import { describe, expect, it } from "vitest";
import { getEmbeddedVideoUrl, getHostedVideoSiteName, getHostedVideoThumbnail } from "./storyMedia";

const VIDEO = "https://www.dailymotion.com/video/x84j4ig";

describe("getEmbeddedVideoUrl", () => {
  it("does not embed Dailymotion without a Player ID (Dailymotion answers 403)", () => {
    expect(getEmbeddedVideoUrl(VIDEO, true, "")).toBeUndefined();
  });

  it("builds a Player ID embed URL", () => {
    expect(getEmbeddedVideoUrl(VIDEO, true, "x1abc")).toBe(
      "https://geo.dailymotion.com/player/x1abc.html?autoplay=1&video=x84j4ig",
    );
    expect(getEmbeddedVideoUrl(VIDEO, false, "x1abc")).toBe(
      "https://geo.dailymotion.com/player/x1abc.html?video=x84j4ig",
    );
  });

  it("rejects a malformed Player ID", () => {
    expect(getEmbeddedVideoUrl(VIDEO, false, "x1/../evil")).toBeUndefined();
  });

  it("embeds YouTube through youtube-nocookie", () => {
    expect(getEmbeddedVideoUrl("https://youtu.be/abc123", true, "")).toBe(
      "https://www.youtube-nocookie.com/embed/abc123?autoplay=1&rel=0&modestbranding=1",
    );
  });

  it("returns undefined for unknown hosts", () => {
    expect(getEmbeddedVideoUrl("https://example.com/video.mp4")).toBeUndefined();
  });
});

describe("getHostedVideoThumbnail", () => {
  it("points at Dailymotion's thumbnail endpoint", () => {
    expect(getHostedVideoThumbnail(VIDEO)).toBe("https://www.dailymotion.com/thumbnail/video/x84j4ig");
  });

  it("uses YouTube's thumbnail for YouTube videos", () => {
    expect(getHostedVideoThumbnail("https://www.youtube.com/watch?v=abc123")).toBe(
      "https://i.ytimg.com/vi/abc123/hqdefault.jpg",
    );
  });
});

describe("getHostedVideoSiteName", () => {
  it("names the host", () => {
    expect(getHostedVideoSiteName(VIDEO)).toBe("Dailymotion");
    expect(getHostedVideoSiteName("https://www.youtube.com/watch?v=abc123")).toBe("YouTube");
  });
});
