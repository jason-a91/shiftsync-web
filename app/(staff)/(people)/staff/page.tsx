import Link from "next/link";
import Badge from "@/components/ui/Badge";
import { listStaff } from "@/lib/data/staff";
import { requireCurrentProfile } from "@/lib/current-profile";
import { can } from "@/lib/rbac/policy";
import StaffForm from "./StaffForm";

const STATUS_TONE = {
  available: "green",
  busy: "amber",
  on_leave: "gray",
  unavailable: "red",
} as const;

export default async function StaffPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const { supabase, profile } = await requireCurrentProfile();
  const staff = await listStaff(supabase, { search: q });
  const canManage = can(profile.role, "staff.manage");

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Staff</h1>
          <p className="text-sm text-gray-500">{staff.length} total</p>
        </div>
        {canManage && <StaffForm />}
      </div>

      <form className="mb-4">
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Search by name or role…"
          className="w-full max-w-sm rounded-md border px-3 py-1.5 text-sm"
        />
      </form>

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-2">Name</th>
              <th className="px-4 py-2">Role</th>
              <th className="px-4 py-2">Screening</th>
              <th className="px-4 py-2">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {staff.map((s) => (
              <tr key={s.id} className="hover:bg-gray-50">
                <td className="px-4 py-2">
                  <Link href={`/staff/${s.id}`} className="font-medium hover:underline">
                    {s.name}
                  </Link>
                </td>
                <td className="px-4 py-2 text-gray-600">{s.role_title ?? "—"}</td>
                <td className="px-4 py-2 text-gray-600">{s.ndis_worker_screening}</td>
                <td className="px-4 py-2">
                  <Badge tone={STATUS_TONE[s.status]}>{s.status.replace("_", " ")}</Badge>
                </td>
              </tr>
            ))}
            {staff.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-gray-400">
                  No staff yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
