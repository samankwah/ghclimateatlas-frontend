import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const DAILYMOTION = "https://www.dailymotion.com/video/x84j4ig";
const YOUTUBE = "https://www.youtube.com/watch?v=FQ9reVu97MA";

const load = async (playerId: string, reducedMotion = false) => {
  vi.resetModules();
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reducedMotion && query.includes("reduce"),
  }));
  vi.doMock("../../config/features", () => ({ DAILYMOTION_PLAYER_ID: playerId, PUBLIC_SITE_ENABLED: false }));
  return (await import("./HostedStoryVideo")).default;
};

const iframeSrc = () => document.querySelector("iframe")?.getAttribute("src");

describe("HostedStoryVideo", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("autoplays YouTube videos muted when the popup opens", async () => {
    const HostedStoryVideo = await load("");
    render(<HostedStoryVideo title="Kumasi" videoUrl={YOUTUBE} />);
    expect(iframeSrc()).toBe(
      "https://www.youtube-nocookie.com/embed/FQ9reVu97MA?autoplay=1&mute=1&rel=0&modestbranding=1",
    );
  });

  it("waits for a click, then plays with sound, when reduced motion is requested", async () => {
    const HostedStoryVideo = await load("", true);
    render(<HostedStoryVideo title="Kumasi" videoUrl={YOUTUBE} />);
    expect(iframeSrc()).toBeUndefined();
    fireEvent.click(screen.getByRole("button", { name: /play video: kumasi/i }));
    expect(iframeSrc()).toBe(
      "https://www.youtube-nocookie.com/embed/FQ9reVu97MA?autoplay=1&rel=0&modestbranding=1",
    );
  });

  it("autoplays Dailymotion muted through the Player ID embed", async () => {
    const HostedStoryVideo = await load("x1abc");
    render(<HostedStoryVideo title="Takoradi" videoUrl={DAILYMOTION} />);
    expect(iframeSrc()).toBe(
      "https://geo.dailymotion.com/player/x1abc.html?autoplay=1&mute=true&video=x84j4ig",
    );
  });

  it("links to Dailymotion when no Player ID is configured", async () => {
    const HostedStoryVideo = await load("");
    render(<HostedStoryVideo title="Takoradi" videoUrl={DAILYMOTION} />);
    const link = screen.getByRole("link", { name: /watch takoradi on dailymotion/i });
    expect(link.getAttribute("href")).toBe(DAILYMOTION);
    expect(link.getAttribute("target")).toBe("_blank");
    expect(iframeSrc()).toBeUndefined();
  });
});
