import { create } from "zustand";
import type { Session, User } from "@supabase/supabase-js";

import { supabase } from "@/lib/supabase/client";
import { getProfile, type Profile } from "@/lib/supabase/profiles";

interface AuthState {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  isLoading: boolean;
  isInitialized: boolean;
  setSession: (session: Session | null) => void;
  refreshProfile: () => Promise<void>;
  clear: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  user: null,
  profile: null,
  isLoading: false,
  isInitialized: false,

  setSession: (session) => {
    set({ session, user: session?.user ?? null });
    if (session?.user) {
      void get().refreshProfile();
    } else {
      set({ profile: null });
    }
  },

  refreshProfile: async () => {
    const userId = get().user?.id;
    if (!userId) return;
    set({ isLoading: true });
    const { profile } = await getProfile(userId);
    set({ profile, isLoading: false });
  },

  clear: () => set({ session: null, user: null, profile: null }),
}));

// Initialize: hydrate session, then listen for changes.
supabase.auth
  .getSession()
  .then(({ data: { session } }) => {
    useAuthStore.getState().setSession(session);
    useAuthStore.setState({ isInitialized: true });
  })
  .catch(() => {
    useAuthStore.setState({ isInitialized: true });
  });

supabase.auth.onAuthStateChange((_event, session) => {
  useAuthStore.getState().setSession(session);
});
