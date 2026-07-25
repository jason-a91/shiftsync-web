import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { canAccessRouteGroup, defaultPathForRole, groupForPath, type UserRole } from "@/lib/rbac/policy";

const PUBLIC_PATHS = ["/login", "/sign-up"];

export async function proxy(request: NextRequest) {
  const { supabaseResponse, user, supabase } = await updateSession(request);
  const { pathname } = request.nextUrl;

  if (PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return supabaseResponse;
  }

  if (!user) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  // Explicit FK name required: profiles<->organisations has two relationships
  // (profiles.org_id -> organisations.id, and organisations.approved_by ->
  // profiles.id), so PostgREST can't infer which one to embed without it.
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, org_id, organisations!profiles_org_id_fkey(status)")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    console.error("proxy: failed to load profile", profileError);
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  const role = (profile?.role ?? null) as UserRole | null;
  const orgRecord = profile?.organisations as { status?: string } | { status?: string }[] | null;
  const orgStatus = Array.isArray(orgRecord) ? orgRecord[0]?.status : orgRecord?.status;

  if (pathname === "/pending-approval") {
    return supabaseResponse;
  }

  if (role !== "super_admin" && orgStatus && orgStatus !== "approved") {
    const url = request.nextUrl.clone();
    url.pathname = "/pending-approval";
    return NextResponse.redirect(url);
  }

  if (pathname === "/") {
    const url = request.nextUrl.clone();
    url.pathname = defaultPathForRole(role);
    return NextResponse.redirect(url);
  }

  const group = groupForPath(pathname);
  if (group && !canAccessRouteGroup(role, group)) {
    const url = request.nextUrl.clone();
    url.pathname = defaultPathForRole(role);
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|api/cron|api/webhooks|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
