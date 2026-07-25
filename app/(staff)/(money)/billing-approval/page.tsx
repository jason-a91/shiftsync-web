import { listShiftsPendingBillingApproval } from "@/lib/data/shifts";
import { requireCurrentProfile } from "@/lib/current-profile";
import ApprovalTable from "./ApprovalTable";

export default async function BillingApprovalPage() {
  const { supabase } = await requireCurrentProfile();
  const shifts = await listShiftsPendingBillingApproval(supabase);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">Billing approval</h1>
        <p className="text-sm text-gray-500">{shifts.length} completed shifts awaiting approval</p>
      </div>
      <ApprovalTable shifts={shifts} />
    </div>
  );
}
