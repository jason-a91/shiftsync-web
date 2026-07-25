"use server";

import { revalidatePath } from "next/cache";
import { clockIn, clockOut } from "@/lib/data/shifts";
import { requireCurrentProfile } from "@/lib/current-profile";

export async function clockInAction(shiftId: string) {
  const { supabase } = await requireCurrentProfile();
  await clockIn(supabase, shiftId);
  revalidatePath("/dashboard");
  revalidatePath("/my-workday");
}

export async function clockOutAction(shiftId: string) {
  const { supabase } = await requireCurrentProfile();
  await clockOut(supabase, shiftId);
  revalidatePath("/dashboard");
  revalidatePath("/my-workday");
}
