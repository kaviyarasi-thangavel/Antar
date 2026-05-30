import { supabase } from "./client";

export interface SupportContact {
  id: string;
  user_id: string;
  name: string;
  phone: string;
  relationship: string | null;
  is_primary: boolean;
  created_at: string;
}

export async function getContacts(
  userId: string,
): Promise<{ contacts: SupportContact[]; error: unknown }> {
  const { data, error } = await supabase
    .from("support_contacts")
    .select("*")
    .eq("user_id", userId)
    .order("is_primary", { ascending: false })
    .order("created_at", { ascending: true });
  return { contacts: (data ?? []) as SupportContact[], error };
}

export async function addContact(
  userId: string,
  contact: {
    name: string;
    phone: string;
    relationship?: string;
    is_primary?: boolean;
  },
): Promise<{ contact: SupportContact | null; error: unknown }> {
  const { data, error } = await supabase
    .from("support_contacts")
    .insert({
      user_id: userId,
      name: contact.name,
      phone: contact.phone,
      relationship: contact.relationship || null,
      is_primary: contact.is_primary ?? false,
    })
    .select()
    .single();
  return { contact: (data as SupportContact | null) ?? null, error };
}

export async function deleteContact(
  contactId: string,
): Promise<{ error: unknown }> {
  const { error } = await supabase
    .from("support_contacts")
    .delete()
    .eq("id", contactId);
  return { error };
}
