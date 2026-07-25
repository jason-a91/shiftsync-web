import type { SupabaseClient } from "@supabase/supabase-js";
import type { NewTask, Task, TaskSubtask } from "./types";

export interface TaskWithNames extends Task {
  participants: { id: string; name: string } | null;
  support_workers: { id: string; name: string } | null;
}

const TASK_SELECT = "*, participants(id, name), support_workers(id, name)";

export async function listTasks(
  supabase: SupabaseClient,
  filters: { status?: string } = {}
): Promise<TaskWithNames[]> {
  let query = supabase.from("tasks").select(TASK_SELECT).order("due_date", { ascending: true });

  if (filters.status) {
    query = query.eq("status", filters.status);
  }

  const { data, error } = await query.returns<TaskWithNames[]>();
  if (error) throw error;
  return data;
}

export async function getTaskWithSubtasks(
  supabase: SupabaseClient,
  id: string
): Promise<{ task: TaskWithNames | null; subtasks: TaskSubtask[] }> {
  const [taskRes, subtasksRes] = await Promise.all([
    supabase.from("tasks").select(TASK_SELECT).eq("id", id).returns<TaskWithNames[]>().maybeSingle(),
    supabase
      .from("task_subtasks")
      .select("*")
      .eq("task_id", id)
      .order("position", { ascending: true })
      .returns<TaskSubtask[]>(),
  ]);

  if (taskRes.error) throw taskRes.error;
  if (subtasksRes.error) throw subtasksRes.error;

  return { task: taskRes.data, subtasks: subtasksRes.data ?? [] };
}

export async function createTask(
  supabase: SupabaseClient,
  orgId: string,
  input: NewTask,
  subtaskTitles: string[] = []
): Promise<Task> {
  const { data: task, error } = await supabase
    .from("tasks")
    .insert({ ...input, org_id: orgId })
    .select("*")
    .returns<Task[]>()
    .single();
  if (error) throw error;

  if (subtaskTitles.length > 0) {
    const { error: subtaskError } = await supabase.from("task_subtasks").insert(
      subtaskTitles.map((title, index) => ({ task_id: task.id, title, position: index }))
    );
    if (subtaskError) throw subtaskError;
  }

  return task;
}

export async function updateTask(
  supabase: SupabaseClient,
  id: string,
  patch: Partial<NewTask>
): Promise<Task> {
  const { data, error } = await supabase
    .from("tasks")
    .update(patch)
    .eq("id", id)
    .select("*")
    .returns<Task[]>()
    .single();
  if (error) throw error;
  return data;
}

export async function toggleSubtask(
  supabase: SupabaseClient,
  subtaskId: string,
  completed: boolean
): Promise<void> {
  const { error } = await supabase.from("task_subtasks").update({ completed }).eq("id", subtaskId);
  if (error) throw error;
}
