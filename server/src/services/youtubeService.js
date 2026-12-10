import { env } from "../config/env.js";
import * as videoModel from "../models/videoModel.js";

const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const YOUTUBE_SEARCH_URL = "https://www.googleapis.com/youtube/v3/search";

export function normalizeTopicQuery(topicName, subjectName = "") {
  return `${subjectName} ${topicName}`
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function buildSafeSearchUrl(query) {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}

function buildSuggestedLectures(topicName, subjectName) {
  const prefix = subjectName ? `${subjectName} ` : "";
  return [
    {
      id: "concept",
      title: `${topicName} — Full Concept Lecture`,
      category: "Concept Lecture",
      watchUrl: buildSafeSearchUrl(`${prefix}${topicName} full lecture explanation`),
    },
    {
      id: "examples",
      title: `${topicName} — Solved Problems & Numericals`,
      category: "Worked Examples",
      watchUrl: buildSafeSearchUrl(`${prefix}${topicName} solved examples problems`),
    },
    {
      id: "revision",
      title: `${topicName} — One-Shot Quick Revision`,
      category: "Quick Revision",
      watchUrl: buildSafeSearchUrl(`${prefix}${topicName} one shot revision`),
    },
  ];
}

export async function getVideosForTopic({ topicName, subjectName }) {
  const queryKey = normalizeTopicQuery(topicName, subjectName);
  const searchUrl = buildSafeSearchUrl(`${queryKey} lecture tutorial`);
  const suggestedLectures = buildSuggestedLectures(topicName, subjectName);

  const cached = await videoModel.findCachedVideos(queryKey);
  if (cached && cached.fetchedAt) {
    const ageMs = Date.now() - new Date(cached.fetchedAt).getTime();
    if (ageMs < CACHE_TTL_MS) {
      return {
        source: "cache",
        queryKey,
        videos: cached.videos,
        suggestedLectures,
        searchUrl,
      };
    }
  }

  if (!env.youtubeApiKey) {
    return {
      source: "fallback",
      queryKey,
      videos: [],
      suggestedLectures,
      searchUrl,
      message: "Showing curated YouTube lecture links (add YOUTUBE_API_KEY in server/.env for inline video previews).",
    };
  }

  try {
    const params = new URLSearchParams({
      part: "snippet",
      type: "video",
      maxResults: "4",
      safeSearch: "strict",
      videoEmbeddable: "true",
      q: `${queryKey} tutorial`,
      key: env.youtubeApiKey,
    });

    const response = await fetch(`${YOUTUBE_SEARCH_URL}?${params.toString()}`, {
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      throw new Error(`YouTube API status ${response.status}`);
    }

    const data = await response.json();
    const videos = (data.items || [])
      .filter((item) => item?.id?.videoId)
      .map((item) => ({
        videoId: item.id.videoId,
        title: item.snippet?.title || "Study video",
        channelTitle: item.snippet?.channelTitle || "",
        thumbnailUrl: item.snippet?.thumbnails?.medium?.url || "",
        watchUrl: `https://www.youtube.com/watch?v=${item.id.videoId}`,
      }));

    await videoModel.upsertCachedVideos(queryKey, videos, Date.now());

    return {
      source: "youtube",
      queryKey,
      videos,
      suggestedLectures,
      searchUrl,
    };
  } catch {
    return {
      source: "fallback",
      queryKey,
      videos: [],
      suggestedLectures,
      searchUrl,
      message: "YouTube API unavailable right now; use the curated topic lecture links below.",
    };
  }
}
