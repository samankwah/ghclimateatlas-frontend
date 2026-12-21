export interface ClimateStory {
  id: string;
  city: string;
  lat: number;
  lng: number;
  title: string;
  category: string;
  videoSrc?: string;
  /** Still frames of videoSrc: shown on cards and while the video loads. */
  poster?: { small: string; large: string };
  videoUrl?: string;
  description: string;
  body: string;
  externalUrl?: string;
}
