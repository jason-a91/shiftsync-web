import Link from "next/link";
import Badge from "@/components/ui/Badge";
import { listParticipants } from "@/lib/data/participants";
import { requireCurrentProfile } from "@/lib/current-profile";
import { can } from "@/lib/rbac/policy";
import ParticipantForm from "./ParticipantForm";

export default async function ParticipantsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const { supabase, profile } = await requireCurrentProfile();
  const participants = await listParticipants(supabase, { search: q });
  const canManage = can(profile.role, "participants.manage");

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Participants</h1>
          <p className="text-sm text-gray-500">{participants.length} total</p>
        </div>
        {canManage && <ParticipantForm />}
      </div>

      <form className="mb-4">
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Search by name or NDIS number…"
          className="w-full max-w-sm rounded-md border px-3 py-1.5 text-sm"
        />
      </form>

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-2">Name</th>
              <th className="px-4 py-2">NDIS number</th>
              <th className="px-4 py-2">Services</th>
              <th className="px-4 py-2">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {participants.map((p) => (
              <tr key={p.id} className="hover:bg-gray-50">
                <td className="px-4 py-2">
                  <Link href={`/participants/${p.id}`} className="font-medium hover:underline">
                    {p.name}
                  </Link>
                </td>
                <td className="px-4 py-2 text-gray-600">{p.ndis_number}</td>
                <td className="px-4 py-2 text-gray-600">
                  {p.ndis_services.slice(0, 2).join(", ")}
                  {p.ndis_services.length > 2 ? ` +${p.ndis_services.length - 2}` : ""}
                </td>
                <td className="px-4 py-2">
                  <Badge tone={p.is_active ? "green" : "gray"}>
                    {p.is_active ? "Active" : "Inactive"}
                  </Badge>
                </td>
              </tr>
            ))}
            {participants.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-gray-400">
                  No participants yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
