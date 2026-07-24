import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/data/types";

// Every (staff) page needs this; centralizing it keeps the redirect and
// query consistent instead of each page re-deriving it slightly differently.
export async function requireCurrentProfile() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .returns<Profile[]>()
    .maybeSingle();

  if (error) throw error;
  if (!profile) redirect("/login");

  return { supabase, profile };
}
