import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import type { EmergencyContact } from "../lib/types";
import { useAuth } from "../auth/useAuth";

export function useEmergencyContacts() {
  const { user, configured } = useAuth();
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!user || !configured) {
      setContacts([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error } = await supabase
      .from("emergency_contacts")
      .select("*")
      .eq("user_id", user.id)
      .order("is_primary", { ascending: false })
      .order("created_at", { ascending: true });

    if (error) {
      setListError(error.message);
    } else {
      setListError(null);
      setContacts((data ?? []) as EmergencyContact[]);
    }
    setLoading(false);
  }, [user, configured]);

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    refresh();
  }, [refresh]);

  async function addContact(input: {
    name: string;
    relationship: string;
    phone: string;
    isPrimary: boolean;
  }): Promise<{ ok: boolean; error?: string }> {
    if (!user) return { ok: false, error: "Not signed in." };

    const { error } = await supabase.from("emergency_contacts").insert({
      user_id: user.id,
      name: input.name.trim(),
      relationship: input.relationship.trim() || null,
      phone: input.phone.trim(),
      is_primary: input.isPrimary,
    });

    if (error) return { ok: false, error: error.message };
    await refresh();
    return { ok: true };
  }

  async function removeContact(id: string): Promise<{ ok: boolean; error?: string }> {
    const { error } = await supabase.from("emergency_contacts").delete().eq("id", id);
    if (error) return { ok: false, error: error.message };
    await refresh();
    return { ok: true };
  }

  return { contacts, loading, listError, addContact, removeContact, refresh };
}
