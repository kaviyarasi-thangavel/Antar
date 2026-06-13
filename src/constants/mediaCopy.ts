/**
 * Single source of truth for media + network error copy. One definition per
 * message so the audio, video, and AI layers can never drift apart. There are
 * exactly three user-facing strings; thumbnails degrade silently (no copy).
 */
export const MEDIA_COPY = {
  audioUnavailable: "This audio is not available",
  videoUnavailable: "This video is not available",
  network: "Couldn't connect. Check your internet.",
} as const;
