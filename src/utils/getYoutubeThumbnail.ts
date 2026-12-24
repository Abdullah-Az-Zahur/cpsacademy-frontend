import { getYoutubeVideoId } from "@/utils/youtube";

export function getYoutubeThumbnail(url: string) {
  const videoId = getYoutubeVideoId(url);
  return videoId ? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg` : "";
}
