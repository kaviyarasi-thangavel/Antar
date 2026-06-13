// Feature flags for v1 launch. Flip to true to re-enable features.
// To re-enable Google Sign-In:
// 1. Confirm Supabase Site URL is set to "antar://" in dashboard
// 2. Confirm Redirect URLs allowlist has "antar://" and "antar://auth/callback"
// 3. Confirm app is in Production or test users added in Google Cloud Audience
// 4. Set googleSignIn: true below
export const FEATURES = {
  googleSignIn: false,
} as const;
