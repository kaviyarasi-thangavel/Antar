import type { MoodId } from "@/constants/moods";
import { supabase } from "@/lib/supabase/client";

export interface Recommendation {
  id: string;
  moodId: MoodId;
  type: "audio" | "video";
  title: string;
  duration: string;
  audioUrl: string;
  coverColor: string;
  coverImage?: string;
  youtubeId?: string;
  curationNote?: string;
}

// Unsplash CC0 photos matched to mood vibes. Swap individually if any 404 —
// the pattern is /photo-XXXX?w=400&q=80 for any Unsplash photo.
const MOOD_COVER_IMAGES: Record<MoodId, string> = {
  calm: "https://images.unsplash.com/photo-1518495973542-4542c06a5843?w=400&q=80",
  stressed: "https://images.unsplash.com/photo-1502082553048-f009c37129b9?w=400&q=80",
  anxious: "https://images.unsplash.com/photo-1519681393784-d120267933ba?w=400&q=80",
  happy: "https://images.unsplash.com/photo-1490750967868-88aa4486c946?w=400&q=80",
  angry: "https://images.unsplash.com/photo-1519681393784-d120267933ba?w=400&q=80",
  tired: "https://images.unsplash.com/photo-1532978879514-6cb1f7e0e1eb?w=400&q=80",
};

// Mood-matched royalty-free audio (Pixabay CC0 — free for commercial use,
// no attribution required). Pool gives each mood 4 distinct tracks so the
// recommendations round-robin through them. When real audio is curated, swap
// these for Supabase-hosted URLs.
const TRACK_AMBIENT_PIANO_1 =
  "https://cdn.pixabay.com/audio/2022/05/27/audio_1808fbf07a.mp3"; // ~3 min calm piano
const TRACK_AMBIENT_PIANO_2 =
  "https://cdn.pixabay.com/audio/2022/10/30/audio_946bc18cf3.mp3"; // ambient
const TRACK_MEDITATION =
  "https://cdn.pixabay.com/audio/2022/03/15/audio_8cb749e90b.mp3"; // meditation
const TRACK_RAIN =
  "https://cdn.pixabay.com/audio/2022/03/10/audio_d7a3e3d9ad.mp3"; // rain ambient
const TRACK_NATURE =
  "https://cdn.pixabay.com/audio/2024/02/18/audio_a8c4e9fb12.mp3"; // nature sounds
const TRACK_FOREST =
  "https://cdn.pixabay.com/audio/2022/11/22/audio_febc908b8a.mp3"; // forest

const MOOD_AUDIO: Record<MoodId, string[]> = {
  calm: [TRACK_AMBIENT_PIANO_1, TRACK_AMBIENT_PIANO_2, TRACK_MEDITATION, TRACK_FOREST],
  stressed: [TRACK_AMBIENT_PIANO_2, TRACK_RAIN, TRACK_MEDITATION, TRACK_NATURE],
  anxious: [TRACK_MEDITATION, TRACK_RAIN, TRACK_AMBIENT_PIANO_1, TRACK_FOREST],
  happy: [TRACK_AMBIENT_PIANO_2, TRACK_NATURE, TRACK_AMBIENT_PIANO_1, TRACK_FOREST],
  angry: [TRACK_RAIN, TRACK_MEDITATION, TRACK_AMBIENT_PIANO_2, TRACK_FOREST],
  tired: [TRACK_AMBIENT_PIANO_1, TRACK_AMBIENT_PIANO_2, TRACK_FOREST, TRACK_MEDITATION],
};

function pickAudioForMood(moodId: MoodId, index: number): string {
  const pool = MOOD_AUDIO[moodId];
  return pool[index % pool.length];
}

// Mood cover-color used for the 48 curation-placeholder videos.
const PLACEHOLDER_COVER: Record<MoodId, string> = {
  calm: "#6BB6C4",
  stressed: "#F08070",
  anxious: "#F4B860",
  happy: "#7ED4A8",
  angry: "#E06868",
  tired: "#8FA0C4",
};

const REPLACE = "REPLACE_ME";

const RAW_RECOMMENDATIONS: Omit<Recommendation, "audioUrl">[] = [
  // CALM — protect the steady state
  { id: "calm_1", moodId: "calm", type: "audio", title: "Gratitude reflection", duration: "5 min", coverColor: "#3A8FA0" },
  { id: "calm_2", moodId: "calm", type: "video", title: "Mindful walking guide", duration: "8 min", coverColor: "#4FA878", youtubeId: "inpok4MKVLM" },
  { id: "calm_3", moodId: "calm", type: "audio", title: "Soft piano focus", duration: "20 min", coverColor: "#5870A0" },
  { id: "calm_4", moodId: "calm", type: "video", title: "Sunset breathing", duration: "6 min", coverColor: "#2C8F86", youtubeId: "O-6f5wQXSu8" },

  // STRESSED — cool tones, lower the temperature
  { id: "stress_1", moodId: "stressed", type: "audio", title: "4-7-8 breathing session", duration: "4 min", coverColor: "#3A8FA0" },
  { id: "stress_2", moodId: "stressed", type: "video", title: "Quick stress relief", duration: "5 min", coverColor: "#5870A0", youtubeId: "1ZYbU82GVz4" },
  { id: "stress_3", moodId: "stressed", type: "audio", title: "Ocean waves", duration: "15 min", coverColor: "#2C8F86" },
  { id: "stress_4", moodId: "stressed", type: "video", title: "Tension release stretch", duration: "7 min", coverColor: "#6BB6C4", youtubeId: "aXItOY0sLRY" },

  // ANXIOUS — grounding greens
  { id: "anx_1", moodId: "anxious", type: "audio", title: "5-4-3-2-1 grounding", duration: "3 min", coverColor: "#4FA878" },
  { id: "anx_2", moodId: "anxious", type: "video", title: "Anxiety relief meditation", duration: "10 min", coverColor: "#3A8FA0", youtubeId: "ZToicYcHIOU" },
  { id: "anx_3", moodId: "anxious", type: "audio", title: "Forest sounds", duration: "20 min", coverColor: "#4FA878" },
  { id: "anx_4", moodId: "anxious", type: "video", title: "Body scan for anxiety", duration: "8 min", coverColor: "#5870A0", youtubeId: "inpok4MKVLM" },

  // HAPPY — warm amber, sustain the lift
  { id: "hap_1", moodId: "happy", type: "audio", title: "Gratitude journal prompt", duration: "3 min", coverColor: "#C88830" },
  { id: "hap_2", moodId: "happy", type: "video", title: "Joyful movement", duration: "6 min", coverColor: "#F4B860", youtubeId: "O-6f5wQXSu8" },
  { id: "hap_3", moodId: "happy", type: "audio", title: "Uplifting ambient", duration: "15 min", coverColor: "#4FA878" },
  { id: "hap_4", moodId: "happy", type: "video", title: "Sharing joy meditation", duration: "5 min", coverColor: "#C88830", youtubeId: "1ZYbU82GVz4" },

  // ANGRY — cooling blues to release the heat
  { id: "ang_1", moodId: "angry", type: "audio", title: "Physiological sigh practice", duration: "3 min", coverColor: "#3A8FA0" },
  { id: "ang_2", moodId: "angry", type: "video", title: "Anger release breathing", duration: "6 min", coverColor: "#5870A0", youtubeId: "aXItOY0sLRY" },
  { id: "ang_3", moodId: "angry", type: "audio", title: "Rain on roof", duration: "20 min", coverColor: "#5870A0" },
  { id: "ang_4", moodId: "angry", type: "video", title: "Cooling visualization", duration: "8 min", coverColor: "#3A8FA0", youtubeId: "ZToicYcHIOU" },

  // TIRED — deep indigo, gentle reset
  { id: "tir_1", moodId: "tired", type: "audio", title: "Energy restore breathing", duration: "4 min", coverColor: "#5870A0" },
  { id: "tir_2", moodId: "tired", type: "video", title: "Quick power nap guide", duration: "10 min", coverColor: "#3A8FA0", youtubeId: "inpok4MKVLM" },
  { id: "tir_3", moodId: "tired", type: "audio", title: "Brown noise focus", duration: "25 min", coverColor: "#5870A0" },
  { id: "tir_4", moodId: "tired", type: "video", title: "Evening wind-down", duration: "12 min", coverColor: "#6BB6C4", youtubeId: "O-6f5wQXSu8" },

  // ---------- CURATION PLACEHOLDERS — 8 video slots per mood ----------
  // youtubeId = "REPLACE_ME" → filtered out by getValidVideoRecommendations
  // until the user pastes a real YouTube videoId. See /CURATION_NOTES.md.

  // CALM (8)
  { id: "v-calm-1", moodId: "calm", type: "video", title: "Forest Walk Meditation", duration: "10 min", coverColor: PLACEHOLDER_COVER.calm, youtubeId: REPLACE, curationNote: "Slow guided meditation in a nature setting, gentle voice, 8–12 min" },
  { id: "v-calm-2", moodId: "calm", type: "video", title: "Mindful Breathing", duration: "5 min", coverColor: PLACEHOLDER_COVER.calm, youtubeId: REPLACE, curationNote: "Short breathing exercise, clear instructions, no music or soft ambient" },
  { id: "v-calm-3", moodId: "calm", type: "video", title: "Body Scan Relaxation", duration: "15 min", coverColor: PLACEHOLDER_COVER.calm, youtubeId: REPLACE, curationNote: "Progressive body scan, gentle voice, suitable for evening" },
  { id: "v-calm-4", moodId: "calm", type: "video", title: "Ocean Waves with Visualization", duration: "12 min", coverColor: PLACEHOLDER_COVER.calm, youtubeId: REPLACE, curationNote: "Guided imagery paired with ocean ambience, 10–15 min" },
  { id: "v-calm-5", moodId: "calm", type: "video", title: "Loving-Kindness Practice", duration: "10 min", coverColor: PLACEHOLDER_COVER.calm, youtubeId: REPLACE, curationNote: "Metta / loving-kindness meditation, warm tone, 8–10 min" },
  { id: "v-calm-6", moodId: "calm", type: "video", title: "5-Minute Reset", duration: "5 min", coverColor: PLACEHOLDER_COVER.calm, youtubeId: REPLACE, curationNote: "Quick mindful break, simple structure, around 5 min" },
  { id: "v-calm-7", moodId: "calm", type: "video", title: "Slow Mountain Hike", duration: "12 min", coverColor: PLACEHOLDER_COVER.calm, youtubeId: REPLACE, curationNote: "Nature footage with calming narration or ambient only, 10–15 min" },
  { id: "v-calm-8", moodId: "calm", type: "video", title: "Sunset Reflection", duration: "10 min", coverColor: PLACEHOLDER_COVER.calm, youtubeId: REPLACE, curationNote: "Reflective meditation paired with sunset visuals, 8–12 min" },

  // STRESSED (8)
  { id: "v-stressed-1", moodId: "stressed", type: "video", title: "Quick Stress Relief", duration: "5 min", coverColor: PLACEHOLDER_COVER.stressed, youtubeId: REPLACE, curationNote: "Practical 5-min stress reset, clear instructions, low-key delivery" },
  { id: "v-stressed-2", moodId: "stressed", type: "video", title: "4-7-8 Breathing Guide", duration: "6 min", coverColor: PLACEHOLDER_COVER.stressed, youtubeId: REPLACE, curationNote: "Specifically the 4-7-8 method, 5–8 min, calm pacing" },
  { id: "v-stressed-3", moodId: "stressed", type: "video", title: "Tension Release", duration: "10 min", coverColor: PLACEHOLDER_COVER.stressed, youtubeId: REPLACE, curationNote: "Progressive muscle relaxation, ~10 min, slow tempo" },
  { id: "v-stressed-4", moodId: "stressed", type: "video", title: "Workday Reset", duration: "4 min", coverColor: PLACEHOLDER_COVER.stressed, youtubeId: REPLACE, curationNote: "Short break for office/desk workers, 3–5 min, sit-friendly" },
  { id: "v-stressed-5", moodId: "stressed", type: "video", title: "Letting Go Meditation", duration: "12 min", coverColor: PLACEHOLDER_COVER.stressed, youtubeId: REPLACE, curationNote: "Guided meditation focused on release, 10–15 min" },
  { id: "v-stressed-6", moodId: "stressed", type: "video", title: "Calming Visualization", duration: "10 min", coverColor: PLACEHOLDER_COVER.stressed, youtubeId: REPLACE, curationNote: "Peaceful imagery (beach, lake, forest), 8–12 min" },
  { id: "v-stressed-7", moodId: "stressed", type: "video", title: "Stress Ball Technique", duration: "4 min", coverColor: PLACEHOLDER_COVER.stressed, youtubeId: REPLACE, curationNote: "Physical grounding exercise with simple movement, under 5 min" },
  { id: "v-stressed-8", moodId: "stressed", type: "video", title: "3-Minute Pause", duration: "3 min", coverColor: PLACEHOLDER_COVER.stressed, youtubeId: REPLACE, curationNote: "Ultra-short reset, ideal mid-task, exactly 3 min" },

  // ANXIOUS (8)
  { id: "v-anxious-1", moodId: "anxious", type: "video", title: "Grounding Exercise", duration: "6 min", coverColor: PLACEHOLDER_COVER.anxious, youtubeId: REPLACE, curationNote: "Simple grounding technique, calm voice, 5–8 min" },
  { id: "v-anxious-2", moodId: "anxious", type: "video", title: "Anxiety Relief Breathing", duration: "8 min", coverColor: PLACEHOLDER_COVER.anxious, youtubeId: REPLACE, curationNote: "Slow breathwork specifically for anxiety, 5–10 min" },
  { id: "v-anxious-3", moodId: "anxious", type: "video", title: "5-4-3-2-1 Senses", duration: "5 min", coverColor: PLACEHOLDER_COVER.anxious, youtubeId: REPLACE, curationNote: "The 5-4-3-2-1 sensory grounding technique, around 5 min" },
  { id: "v-anxious-4", moodId: "anxious", type: "video", title: "Calming Affirmations", duration: "6 min", coverColor: PLACEHOLDER_COVER.anxious, youtubeId: REPLACE, curationNote: "Gentle affirmations for anxious moments, 5–8 min, soft voice" },
  { id: "v-anxious-5", moodId: "anxious", type: "video", title: "Worry Set-Aside", duration: "9 min", coverColor: PLACEHOLDER_COVER.anxious, youtubeId: REPLACE, curationNote: "Cognitive technique to park worries, 8–10 min" },
  { id: "v-anxious-6", moodId: "anxious", type: "video", title: "Slow Down Your Heart", duration: "7 min", coverColor: PLACEHOLDER_COVER.anxious, youtubeId: REPLACE, curationNote: "Coherent breathing or HRV-style guidance, 5–10 min" },
  { id: "v-anxious-7", moodId: "anxious", type: "video", title: "Box Breathing Guide", duration: "5 min", coverColor: PLACEHOLDER_COVER.anxious, youtubeId: REPLACE, curationNote: "Box / square breathing pattern (4-4-4-4), around 5 min" },
  { id: "v-anxious-8", moodId: "anxious", type: "video", title: "Safe Space Visualization", duration: "10 min", coverColor: PLACEHOLDER_COVER.anxious, youtubeId: REPLACE, curationNote: "Imagined safe place, vivid imagery, around 10 min" },

  // HAPPY (8)
  { id: "v-happy-1", moodId: "happy", type: "video", title: "Gratitude Practice", duration: "6 min", coverColor: PLACEHOLDER_COVER.happy, youtubeId: REPLACE, curationNote: "Guided gratitude reflection, warm tone, 5–8 min" },
  { id: "v-happy-2", moodId: "happy", type: "video", title: "Savoring This Moment", duration: "5 min", coverColor: PLACEHOLDER_COVER.happy, youtubeId: REPLACE, curationNote: "Present-moment savoring practice, around 5 min" },
  { id: "v-happy-3", moodId: "happy", type: "video", title: "Joyful Movement", duration: "8 min", coverColor: PLACEHOLDER_COVER.happy, youtubeId: REPLACE, curationNote: "Light dance / movement to upbeat instrumental, 5–10 min" },
  { id: "v-happy-4", moodId: "happy", type: "video", title: "Energy Boost Yoga", duration: "12 min", coverColor: PLACEHOLDER_COVER.happy, youtubeId: REPLACE, curationNote: "Energising yoga sequence, 10–15 min" },
  { id: "v-happy-5", moodId: "happy", type: "video", title: "Uplifting Affirmations", duration: "5 min", coverColor: PLACEHOLDER_COVER.happy, youtubeId: REPLACE, curationNote: "Positive affirmations, bright tone, around 5 min" },
  { id: "v-happy-6", moodId: "happy", type: "video", title: "Sharing Joy Meditation", duration: "9 min", coverColor: PLACEHOLDER_COVER.happy, youtubeId: REPLACE, curationNote: "Compassion / loving-kindness with focus on joy, 8–10 min" },
  { id: "v-happy-7", moodId: "happy", type: "video", title: "Celebration of Now", duration: "6 min", coverColor: PLACEHOLDER_COVER.happy, youtubeId: REPLACE, curationNote: "Mindful celebration practice, 5–8 min" },
  { id: "v-happy-8", moodId: "happy", type: "video", title: "Morning Sunshine", duration: "7 min", coverColor: PLACEHOLDER_COVER.happy, youtubeId: REPLACE, curationNote: "Bright morning practice with light visualisation, 5–8 min" },

  // ANGRY (8)
  { id: "v-angry-1", moodId: "angry", type: "video", title: "Anger Release Breathing", duration: "6 min", coverColor: PLACEHOLDER_COVER.angry, youtubeId: REPLACE, curationNote: "Long exhale-focused breathing, 5–8 min" },
  { id: "v-angry-2", moodId: "angry", type: "video", title: "Cool Down Meditation", duration: "9 min", coverColor: PLACEHOLDER_COVER.angry, youtubeId: REPLACE, curationNote: "Guided meditation to cool intense emotion, 8–10 min" },
  { id: "v-angry-3", moodId: "angry", type: "video", title: "Walking Off Frustration", duration: "8 min", coverColor: PLACEHOLDER_COVER.angry, youtubeId: REPLACE, curationNote: "Mindful walking, can be indoor or outdoor, 5–10 min" },
  { id: "v-angry-4", moodId: "angry", type: "video", title: "Body Tension Release", duration: "10 min", coverColor: PLACEHOLDER_COVER.angry, youtubeId: REPLACE, curationNote: "PMR or stretches focused on jaw/shoulders, around 10 min" },
  { id: "v-angry-5", moodId: "angry", type: "video", title: "Anger Reset", duration: "4 min", coverColor: PLACEHOLDER_COVER.angry, youtubeId: REPLACE, curationNote: "Quick reset for hot moments, 3–5 min" },
  { id: "v-angry-6", moodId: "angry", type: "video", title: "Channeling Energy", duration: "8 min", coverColor: PLACEHOLDER_COVER.angry, youtubeId: REPLACE, curationNote: "Productive redirection of anger energy, around 8 min" },
  { id: "v-angry-7", moodId: "angry", type: "video", title: "Forgiveness Practice", duration: "12 min", coverColor: PLACEHOLDER_COVER.angry, youtubeId: REPLACE, curationNote: "Gentle forgiveness meditation, 10–15 min" },
  { id: "v-angry-8", moodId: "angry", type: "video", title: "Mountain Stillness", duration: "10 min", coverColor: PLACEHOLDER_COVER.angry, youtubeId: REPLACE, curationNote: "Mountain meditation for grounded strength, around 10 min" },

  // TIRED (8)
  { id: "v-tired-1", moodId: "tired", type: "video", title: "Energy Recharge", duration: "6 min", coverColor: PLACEHOLDER_COVER.tired, youtubeId: REPLACE, curationNote: "Light energising breathwork (no overstimulation), 5–8 min" },
  { id: "v-tired-2", moodId: "tired", type: "video", title: "Sleep Wind-Down", duration: "12 min", coverColor: PLACEHOLDER_COVER.tired, youtubeId: REPLACE, curationNote: "Evening prep meditation, dim and slow, 10–15 min" },
  { id: "v-tired-3", moodId: "tired", type: "video", title: "Gentle Yoga for Fatigue", duration: "12 min", coverColor: PLACEHOLDER_COVER.tired, youtubeId: REPLACE, curationNote: "Restorative yin-style yoga, 10–15 min" },
  { id: "v-tired-4", moodId: "tired", type: "video", title: "Restorative Breathing", duration: "7 min", coverColor: PLACEHOLDER_COVER.tired, youtubeId: REPLACE, curationNote: "Coherent or slow breathing, 5–10 min" },
  { id: "v-tired-5", moodId: "tired", type: "video", title: "Power Nap Guide", duration: "15 min", coverColor: PLACEHOLDER_COVER.tired, youtubeId: REPLACE, curationNote: "10–20 min guided nap with gentle wake-up" },
  { id: "v-tired-6", moodId: "tired", type: "video", title: "Soft Body Stretch", duration: "8 min", coverColor: PLACEHOLDER_COVER.tired, youtubeId: REPLACE, curationNote: "Gentle stretching, no exertion, 5–10 min" },
  { id: "v-tired-7", moodId: "tired", type: "video", title: "End of Day Reset", duration: "9 min", coverColor: PLACEHOLDER_COVER.tired, youtubeId: REPLACE, curationNote: "Reflective close-of-day meditation, 8–10 min" },
  { id: "v-tired-8", moodId: "tired", type: "video", title: "Slow Awakening", duration: "6 min", coverColor: PLACEHOLDER_COVER.tired, youtubeId: REPLACE, curationNote: "Slow morning rise practice, 5–8 min" },
];

const moodIndices: Partial<Record<MoodId, number>> = {};
export const RECOMMENDATIONS: Recommendation[] = RAW_RECOMMENDATIONS.map((r) => {
  const index = moodIndices[r.moodId] ?? 0;
  moodIndices[r.moodId] = index + 1;
  const hasRealYouTube = r.type === "video" && !!r.youtubeId && r.youtubeId !== REPLACE;
  return {
    ...r,
    audioUrl: pickAudioForMood(r.moodId, index),
    coverImage: hasRealYouTube
      ? `https://img.youtube.com/vi/${r.youtubeId}/hqdefault.jpg`
      : MOOD_COVER_IMAGES[r.moodId],
  };
});

export function getRecommendationsForMood(moodId: MoodId): Recommendation[] {
  return RECOMMENDATIONS.filter((r) => r.moodId === moodId);
}

/**
 * One mood-matched audio track for Home, rotated PER DAY. `dayIndex` is
 * Math.floor(Date.now() / 86_400_000) — stable within a day, advances tomorrow.
 *
 * Filenames are GENERATED from a strict, regular pattern (no hand-listed
 * strings to mistype): audio/{mood}/{mood}-{n}.mp3, n = 1..3 (lowercase,
 * hyphen, .mp3). The URL is resolved via getPublicUrl (mirrors the avatars
 * pattern in profiles.ts) — never hand-built. Callers pass the recent mood, or
 * "calm" as the fallback.
 */
export function getAudioTrackForMood(
  moodId: MoodId,
  dayIndex: number,
): Recommendation {
  const n = (dayIndex % 3) + 1; // 1, 2, or 3
  const file = `${moodId}-${n}.mp3`; // e.g. anxious-2.mp3
  const { data } = supabase.storage
    .from("audio")
    .getPublicUrl(`${moodId}/${file}`);
  const title = `${moodId.charAt(0).toUpperCase()}${moodId.slice(1)} ${n}`;
  return {
    id: `audio-${moodId}-${n}`,
    moodId,
    type: "audio",
    title,
    duration: "5 min",
    audioUrl: data.publicUrl,
    coverColor: PLACEHOLDER_COVER[moodId],
    coverImage: MOOD_COVER_IMAGES[moodId],
  };
}

// Curation-aware filter. Hides video entries whose youtubeId is still the
// "REPLACE_ME" placeholder so un-curated rows never render in the UI.
export function getValidVideoRecommendations(moodId: MoodId): Recommendation[] {
  return RECOMMENDATIONS.filter(
    (r) =>
      r.moodId === moodId &&
      r.type === "video" &&
      !!r.youtubeId &&
      r.youtubeId !== REPLACE,
  );
}
