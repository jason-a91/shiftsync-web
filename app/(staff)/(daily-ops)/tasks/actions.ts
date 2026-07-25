"use server";

import { revalidatePath } from "next/cache";
import { createTask, toggleSubtask, updateTask } from "@/lib/data/tasks";
import { requireCurrentProfile } from "@/lib/current-profile";

export async function createTaskAction(formData: FormData) {
  const { supabase, profile } = await requireCurrentProfile();
  if (!profile.org_id) throw new Error("No organisation on this profile.");

  const subtasksRaw = String(formData.get("subtasks") ?? "");
  const subtasks = subtasksRaw
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

  await createTask(
    supabase,
    profile.org_id,
    {
      title: String(formData.get("title") ?? ""),
      assigned_to_support_worker_id: String(formData.get("assigned_to_support_worker_id") ?? ""),
      description: (formData.get("description") as string) || null,
      participant_id: (formData.get("participant_id") as string) || null,
      due_date: (formData.get("due_date") as string) || null,
      priority: (formData.get("priority") as "low" | "medium" | "high" | "urgent") || "medium",
      assigned_by_profile_id: profile.id,
    },
    subtasks
  );

  revalidatePath("/tasks");
}

export async function updateTaskStatusAction(id: string, status: "pending" | "in_progress" | "completed" | "cancelled") {
  const { supabase } = await requireCurrentProfile();
  await updateTask(supabase, id, { status });
  revalidatePath("/tasks");
  revalidatePath(`/tasks/${id}`);
}

export async function toggleSubtaskAction(taskId: string, subtaskId: string, completed: boolean) {
  const { supabase } = await requireCurrentProfile();
  await toggleSubtask(supabase, subtaskId, completed);
  revalidatePath(`/tasks/${taskId}`);
}
