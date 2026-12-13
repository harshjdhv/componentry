"use client";

import {
  ReflectionCarousel,
  type ReflectionCarouselItem,
} from "@workspace/ui/components/3d-reflection-carousel";

// Loops from Google DeepMind's Visualising AI collection on Pexels. Both hosts
// allow CORS, and the media stays out of the installable registry item.
export const reflectionCarouselItems: ReflectionCarouselItem[] = [
  {
    src: "https://images.pexels.com/videos/18069403/ai-artificial-intelligence-biodiversity-butterfly-18069403.jpeg?auto=compress&cs=tinysrgb&w=1280",
    video:
      "https://videos.pexels.com/video-files/18069403/18069403-hd_1280_720_24fps.mp4",
    alt: "A floating island of moss and wildflowers with a butterfly",
  },
  {
    src: "https://images.pexels.com/videos/18069804/ai-ai-art-artificial-intelligence-bard-18069804.jpeg?auto=compress&cs=tinysrgb&w=1280",
    video:
      "https://videos.pexels.com/video-files/18069804/18069804-hd_1280_720_24fps.mp4",
    alt: "A glass and amber cube filled with sliding coloured blocks",
  },
  {
    src: "https://images.pexels.com/videos/25744130/ai-artificial-intelligence-biology-computer-25744130.jpeg?auto=compress&cs=tinysrgb&w=1280",
    video:
      "https://videos.pexels.com/video-files/25744130/11904082_1280_720_24fps.mp4",
    alt: "Translucent glass molecules bending against a deep blue backdrop",
  },
  {
    src: "https://images.pexels.com/videos/18069472/ai-artificial-intelligence-computer-data-18069472.jpeg?auto=compress&cs=tinysrgb&w=1280",
    video:
      "https://videos.pexels.com/video-files/18069472/18069472-hd_1280_720_24fps.mp4",
    alt: "A DNA helix overgrown with leaves and pink roses",
  },
];

export function ThreeDReflectionCarouselPreview({
  items = reflectionCarouselItems,
}: {
  items?: ReflectionCarouselItem[];
}) {
  return (
    <div className="h-full w-full bg-black">
      <ReflectionCarousel
        items={items}
        theme="dark"
        ariaLabel="Editorial gallery"
      />
    </div>
  );
}
