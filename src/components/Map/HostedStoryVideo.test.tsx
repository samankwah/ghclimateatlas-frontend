import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const VIDEO = "https://www.dailymotion.com/video/x84j4ig";

const load = async (playerId: string) => {
  vi.resetModules();
  vi.doMock("../../config/features", () => ({ DAILYMOTION_PLAYER_ID: playerId, PUBLIC_SITE_ENABLED: false }));
  return (await import("./HostedStoryVideo")).default;
};

describe("HostedStoryVideo", () => {
  afterEach(cleanup);

  it("links to Dailymotion when no Player ID is configured", async () => {
    const HostedStoryVideo = await load("");
    render(<HostedStoryVideo title="Takoradi" videoUrl={VIDEO} />);
    const link = screen.getByRole("link", { name: /watch takoradi on dailymotion/i });
    expect(link.getAttribute("href")).toBe(VIDEO);
    expect(link.getAttribute("target")).toBe("_blank");
    expect(document.querySelector("iframe")).toBeNull();
  });

  it("loads the Player ID embed only after the play button is clicked", async () => {
    const HostedStoryVideo = await load("x1abc");
    render(<HostedStoryVideo title="Takoradi" videoUrl={VIDEO} />);
    expect(document.querySelector("iframe")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /play video: takoradi/i }));
    expect(document.querySelector("iframe")?.getAttribute("src")).toBe(
      "https://geo.dailymotion.com/player/x1abc.html?autoplay=1&video=x84j4ig",
    );
  });

  it("plays YouTube videos in the popup without a Dailymotion Player ID", async () => {
    const HostedStoryVideo = await load("");
    render(<HostedStoryVideo title="Kumasi" videoUrl="https://www.youtube.com/watch?v=FQ9reVu97MA" />);
    fireEvent.click(screen.getByRole("button", { name: /play video: kumasi/i }));
    expect(document.querySelector("iframe")?.getAttribute("src")).toBe(
      "https://www.youtube-nocookie.com/embed/FQ9reVu97MA?autoplay=1&rel=0&modestbranding=1",
    );
  });
});
