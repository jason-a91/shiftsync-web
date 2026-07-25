"use client";

import { useState, useTransition } from "react";
import Badge from "@/components/ui/Badge";
import { approveShiftsAction, generateInvoicesAction } from "./actions";

interface ShiftRow {
  id: string;
  shift_date: string;
  support_type: string;
  hours_worked: number | null;
  participants: { id: string; name: string } | null;
  support_workers: { id: string; name: string } | null;
}

export default function ApprovalTable({ shifts }: { shifts: ShiftRow[] }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pending, startTransition] = useTransition();
  const [generateResult, setGenerateResult] = useState<string | null>(null);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    setSelected((prev) => (prev.size === shifts.length ? new Set() : new Set(shifts.map((s) => s.id))));
  }

  return (
    <div>
      <div className="mb-4 flex items-center gap-3">
        <button
          type="button"
          disabled={pending || selected.size === 0}
          onClick={() =>
            startTransition(async () => {
              await approveShiftsAction(Array.from(selected));
              setSelected(new Set());
            })
          }
          className="rounded-md bg-gray-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
        >
          {pending ? "Approving…" : `Approve ${selected.size || ""} for billing`}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await generateInvoicesAction();
              setGenerateResult(`${result.invoicesCreated} invoice(s) created.`);
            })
          }
          className="rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
        >
          Generate invoices from approved shifts
        </button>
        {generateResult && <span className="text-sm text-gray-500">{generateResult}</span>}
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-2">
                <input
                  type="checkbox"
                  checked={shifts.length > 0 && selected.size === shifts.length}
                  onChange={toggleAll}
                  className="h-4 w-4"
                />
              </th>
              <th className="px-4 py-2">Date</th>
              <th className="px-4 py-2">Participant</th>
              <th className="px-4 py-2">Worker</th>
              <th className="px-4 py-2">Support type</th>
              <th className="px-4 py-2">Hours</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {shifts.map((shift) => (
              <tr key={shift.id}>
                <td className="px-4 py-2">
                  <input
                    type="checkbox"
                    checked={selected.has(shift.id)}
                    onChange={() => toggle(shift.id)}
                    className="h-4 w-4"
                  />
                </td>
                <td className="px-4 py-2">{shift.shift_date}</td>
                <td className="px-4 py-2">{shift.participants?.name ?? "—"}</td>
                <td className="px-4 py-2">{shift.support_workers?.name ?? "—"}</td>
                <td className="px-4 py-2 text-gray-600">{shift.support_type}</td>
                <td className="px-4 py-2 text-gray-600">{shift.hours_worked ?? "—"}</td>
              </tr>
            ))}
            {shifts.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-400">
                  <Badge tone="green">All caught up</Badge> — no shifts awaiting billing approval.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
