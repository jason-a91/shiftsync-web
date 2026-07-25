import Link from "next/link";
import Badge from "@/components/ui/Badge";
import { listParticipants } from "@/lib/data/participants";
import { listStaff } from "@/lib/data/staff";
import { listTasks } from "@/lib/data/tasks";
import { requireCurrentProfile } from "@/lib/current-profile";
import CompleteButton from "./CompleteButton";
import TaskForm from "./TaskForm";

const PRIORITY_TONE = {
  low: "gray",
  medium: "blue",
  high: "amber",
  urgent: "red",
} as const;

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const { supabase } = await requireCurrentProfile();

  const [tasks, staff, participants] = await Promise.all([
    listTasks(supabase, { status }),
    listStaff(supabase),
    listParticipants(supabase, { activeOnly: true }),
  ]);

  const tabs = [
    { label: "All", value: undefined },
    { label: "Pending", value: "pending" },
    { label: "In progress", value: "in_progress" },
    { label: "Completed", value: "completed" },
  ];

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Tasks</h1>
          <p className="text-sm text-gray-500">{tasks.length} shown</p>
        </div>
        <TaskForm
          staff={staff.map((s) => ({ id: s.id, name: s.name }))}
          participants={participants.map((p) => ({ id: p.id, name: p.name }))}
        />
      </div>

      <div className="mb-4 flex gap-2 text-sm">
        {tabs.map((tab) => (
          <Link
            key={tab.label}
            href={tab.value ? `/tasks?status=${tab.value}` : "/tasks"}
            className={`rounded-full px-3 py-1 ${
              status === tab.value ? "bg-gray-900 text-white" : "border text-gray-600 hover:bg-gray-50"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      <div className="space-y-2">
        {tasks.map((task) => (
          <div key={task.id} className="flex items-center justify-between rounded-lg border p-4">
            <div>
              <Link href={`/tasks/${task.id}`} className="font-medium hover:underline">
                {task.title}
              </Link>
              <div className="mt-1 flex items-center gap-2 text-xs text-gray-500">
                <Badge tone={PRIORITY_TONE[task.priority]}>{task.priority}</Badge>
                <span>{task.support_workers?.name ?? "Unassigned"}</span>
                {task.due_date && <span>Due {task.due_date}</span>}
                {task.participants?.name && <span>· {task.participants.name}</span>}
              </div>
            </div>
            <CompleteButton id={task.id} status={task.status} />
          </div>
        ))}
        {tasks.length === 0 && (
          <p className="rounded-lg border border-dashed p-8 text-center text-gray-400">No tasks found.</p>
        )}
      </div>
    </div>
  );
}
