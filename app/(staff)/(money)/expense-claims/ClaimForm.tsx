"use client";

import { useState, useTransition } from "react";
import Modal from "@/components/ui/Modal";
import { TextAreaField, TextField } from "@/components/ui/FormField";
import { createExpenseClaimAction } from "./actions";

const TYPE_OPTIONS = [
  { value: "travel_km", label: "Travel (km)" },
  { value: "travel_toll", label: "Toll" },
  { value: "travel_parking", label: "Parking" },
  { value: "supplies", label: "Supplies" },
  { value: "meals", label: "Meals" },
  { value: "other", label: "Other" },
];

export default function ClaimForm() {
  const [pending, startTransition] = useTransition();
  const [expenseType, setExpenseType] = useState("travel_km");

  return (
    <Modal
      title="Submit expense claim"
      trigger={
        <button
          type="button"
          className="rounded-md bg-gray-900 px-3 py-1.5 text-sm font-medium text-white"
        >
          Submit claim
        </button>
      }
    >
      {(close) => (
        <form
          action={(formData) => {
            startTransition(async () => {
              await createExpenseClaimAction(formData);
              close();
            });
          }}
          className="space-y-3"
        >
          <div>
            <label htmlFor="expense_type" className="block text-sm font-medium text-gray-700">
              Expense type
            </label>
            <select
              id="expense_type"
              name="expense_type"
              required
              value={expenseType}
              onChange={(e) => setExpenseType(e.target.value)}
              className="mt-1 w-full rounded-md border bg-white px-3 py-1.5 text-sm"
            >
              {TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <TextAreaField label="Description" name="description" />
          <TextField label="Expense date" name="expense_date" type="date" required />
          {expenseType === "travel_km" ? (
            <TextField label="Kilometres" name="kilometres" type="number" />
          ) : (
            <TextField label="Amount ($)" name="amount" type="number" />
          )}

          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-md bg-gray-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {pending ? "Submitting…" : "Submit claim"}
          </button>
        </form>
      )}
    </Modal>
  );
}
