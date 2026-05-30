# Video Curation Checklist

48 videos to find on YouTube. For each, paste the videoId (the part after `v=`
in the URL) into the matching entry in `/src/lib/recommendations/content.ts`.

Until a slot is filled, the placeholder `youtubeId: "REPLACE_ME"` keeps the row
hidden — `getValidVideoRecommendations` filters it out everywhere it's used
(home Watch carousel, Anchor chat suggestions).

## How to find a videoId

Open the video on YouTube. The URL looks like:

```
https://www.youtube.com/watch?v=ABC123xyz
```

The videoId is `ABC123xyz` — paste that into the `youtubeId` field for the
matching entry. Short URLs (`youtu.be/ABC123xyz`) work the same way.

## Curation checklist

Check off each slot as you fill it in. The ID column is the `id` field in
`content.ts` — search for it in the file.

### CALM (8 videos)
- [ ] `v-calm-1` — Forest Walk Meditation — Slow guided meditation in a nature setting, gentle voice, 8–12 min
- [ ] `v-calm-2` — Mindful Breathing — Short breathing exercise, clear instructions, no music or soft ambient
- [ ] `v-calm-3` — Body Scan Relaxation — Progressive body scan, gentle voice, suitable for evening
- [ ] `v-calm-4` — Ocean Waves with Visualization — Guided imagery paired with ocean ambience, 10–15 min
- [ ] `v-calm-5` — Loving-Kindness Practice — Metta / loving-kindness meditation, warm tone, 8–10 min
- [ ] `v-calm-6` — 5-Minute Reset — Quick mindful break, simple structure, around 5 min
- [ ] `v-calm-7` — Slow Mountain Hike — Nature footage with calming narration or ambient only, 10–15 min
- [ ] `v-calm-8` — Sunset Reflection — Reflective meditation paired with sunset visuals, 8–12 min

### STRESSED (8 videos)
- [ ] `v-stressed-1` — Quick Stress Relief — Practical 5-min stress reset, clear instructions, low-key delivery
- [ ] `v-stressed-2` — 4-7-8 Breathing Guide — Specifically the 4-7-8 method, 5–8 min, calm pacing
- [ ] `v-stressed-3` — Tension Release — Progressive muscle relaxation, ~10 min, slow tempo
- [ ] `v-stressed-4` — Workday Reset — Short break for office/desk workers, 3–5 min, sit-friendly
- [ ] `v-stressed-5` — Letting Go Meditation — Guided meditation focused on release, 10–15 min
- [ ] `v-stressed-6` — Calming Visualization — Peaceful imagery (beach, lake, forest), 8–12 min
- [ ] `v-stressed-7` — Stress Ball Technique — Physical grounding exercise with simple movement, under 5 min
- [ ] `v-stressed-8` — 3-Minute Pause — Ultra-short reset, ideal mid-task, exactly 3 min

### ANXIOUS (8 videos)
- [ ] `v-anxious-1` — Grounding Exercise — Simple grounding technique, calm voice, 5–8 min
- [ ] `v-anxious-2` — Anxiety Relief Breathing — Slow breathwork specifically for anxiety, 5–10 min
- [ ] `v-anxious-3` — 5-4-3-2-1 Senses — The 5-4-3-2-1 sensory grounding technique, around 5 min
- [ ] `v-anxious-4` — Calming Affirmations — Gentle affirmations for anxious moments, 5–8 min, soft voice
- [ ] `v-anxious-5` — Worry Set-Aside — Cognitive technique to park worries, 8–10 min
- [ ] `v-anxious-6` — Slow Down Your Heart — Coherent breathing or HRV-style guidance, 5–10 min
- [ ] `v-anxious-7` — Box Breathing Guide — Box / square breathing pattern (4-4-4-4), around 5 min
- [ ] `v-anxious-8` — Safe Space Visualization — Imagined safe place, vivid imagery, around 10 min

### HAPPY (8 videos)
- [ ] `v-happy-1` — Gratitude Practice — Guided gratitude reflection, warm tone, 5–8 min
- [ ] `v-happy-2` — Savoring This Moment — Present-moment savoring practice, around 5 min
- [ ] `v-happy-3` — Joyful Movement — Light dance / movement to upbeat instrumental, 5–10 min
- [ ] `v-happy-4` — Energy Boost Yoga — Energising yoga sequence, 10–15 min
- [ ] `v-happy-5` — Uplifting Affirmations — Positive affirmations, bright tone, around 5 min
- [ ] `v-happy-6` — Sharing Joy Meditation — Compassion / loving-kindness with focus on joy, 8–10 min
- [ ] `v-happy-7` — Celebration of Now — Mindful celebration practice, 5–8 min
- [ ] `v-happy-8` — Morning Sunshine — Bright morning practice with light visualisation, 5–8 min

### ANGRY (8 videos)
- [ ] `v-angry-1` — Anger Release Breathing — Long exhale-focused breathing, 5–8 min
- [ ] `v-angry-2` — Cool Down Meditation — Guided meditation to cool intense emotion, 8–10 min
- [ ] `v-angry-3` — Walking Off Frustration — Mindful walking, can be indoor or outdoor, 5–10 min
- [ ] `v-angry-4` — Body Tension Release — PMR or stretches focused on jaw/shoulders, around 10 min
- [ ] `v-angry-5` — Anger Reset — Quick reset for hot moments, 3–5 min
- [ ] `v-angry-6` — Channeling Energy — Productive redirection of anger energy, around 8 min
- [ ] `v-angry-7` — Forgiveness Practice — Gentle forgiveness meditation, 10–15 min
- [ ] `v-angry-8` — Mountain Stillness — Mountain meditation for grounded strength, around 10 min

### TIRED (8 videos)
- [ ] `v-tired-1` — Energy Recharge — Light energising breathwork (no overstimulation), 5–8 min
- [ ] `v-tired-2` — Sleep Wind-Down — Evening prep meditation, dim and slow, 10–15 min
- [ ] `v-tired-3` — Gentle Yoga for Fatigue — Restorative yin-style yoga, 10–15 min
- [ ] `v-tired-4` — Restorative Breathing — Coherent or slow breathing, 5–10 min
- [ ] `v-tired-5` — Power Nap Guide — 10–20 min guided nap with gentle wake-up
- [ ] `v-tired-6` — Soft Body Stretch — Gentle stretching, no exertion, 5–10 min
- [ ] `v-tired-7` — End of Day Reset — Reflective close-of-day meditation, 8–10 min
- [ ] `v-tired-8` — Slow Awakening — Slow morning rise practice, 5–8 min
