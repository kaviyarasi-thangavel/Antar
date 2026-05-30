import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";

import { supabase } from "./client";

// Required for the auth session to dismiss the browser properly.
WebBrowser.maybeCompleteAuthSession();

const REDIRECT_URL = Linking.createURL("auth/callback");
console.log("[google-auth] REDIRECT_URL =", REDIRECT_URL);

/**
 * Browser-based Google sign-in via Supabase OAuth.
 * Works in Expo Go. Opens a browser, user authenticates with Google,
 * redirects back to the app, and we exchange the code for a session.
 */
export async function signInWithGoogle(): Promise<{ error: string | null }> {
  try {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: REDIRECT_URL,
        skipBrowserRedirect: true,
      },
    });

    if (error) return { error: error.message };
    if (!data?.url) return { error: "Couldn't start Google sign-in." };

    const result = await WebBrowser.openAuthSessionAsync(
      data.url,
      REDIRECT_URL,
    );
    console.log(
      "[google-auth] result type:",
      result.type,
      "url:",
      result.type === "success" ? result.url : "(none)",
    );

    if (result.type === "cancel" || result.type === "dismiss") {
      return { error: null }; // user cancelled — not surfaced as an error
    }

    if (result.type === "success" && result.url) {
      const params = parseRedirectParams(result.url);
      console.log(
        "[google-auth] parsed params keys:",
        Object.keys(params),
        "hasCode:",
        !!params.code,
        "error:",
        params.error,
      );

      if (params.error) {
        return { error: params.error_description || params.error };
      }

      // PKCE flow: exchange the code for a session.
      if (params.code) {
        const { error: exchangeError } =
          await supabase.auth.exchangeCodeForSession(params.code);
        console.log(
          "[google-auth] exchange error:",
          exchangeError?.message || "none",
        );
        if (exchangeError) return { error: exchangeError.message };
        return { error: null };
      }

      // Implicit-flow fallback: tokens come back in the URL fragment.
      if (params.access_token && params.refresh_token) {
        const { error: sessionError } = await supabase.auth.setSession({
          access_token: params.access_token,
          refresh_token: params.refresh_token,
        });
        if (sessionError) return { error: sessionError.message };
        return { error: null };
      }

      return { error: "Sign-in didn't complete. Please try again." };
    }

    return { error: null };
  } catch (e: unknown) {
    console.warn("[google-auth] failed", e);
    return { error: "Couldn't sign in with Google. Please try again." };
  }
}

/**
 * For anonymous users: link Google identity to the existing account,
 * preserving all their data. Uses linkIdentity instead of signInWithOAuth.
 */
export async function linkGoogleToAccount(): Promise<{
  error: string | null;
}> {
  try {
    const { data, error } = await supabase.auth.linkIdentity({
      provider: "google",
      options: {
        redirectTo: REDIRECT_URL,
        skipBrowserRedirect: true,
      },
    });

    if (error) return { error: error.message };
    if (!data?.url) return { error: "Couldn't start Google linking." };

    const result = await WebBrowser.openAuthSessionAsync(
      data.url,
      REDIRECT_URL,
    );

    if (result.type === "cancel" || result.type === "dismiss") {
      return { error: null };
    }

    if (result.type === "success" && result.url) {
      const params = parseRedirectParams(result.url);
      if (params.error) {
        // Common: this Google account is already linked to another user.
        if (params.error_description?.toLowerCase().includes("already")) {
          return {
            error:
              "This Google account is already linked to another account.",
          };
        }
        return { error: params.error_description || params.error };
      }
      if (params.code) {
        const { error: exchangeError } =
          await supabase.auth.exchangeCodeForSession(params.code);
        if (exchangeError) return { error: exchangeError.message };
      }
      return { error: null };
    }

    return { error: null };
  } catch (e: unknown) {
    console.warn("[google-link] failed", e);
    return { error: "Couldn't link Google. Please try again." };
  }
}

// Parse params from both the query string and the URL fragment.
function parseRedirectParams(url: string): Record<string, string> {
  const params: Record<string, string> = {};

  const queryIndex = url.indexOf("?");
  if (queryIndex !== -1) {
    const afterQuery = url.substring(queryIndex + 1);
    const [query, fragment] = afterQuery.split("#");
    [query, fragment].filter(Boolean).forEach((part) => {
      part.split("&").forEach((pair) => {
        const [k, v] = pair.split("=");
        if (k && v) params[k] = decodeURIComponent(v);
      });
    });
  }

  const hashIndex = url.indexOf("#");
  if (hashIndex !== -1) {
    url
      .substring(hashIndex + 1)
      .split("&")
      .forEach((pair) => {
        const [k, v] = pair.split("=");
        if (k && v) params[k] = decodeURIComponent(v);
      });
  }

  return params;
}
