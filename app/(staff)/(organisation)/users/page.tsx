import Badge from "@/components/ui/Badge";
import { listOrgUsers } from "@/lib/data/users";
import { requireCurrentProfile } from "@/lib/current-profile";
import { can } from "@/lib/rbac/policy";
import InviteUserForm from "./InviteUserForm";

const ROLE_TONE = {
  super_admin: "red",
  admin: "blue",
  coordinator: "blue",
  staff: "gray",
  participant: "gray",
} as const;

export default async function UsersPage() {
  const { supabase, profile } = await requireCurrentProfile();
  if (!profile.org_id) {
    return <p className="text-sm text-gray-500">No organisation on this profile.</p>;
  }

  const users = await listOrgUsers(supabase, profile.org_id);
  const canManage = can(profile.role, "users.manage");

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Users &amp; access</h1>
          <p className="text-sm text-gray-500">{users.length} people in this organisation</p>
        </div>
        {canManage && <InviteUserForm />}
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-2">Name</th>
              <th className="px-4 py-2">Email</th>
              <th className="px-4 py-2">Role</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-2 font-medium">{u.full_name ?? "—"}</td>
                <td className="px-4 py-2 text-gray-600">{u.email}</td>
                <td className="px-4 py-2">
                  <Badge tone={ROLE_TONE[u.role]}>{u.role.replace("_", " ")}</Badge>
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-gray-400">
                  No users yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
