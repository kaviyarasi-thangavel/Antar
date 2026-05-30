# Antar — Project Briefing for Claude Code

## What this app is

Antar is a mental wellness mobile app. The name means "inner" or "within" in Sanskrit/Hindi. The app is NOT "MindWell" — that was an earlier name we abandoned. Always refer to it as "Antar" in all user-facing copy, identifiers, storage keys, and code comments.

Tagline: "the space within"
Core promise: a calm, AI-powered daily wellness companion
NOT a clinical tool, NOT a productivity app, NOT a meditation library

The AI companion's name is "Anchor" — this stays the same.

## Stack

- Expo SDK 56, React Native 0.85, React 19.2
- TypeScript 6
- Expo Router (file-based routing, app code lives in src/app/)
- NativeWind v4 (Tailwind for React Native)
- Supabase (auth + database + storage)
- Zustand (global state)
- Lucide React Native (icons — never mix libraries)
- Reanimated v4 with react-native-worklets (no babel plugin needed)
- Plus Jakarta Sans (display) + Inter (body)
- @ alias maps to ./src/* via tsconfig + babel module-resolver
- AsyncStorage and expo-secure-store (NOT localStorage)

Before writing any code, consult https://docs.expo.dev/versions/v56.0.0/ if unsure about SDK 56 specifics (per AGENTS.md).

## Project structure
antar/
├── assets/
├── ai-studio-reference/    (web React reference code — DO NOT IMPORT FROM)
├── src/
│   ├── app/                (Expo Router screens, file = route)
│   │   ├── (auth)/         (unauthenticated routes)
│   │   └── (tabs)/         (authenticated tabbed routes)
│   ├── components/
│   │   ├── ui/             (Button, Card, Input — generic primitives)
│   │   ├── layout/         (Header, BottomNav, SafeScreen)
│   │   └── features/       (mood/, breathing/, journal/, profile/, chat/, care/)
│   ├── lib/
│   │   ├── supabase/       (client + per-feature CRUD)
│   │   ├── storage/        (AsyncStorage / SecureStore helpers)
│   │   └── utils/          (pure utility functions)
│   ├── hooks/              (custom React hooks)
│   ├── stores/             (Zustand stores)
│   ├── constants/          (theme tokens, moods, crisis numbers)
│   └── types/              (shared TypeScript types)
└── (root config files)

When creating new files, follow this structure. Don't invent new top-level folders without asking.

## Design tokens — use Tailwind classes from tailwind.config.js

Never hardcode hex values in components. Always use the configured tokens.

Backgrounds:
- bg-bg-base (#0A1520) — main app background
- bg-bg-surface-1 (#112030) — cards, elevated surfaces
- bg-bg-surface-2 (#1A2C3F) — Tier 1 hero cards
- bg-bg-elevated (#243A52) — highest elevation

Text:
- text-text-high (#EDF4F2) — primary text
- text-text-mid (#9AB0B8) — secondary, descriptions
- text-text-low (#5F7580) — captions, timestamps, labels

Accents:
- accent-primary (#4FD1C5) — primary brand teal
- accent-primary-hover (#6BDDD3)
- accent-primary-dim (#2C8F86)
- accent-warm (#F4B860) — streaks, achievements, warmth

Moods (one per mood, consistent):
- mood-calm (#6BB6C4)
- mood-stressed (#F08070)
- mood-anxious (#F4B860)
- mood-happy (#7ED4A8)
- mood-angry (#E06868)
- mood-tired (#8FA0C4)

Semantic:
- danger (#F08070) — same hex as mood-stressed
- success (#7ED4A8) — same hex as mood-happy

## Typography rules

- Headings/display: Plus Jakarta Sans, weight 600 or 700
  Apply via style={{ fontFamily: "PlusJakartaSans_700Bold" }} since we don't have Tailwind font-family classes wired yet
- Body text: Inter, weight 400 or 500
- Numbers in stats/timers: Inter with tabular figures via style={{ fontVariant: ["tabular-nums"] }}
- Max 4 type sizes visible on one screen
- NEVER UPPERCASE on buttons or body text — sentence case only ("Log in", not "LOG IN")
- Italic is reserved for Anchor's reflective text — never use italic for emphasis elsewhere
- Section labels (uppercase) max 14 characters

## Icon system

Use lucide-react-native exclusively. Never mix icon libraries.

Sizes (use exactly these):
- 14 (xs) — inline in text
- 16 (sm) — chips, small buttons
- 20 (md) — list items, secondary actions
- 22 (lg) — header icons, bottom nav
- 28 (xl) — Quick Action tiles
- 32 (2xl) — hero contexts (streak flame)

Stroke width: 1.75 on outlined icons (default Lucide 2 is also acceptable). For "filled" active states, use the fill prop.

Mood icons — STRICT consistency. Use these 6 Lucide imports, never deviate:
- Calm → Smile
- Stressed → Meh
- Anxious → Frown
- Happy → SmilePlus (or Laugh)
- Angry → Angry
- Tired → Moon (only object icon allowed — sleep is universally a moon)

Reference code may show brain icons, compass icons, waves icons for moods. IGNORE those and use the mapping above.

Other icon assignments:
- Bottom nav: Home, MessageCircle, BookOpen, User (size 22)
- Quick Actions: Wind (Breathe), NotebookPen (Journal), MessageCircle (Chat) — size 28, accent-primary
- Streak: Flame size 32, fill=accent-warm
- Care header icon: LifeBuoy or HeartHandshake, size 22
- Settings gear: Settings or Cog, size 22
- Bell: Bell, size 22
- Sign out: LogOut, size 20, text-mid color (NEVER red)
- Chevrons (row arrows): ChevronRight, size 16, text-low
- Send (chat): Send, size 20
- Play / Pause (breathing): Play / Pause, size 32, fill=accent-primary

Every icon-only button needs accessibilityLabel.
Every interactive icon needs a minimum 44x44 touch target (use padding on the Pressable).

## Naming conventions

- Components: PascalCase (MoodTile.tsx, BreathingCircle.tsx)
- Hooks: camelCase with "use" prefix (useAuth.ts, useMoodToday.ts)
- Utilities: camelCase (formatDate.ts, calculateStreak.ts)
- Routes in src/app/: lowercase (login.tsx, breathing.tsx)
- One component per file, file named after component
- One screen per file in src/app/
- Storage keys: prefix with "antar_" (e.g., "antar_user_profile", "antar_theme")

## Voice rules for all user-facing copy

- Warm, never clinical
- Uses "we" and "let's" — not directives
- Short sentences, never paragraphs
- Acknowledges state before offering action
- NEVER use jargon: "calibrate", "alignments", "autonomic", "parasympathetic", "guidance loops", "feed personalization", "somatic baseline", "nervous baseline", "cerebral mind score"
- Replace with plain language: "alignments" → "check-ins", "autonomic" → "daily" or "your", "calibrate" → "set up"
- If a 12-year-old wouldn't understand a word, replace it
- Anchor (AI) speaks with: warmth, "we" framing, no orders, no medical claims

## AI Studio Reference Code Rules

The folder /ai-studio-reference/src/ contains the original Google AI Studio web React code. Use as REFERENCE ONLY.

### What to TAKE from reference
- Layout structure and component composition
- Copy/text content (after applying rename rules below)
- Feature logic (what happens on tap, state transitions)
- Mood recommendation data shape (from useMoodRecommendations.ts)
- Breathing technique definitions
- Crisis hotline lists

### What to NEVER copy
- HTML tags — convert div→View, h1/p/span→Text, button→Pressable, input→TextInput, img→Image
- lucide-react imports → use lucide-react-native
- min-h-screen → flex-1
- localStorage → AsyncStorage or expo-secure-store
- document.documentElement, window.matchMedia, addEventListener → use Appearance API and React Native equivalents
- Tailwind web-only classes (blur-[Xpx], shadow-[...], animate-spin, animate-pulse, hover: states)
- The activeView switch pattern from App.tsx → use Expo Router instead
- Raw hex codes → translate to theme tokens
- App name "MindWell" → rename to "Antar" everywhere
- Storage keys with "mindwell_" prefix → rename to "antar_"
- Mixed mood icon metaphors → use the strict Lucide face mapping above
- "Log in as guest" as primary CTA → demote to small text link OR remove entirely
- Spinning border rings on splash → single subtle glow only
- Wellness jargon in copy
- Subscription/paywall/premium UI — Antar is free for v1
- Fake biometric data (HRV claims without real sensors)

### Translation table (memorize this)
| Reference (web) | Antar (RN) |
|---|---|
| <div> | <View> |
| <h1>, <p>, <span> | <Text> |
| <button onClick> | <Pressable onPress> |
| <input> | <TextInput> |
| <iframe> for YouTube | react-native-youtube-iframe or WebView |
| lucide-react | lucide-react-native |
| min-h-screen | flex-1 |
| onClick | onPress |
| className for state | className with conditional concatenation |
| localStorage.setItem("mindwell_x") | AsyncStorage.setItem("antar_x") |
| window.matchMedia("(prefers-color-scheme: dark)") | Appearance.getColorScheme() |
| document.documentElement.classList | Reanimated style with theme state |

### Workflow per screen port
1. Read the matching ai-studio-reference file
2. Identify: layout, copy, feature logic, animation intent
3. Apply rename rules (MindWell→Antar, mindwell_→antar_)
4. Apply HTML→RN translations
5. Apply theme token translation (hex→Tailwind class)
6. Apply icon rules (no brain, no compass, etc.)
7. Apply voice rules (no jargon)
8. Build into the appropriate src/ path
9. Show me the file before saving so I can review

## What NOT to do (regression prevention — these have all been issues before)

1. Do NOT use "MindWell" anywhere in source code, copy, comments, or storage keys
2. Do NOT use brain icon for any mood
3. Do NOT mix mood icon metaphors (compass + brain + waves + faces = wrong)
4. Do NOT use wellness jargon ("calibrate", "alignments", "autonomic", etc.)
5. Do NOT add subscription/paywall/premium UI
6. Do NOT use fake biometric/HRV data without real sensor integration
7. Do NOT use "Log in as guest" as a primary option
8. Do NOT add spinning rings or multiple pulsing orbs to splash
9. Do NOT use UPPERCASE on buttons
10. Do NOT use red on sign-out, settings, or non-crisis icons
11. Do NOT use emoji as UI icons (only allowed in user-generated content)
12. Do NOT use stock photo avatars (use initials in colored circle)
13. Do NOT use raw hex codes in components (use Tailwind theme tokens)
14. Do NOT install new dependencies without asking
15. Do NOT modify tailwind.config.js, babel.config.js, metro.config.js, or tsconfig.json without explaining what and why
16. Do NOT regress the @ alias to src/

## Build order for v1 (do these in order)

1. Splash screen (src/components/SplashView.tsx + wired into root layout)
2. Login screen (src/app/(auth)/login.tsx)
3. Onboarding (src/app/(auth)/onboarding.tsx with internal step state)
4. Tab layout (src/app/(tabs)/_layout.tsx with bottom nav)
5. Home screen (src/app/(tabs)/index.tsx — mood grid, Today so far, Quick Actions, Today's Reflection, For You)
6. Mood selection bottom sheet (src/components/features/mood/MoodSheet.tsx)
7. Breathing Studio (src/app/breathing.tsx)
8. Journal (src/app/(tabs)/journal.tsx)
9. Profile with 3-tab interface (src/app/(tabs)/profile.tsx — Overview, History, Stats)
10. Care Center (src/app/care.tsx)
11. Settings (src/app/settings.tsx)
12. Chat / Anchor (DEFER to v2)

Build sequentially. Do not jump ahead. Each screen must work end-to-end (visual + state + persistence) before moving to the next.

## When unsure

1. Check the matching ai-studio-reference file for design intent
2. Check tailwind.config.js for available tokens
3. Check existing src/ components for established patterns
4. ASK the user before inventing new patterns or tokens
5. Default to fewer concepts, not more (solo founder constraint)

## Conditional Auth Routing (TO IMPLEMENT WHEN SUPABASE IS WIRED)

The profile-confirm screen should ONLY appear for:
- New email signups (no display_name in their profile row)
- First-time SSO users (where Supabase returns a brand new user)
- Anonymous "continue without signing up" sessions

For returning users (login with existing account), profile-confirm should be SKIPPED — they go directly to /(tabs) home (if onboarded) or /(auth)/onboarding (if not).

Implementation when Supabase is wired:
1. In auth screen's login CTA: after successful sign-in, query the profile row. If display_name exists and onboarded_at is set, push to /(tabs). If display_name exists but no onboarded_at, push to /(auth)/onboarding. Else push to /(auth)/profile-confirm.
2. In Google SSO callback: same logic.
3. In "Continue without signing up": always push to /(auth)/profile-confirm (anonymous users always need to set name).

Currently, all auth actions push to profile-confirm unconditionally because we don't have real auth yet. This is acceptable for v1 UI build.
