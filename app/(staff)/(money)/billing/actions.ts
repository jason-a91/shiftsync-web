"use server";

import { revalidatePath } from "next/cache";
import { markInvoicePaid, setInvoiceXeroApproved } from "@/lib/data/invoices";
import { requireCurrentProfile } from "@/lib/current-profile";

export async function setXeroApprovedAction(id: string, approved: boolean) {
  const { supabase } = await requireCurrentProfile();
  await setInvoiceXeroApproved(supabase, id, approved);
  revalidatePath("/billing");
  revalidatePath(`/billing/${id}`);
}

export async function markInvoicePaidAction(id: string) {
  const { supabase } = await requireCurrentProfile();
  await markInvoicePaid(supabase, id);
  revalidatePath("/billing");
  revalidatePath(`/billing/${id}`);
}
