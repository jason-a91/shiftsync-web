import type { SupabaseClient } from "@supabase/supabase-js";
import type { BillingRate, NewBillingRate } from "./types";

export async function listBillingRates(supabase: SupabaseClient): Promise<BillingRate[]> {
  const { data, error } = await supabase
    .from("billing_rates")
    .select("*")
    .order("ndis_service_name", { ascending: true })
    .returns<BillingRate[]>();
  if (error) throw error;
  return data;
}

export async function createBillingRate(
  supabase: SupabaseClient,
  orgId: string,
  input: NewBillingRate
): Promise<BillingRate> {
  const { data, error } = await supabase
    .from("billing_rates")
    .insert({ ...input, org_id: orgId })
    .select("*")
    .returns<BillingRate[]>()
    .single();
  if (error) throw error;
  return data;
}

// Rough fallback pricing when no org-specific BillingRate matches — a
// weekday/Saturday/Sunday multiplier off a single base rate, NOT a
// reproduction of the NDIS price guide's full schedule (time-of-day bands,
// public holidays, SCHADS loadings). Orgs get accurate rates by populating
// billing_rates; this only covers the gap until they do.
const FALLBACK_BASE_RATE = 65.5;

function fallbackMultiplier(shiftDate: string): { rateType: string; multiplier: number } {
  const day = new Date(`${shiftDate}T00:00:00Z`).getUTCDay();
  if (day === 0) return { rateType: "sunday", multiplier: 1.75 };
  if (day === 6) return { rateType: "saturday", multiplier: 1.5 };
  return { rateType: "weekday_daytime", multiplier: 1.0 };
}

export async function resolveNdisRate(
  supabase: SupabaseClient,
  orgId: string,
  opts: { serviceCode?: string | null; shiftDate: string }
): Promise<{ rate: number; rateType: string; serviceCode: string | null; serviceName: string | null }> {
  if (opts.serviceCode) {
    const { data, error } = await supabase
      .from("billing_rates")
      .select("*")
      .eq("org_id", orgId)
      .eq("ndis_service_code", opts.serviceCode)
      .eq("is_active", true)
      .returns<BillingRate[]>()
      .maybeSingle();
    if (error) throw error;
    if (data) {
      return {
        rate: data.hourly_rate,
        rateType: "billing_rate",
        serviceCode: data.ndis_service_code,
        serviceName: data.ndis_service_name,
      };
    }
  }

  const { rateType, multiplier } = fallbackMultiplier(opts.shiftDate);
  return {
    rate: Math.round(FALLBACK_BASE_RATE * multiplier * 100) / 100,
    rateType,
    serviceCode: opts.serviceCode ?? null,
    serviceName: null,
  };
}
