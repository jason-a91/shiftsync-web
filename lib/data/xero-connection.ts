import type { SupabaseClient } from "@supabase/supabase-js";

export interface XeroConnectionStatus {
  status: "connected" | "disconnected" | "error";
  tenant_name: string | null;
}

export async function getXeroConnectionStatus(
  supabase: SupabaseClient,
  orgId: string
): Promise<XeroConnectionStatus | null> {
  const { data, error } = await supabase
    .from("xero_connections")
    .select("status, tenant_name")
    .eq("org_id", orgId)
    .returns<XeroConnectionStatus[]>()
    .maybeSingle();
  if (error) throw error;
  return data;
}
