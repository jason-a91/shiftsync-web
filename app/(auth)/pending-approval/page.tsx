import { redirect } from "next/navigation";
import SignOutButton from "@/components/SignOutButton";
import { createClient } from "@/lib/supabase/server";

export default async function PendingApprovalPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  // Explicit FK name required — see the comment in proxy.ts.
  const { data: profile } = await supabase
    .from("profiles")
    .select("organisations!profiles_org_id_fkey(name, status)")
    .eq("id", user.id)
    .maybeSingle();

  const org = Array.isArray(profile?.organisations)
    ? profile?.organisations[0]
    : profile?.organisations;

  return (
    <div className="space-y-3 text-center">
      <h1 className="text-xl font-semibold">Awaiting approval</h1>
      <p className="text-sm text-gray-500">
        {org?.status === "rejected"
          ? `${org?.name ?? "Your organisation"}'s application was not approved. Contact support if you believe this is a mistake.`
          : `${org?.name ?? "Your organisation"} is pending approval. You'll get access as soon as it's approved.`}
      </p>
      <SignOutButton />
    </div>
  );
}
