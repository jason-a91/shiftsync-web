import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireCurrentProfile } from "@/lib/current-profile";
import { can } from "@/lib/rbac/policy";

// Completes the Xero OAuth flow started in app/api/xero/connect/route.ts.
// Code-complete but untestable until a real Xero app is registered — see
// the note in lib/integrations/xero/client.ts.
export async function GET(request: Request) {
  const { profile } = await requireCurrentProfile();
  if (!can(profile.role, "billing.manage") || !profile.org_id) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  const cookieStore = await cookies();
  const expectedState = cookieStore.get("xero_oauth_state")?.value;
  cookieStore.delete("xero_oauth_state");

  if (!code || !state || !expectedState || state !== expectedState) {
    return new NextResponse("Invalid OAuth state.", { status: 400 });
  }

  const clientId = process.env.XERO_CLIENT_ID;
  const clientSecret = process.env.XERO_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return new NextResponse("XERO_CLIENT_ID/XERO_CLIENT_SECRET are not configured.", { status: 500 });
  }

  const redirectUri = new URL("/api/xero/callback", request.url).toString();

  const tokenResponse = await fetch("https://identity.xero.com/connect/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
    },
    body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: redirectUri }),
  });

  if (!tokenResponse.ok) {
    return new NextResponse(`Xero token exchange failed: ${await tokenResponse.text()}`, { status: 502 });
  }

  const tokens = (await tokenResponse.json()) as {
    access_token: string;
    refresh_token: string;
    expires_in: number;
  };

  const connectionsResponse = await fetch("https://api.xero.com/connections", {
    headers: { Authorization: `Bearer ${tokens.access_token}` },
  });
  const connections = (await connectionsResponse.json()) as Array<{ tenantId: string; tenantName: string }>;
  const tenant = connections[0];

  const admin = createAdminClient();
  const expiresAt = new Date(Date.now() + tokens.expires_in * 1000).toISOString();

  const { error: upsertError } = await admin.from("xero_connections").upsert(
    {
      org_id: profile.org_id,
      tenant_id: tenant?.tenantId ?? null,
      tenant_name: tenant?.tenantName ?? null,
      status: "connected",
      connected_by: profile.id,
      connected_at: new Date().toISOString(),
    },
    { onConflict: "org_id" }
  );
  if (upsertError) {
    return new NextResponse(`Failed to save Xero connection: ${upsertError.message}`, { status: 500 });
  }

  const { error: tokensError } = await admin.rpc("set_xero_tokens", {
    p_org_id: profile.org_id,
    p_access_token: tokens.access_token,
    p_refresh_token: tokens.refresh_token,
    p_expires_at: expiresAt,
  });
  if (tokensError) {
    return new NextResponse(`Failed to store Xero tokens: ${tokensError.message}`, { status: 500 });
  }

  return NextResponse.redirect(new URL("/billing", request.url));
}
