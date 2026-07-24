import { redirect } from "next/navigation";
import SignOutButton from "@/components/SignOutButton";
import { NAV_SECTIONS } from "@/lib/nav";
import { canAccessRouteGroup, type UserRole } from "@/lib/rbac/policy";
import { createClient } from "@/lib/supabase/server";

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name, email")
    .eq("id", user.id)
    .maybeSingle();

  const role = (profile?.role ?? null) as UserRole | null;
  const visibleSections = NAV_SECTIONS.filter((section) => canAccessRouteGroup(role, section.group));

  return (
    <div className="flex min-h-screen">
      <aside className="w-64 shrink-0 border-r bg-gray-50 p-4">
        <div className="mb-6 text-lg font-semibold">ShiftSync</div>
        <nav className="space-y-5">
          {visibleSections.map((section) => (
            <div key={section.group}>
              <div className="mb-1 text-xs font-medium uppercase tracking-wide text-gray-500">
                {section.label}
              </div>
              <div className="space-y-0.5">
                {section.items.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    className="block rounded px-2 py-1 text-sm text-gray-700 hover:bg-gray-200"
                  >
                    {item.label}
                  </a>
                ))}
              </div>
            </div>
          ))}
        </nav>
        <div className="mt-8 border-t pt-4 text-sm">
          <div className="font-medium">{profile?.full_name ?? profile?.email}</div>
          <div className="text-gray-500">{role}</div>
          <SignOutButton />
        </div>
      </aside>
      <main className="flex-1 p-8">{children}</main>
    </div>
  );
}
