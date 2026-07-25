"use client";

import { useTransition } from "react";
import { toggleSubtaskAction } from "./actions";

export default function SubtaskToggle({
  taskId,
  subtaskId,
  title,
  completed,
}: {
  taskId: string;
  subtaskId: string;
  title: string;
  completed: boolean;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <label className="flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        checked={completed}
        disabled={pending}
        onChange={(e) => startTransition(() => toggleSubtaskAction(taskId, subtaskId, e.target.checked))}
        className="h-4 w-4"
      />
      <span className={completed ? "text-gray-400 line-through" : ""}>{title}</span>
    </label>
  );
}
