import type { AuthError, User } from "@supabase/supabase-js";

import { supabase } from "./client";

export async function signUpWithEmail(
  email: string,
  password: string,
): Promise<{ user: User | null; error: AuthError | null }> {
  const { data, error } = await supabase.auth.signUp({ email, password });
  return { user: data.user, error };
}

export async function signInWithEmail(
  email: string,
  password: string,
): Promise<{ user: User | null; error: AuthError | null }> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  return { user: data.user, error };
}

export async function signInAnonymously(): Promise<{
  user: User | null;
  error: AuthError | null;
}> {
  const { data, error } = await supabase.auth.signInAnonymously();
  return { user: data.user, error };
}

export async function signOut(): Promise<{ error: AuthError | null }> {
  const { error } = await supabase.auth.signOut();
  return { error };
}

export async function linkEmailToAccount(
  email: string,
  password: string,
): Promise<{ error: AuthError | null; needsConfirmation: boolean }> {
  const { data, error } = await supabase.auth.updateUser({
    email: email.trim().toLowerCase(),
    password,
  });

  if (error) {
    return { error, needsConfirmation: false };
  }

  // When email confirmation is enabled, Supabase stages the address on
  // `new_email` until the user clicks the confirmation link.
  const needsConfirmation =
    !!data.user &&
    !data.user.email_confirmed_at &&
    !!(data.user as { new_email?: string }).new_email;

  return { error: null, needsConfirmation };
}

export async function getCurrentUser(): Promise<User | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

export async function getCurrentSession() {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session;
}
