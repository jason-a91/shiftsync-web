import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { requireCurrentProfile } from "@/lib/current-profile";
import { can } from "@/lib/rbac/policy";

// Initiates the Xero OAuth flow. Admin-only. Code-complete but untestable
// until a real Xero app is registered at developer.xero.com and
// XERO_CLIENT_ID/XERO_CLIENT_SECRET are set — see lib/integrations/xero/client.ts.
export async function GET(request: Request) {
  const { profile } = await requireCurrentProfile();
  if (!can(profile.role, "billing.manage")) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  const clientId = process.env.XERO_CLIENT_ID;
  if (!clientId) {
    return new NextResponse("XERO_CLIENT_ID is not configured.", { status: 500 });
  }

  const state = randomBytes(16).toString("hex");
  const redirectUri = new URL("/api/xero/callback", request.url).toString();

  const authorizeUrl = new URL("https://login.xero.com/identity/connect/authorize");
  authorizeUrl.searchParams.set("response_type", "code");
  authorizeUrl.searchParams.set("client_id", clientId);
  authorizeUrl.searchParams.set("redirect_uri", redirectUri);
  authorizeUrl.searchParams.set(
    "scope",
    "openid profile email accounting.transactions accounting.contacts offline_access"
  );
  authorizeUrl.searchParams.set("state", state);

  const response = NextResponse.redirect(authorizeUrl);
  response.cookies.set("xero_oauth_state", state, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    maxAge: 600,
    path: "/",
  });
  return response;
}
