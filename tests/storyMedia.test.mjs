import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("every bundled story video has small and large WebP posters", async () => {
  const stories = await read("src/data/climateStories.ts");
  const videos = [...stories.matchAll(/videoSrc: (\w+)Video,\r?\n\s+poster: \{ small: (\w+), large: (\w+) \}/g)];
  assert.equal(videos.length, (stories.match(/videoSrc:/g) ?? []).length, "a videoSrc story is missing its poster");
  assert.equal(videos.length, 4);

  for (const match of stories.matchAll(/from "\.\.\/(assets\/story-posters\/[\w-]+\.webp)"/g)) {
    const { size } = await stat(new URL(`../src/${match[1]}`, import.meta.url));
    assert.ok(size < 120_000, `${match[1]} is ${size} bytes`);
  }
});

test("story cards and the case-study page show posters instead of loading the videos", async () => {
  const card = await read("src/components/PublicSite/StoryCard.tsx");
  assert.match(card, /const posterUrl = story\.poster\?\.small;/);
  assert.match(card, /story\.videoSrc && !posterUrl \?/);

  const pages = await read("src/components/PublicSite/PublicPages.tsx");
  assert.match(pages, /\{story\.poster \? \(\s*<img/);
});

test("video players show the poster while the video loads", async () => {
  assert.match(await read("src/components/PublicSite/StoryVideoModal.tsx"), /poster=\{story\.poster\?\.large\}/);
  assert.match(await read("src/components/Map/ClimateStoryMarkers.tsx"), /poster=\{activeStory\.poster\?\.large\}/);
});

test("every hosted story video is unique to its story", async () => {
  const source = await read("src/data/climateStories.ts");
  const urls = [...source.matchAll(/videoUrl:\s*"([^"]+)"/g)].map((m) => m[1]);
  assert.ok(urls.length > 0);
  assert.equal(new Set(urls).size, urls.length, `duplicate video URLs: ${urls}`);
});
