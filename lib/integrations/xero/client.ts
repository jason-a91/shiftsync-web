import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

// Everything in this module is server-only and uses the service-role
// client — Xero tokens live in Supabase Vault (see
// supabase/migrations/0004_money.sql's set_xero_tokens/get_xero_tokens) and
// are never readable by the regular RLS-scoped client.
//
// NOTE: this is code-complete but untestable until a real Xero app is
// registered (developer.xero.com) and XERO_CLIENT_ID/XERO_CLIENT_SECRET are
// set — there is no sandbox credential wired up in this environment.

interface XeroTokenSet {
  access_token: string;
  refresh_token: string;
  expires_at: string | null;
}

async function getStoredTokens(orgId: string): Promise<XeroTokenSet | null> {
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("get_xero_tokens", { p_org_id: orgId });
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  if (!row?.access_token) return null;
  return row;
}

async function refreshTokens(orgId: string, refreshToken: string): Promise<XeroTokenSet> {
  const clientId = process.env.XERO_CLIENT_ID;
  const clientSecret = process.env.XERO_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error("XERO_CLIENT_ID/XERO_CLIENT_SECRET are not configured.");
  }

  const response = await fetch("https://identity.xero.com/connect/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
    },
    body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: refreshToken }),
  });

  if (!response.ok) {
    throw new Error(`Xero token refresh failed: ${response.status} ${await response.text()}`);
  }

  const json = (await response.json()) as {
    access_token: string;
    refresh_token: string;
    expires_in: number;
  };

  const expiresAt = new Date(Date.now() + json.expires_in * 1000).toISOString();

  const admin = createAdminClient();
  const { error } = await admin.rpc("set_xero_tokens", {
    p_org_id: orgId,
    p_access_token: json.access_token,
    p_refresh_token: json.refresh_token,
    p_expires_at: expiresAt,
  });
  if (error) throw error;

  return { access_token: json.access_token, refresh_token: json.refresh_token, expires_at: expiresAt };
}

export async function getValidXeroAccessToken(orgId: string): Promise<string> {
  const stored = await getStoredTokens(orgId);
  if (!stored) throw new Error(`No Xero connection for org ${orgId}.`);

  const expiresInMs = stored.expires_at ? new Date(stored.expires_at).getTime() - Date.now() : 0;
  if (expiresInMs > 60_000) {
    return stored.access_token;
  }

  const refreshed = await refreshTokens(orgId, stored.refresh_token);
  return refreshed.access_token;
}

export async function xeroFetch(orgId: string, path: string, init: RequestInit = {}): Promise<Response> {
  const admin = createAdminClient();
  const { data: connection, error } = await admin
    .from("xero_connections")
    .select("tenant_id")
    .eq("org_id", orgId)
    .maybeSingle();
  if (error) throw error;
  if (!connection?.tenant_id) throw new Error(`No Xero tenant configured for org ${orgId}.`);

  const accessToken = await getValidXeroAccessToken(orgId);

  return fetch(`https://api.xero.com${path}`, {
    ...init,
    headers: {
      ...init.headers,
      Authorization: `Bearer ${accessToken}`,
      "Xero-tenant-id": connection.tenant_id,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
  });
}
