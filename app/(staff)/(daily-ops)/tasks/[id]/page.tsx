import { notFound } from "next/navigation";
import Badge from "@/components/ui/Badge";
import { getTaskWithSubtasks } from "@/lib/data/tasks";
import { requireCurrentProfile } from "@/lib/current-profile";
import CompleteButton from "../CompleteButton";
import SubtaskToggle from "../SubtaskToggle";

export default async function TaskDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireCurrentProfile();
  const { task, subtasks } = await getTaskWithSubtasks(supabase, id);
  if (!task) notFound();

  return (
    <div className="max-w-2xl">
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{task.title}</h1>
          <div className="mt-1 flex items-center gap-2 text-sm text-gray-500">
            <Badge tone="blue">{task.priority}</Badge>
            <span>{task.support_workers?.name ?? "Unassigned"}</span>
            {task.due_date && <span>Due {task.due_date}</span>}
          </div>
        </div>
        <CompleteButton id={task.id} status={task.status} />
      </div>

      {task.description && <p className="mb-6 text-sm text-gray-700">{task.description}</p>}

      {subtasks.length > 0 && (
        <div className="rounded-lg border p-5">
          <h2 className="mb-3 text-sm font-semibold text-gray-700">Subtasks</h2>
          <div className="space-y-2">
            {subtasks.map((subtask) => (
              <SubtaskToggle
                key={subtask.id}
                taskId={task.id}
                subtaskId={subtask.id}
                title={subtask.title}
                completed={subtask.completed}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
