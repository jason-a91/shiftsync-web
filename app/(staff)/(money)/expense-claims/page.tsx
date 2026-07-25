import Badge from "@/components/ui/Badge";
import { listExpenseClaims } from "@/lib/data/expense-claims";
import { requireCurrentProfile } from "@/lib/current-profile";
import { can } from "@/lib/rbac/policy";
import ClaimForm from "./ClaimForm";
import ReviewButtons from "./ReviewButtons";

const STATUS_TONE = {
  pending: "amber",
  approved: "blue",
  paid: "green",
  rejected: "red",
} as const;

export default async function ExpenseClaimsPage() {
  const { supabase, profile } = await requireCurrentProfile();
  const claims = await listExpenseClaims(supabase);
  const canManage = can(profile.role, "expenses.manage");

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Expense claims</h1>
          <p className="text-sm text-gray-500">{claims.length} shown</p>
        </div>
        <ClaimForm />
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-2">Date</th>
              <th className="px-4 py-2">Submitter</th>
              <th className="px-4 py-2">Type</th>
              <th className="px-4 py-2">Amount</th>
              <th className="px-4 py-2">Status</th>
              {canManage && <th className="px-4 py-2">Review</th>}
            </tr>
          </thead>
          <tbody className="divide-y">
            {claims.map((claim) => (
              <tr key={claim.id}>
                <td className="px-4 py-2">{claim.expense_date}</td>
                <td className="px-4 py-2">{claim.support_workers?.name ?? "—"}</td>
                <td className="px-4 py-2 text-gray-600">{claim.expense_type.replace(/_/g, " ")}</td>
                <td className="px-4 py-2">${claim.amount?.toFixed(2) ?? "0.00"}</td>
                <td className="px-4 py-2">
                  <Badge tone={STATUS_TONE[claim.status]}>{claim.status}</Badge>
                </td>
                {canManage && (
                  <td className="px-4 py-2">
                    <ReviewButtons id={claim.id} status={claim.status} />
                  </td>
                )}
              </tr>
            ))}
            {claims.length === 0 && (
              <tr>
                <td colSpan={canManage ? 6 : 5} className="px-4 py-8 text-center text-gray-400">
                  No expense claims yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
