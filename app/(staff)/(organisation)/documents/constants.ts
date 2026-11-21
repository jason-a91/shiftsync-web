import type { DocumentType } from "@/lib/data/types";

export const DOC_TYPES: Array<{ value: DocumentType; label: string; tone: "amber" | "blue" | "green" | "gray" }> = [
  { value: "form", label: "Form", tone: "amber" },
  { value: "policy", label: "Policy", tone: "blue" },
  { value: "procedure", label: "Procedure", tone: "blue" },
  { value: "evidence", label: "Evidence", tone: "green" },
  { value: "other", label: "Other", tone: "gray" },
];

export const CATEGORIES = [
  "General",
  "Governance",
  "Participant",
  "Staff & HR",
  "Safety & incidents",
  "Finance",
];

export const MAX_BYTES = 25 * 1024 * 1024;
export const ACCEPT = ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.png,.jpg,.jpeg,.txt,.csv";

export function formatSize(bytes: number | null) {
  if (bytes == null) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function fileKind(fileName: string): { label: string; className: string } {
  const ext = fileName.split(".").pop()?.toLowerCase() ?? "";
  if (ext === "pdf") return { label: "PDF", className: "text-red-600" };
  if (["doc", "docx"].includes(ext)) return { label: "DOC", className: "text-blue-600" };
  if (["xls", "xlsx", "csv"].includes(ext)) return { label: "XLS", className: "text-green-700" };
  if (["ppt", "pptx"].includes(ext)) return { label: "PPT", className: "text-orange-600" };
  if (["png", "jpg", "jpeg"].includes(ext)) return { label: "IMG", className: "text-purple-600" };
  return { label: "FILE", className: "text-gray-600" };
}
