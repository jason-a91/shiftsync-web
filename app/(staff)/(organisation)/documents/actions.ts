"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  createDocument,
  deleteDocument,
  DOCUMENTS_BUCKET,
  getDocument,
  MAX_DOCUMENT_BYTES,
  updateDocument,
} from "@/lib/data/documents";
import { requireCurrentProfile } from "@/lib/current-profile";
import { can } from "@/lib/rbac/policy";

const detailsSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  description: z.string().trim().max(500).nullable(),
  doc_type: z.enum(["form", "policy", "procedure", "evidence", "other"]),
  category: z.string().trim().min(1).max(80),
  version: z.string().trim().min(1).max(20),
});

async function requireManager() {
  const ctx = await requireCurrentProfile();
  if (!can(ctx.profile.role, "documents.manage")) throw new Error("You don't have permission to manage documents.");
  if (!ctx.profile.org_id) throw new Error("No organisation on this profile.");
  return { ...ctx, orgId: ctx.profile.org_id };
}

function parseDetails(raw: Record<string, unknown>) {
  return detailsSchema.parse({ ...raw, description: String(raw.description ?? "").trim() || null });
}

// Files go straight from the browser to Storage (a Server Action body is
// capped well below 25 MB, and hosting limits are lower still). This hands
// the browser a one-shot signed upload slot inside the caller's org folder.
export async function prepareUploadAction(fileName: string, fileSize: number) {
  const { supabase, orgId } = await requireManager();
  if (fileSize > MAX_DOCUMENT_BYTES) throw new Error("Files must be 25 MB or smaller.");
  const safe = fileName.replace(/[^\w.\- ()]+/g, "_").slice(-120);
  const path = `${orgId}/${crypto.randomUUID()}-${safe}`;
  const { data, error } = await supabase.storage.from(DOCUMENTS_BUCKET).createSignedUploadUrl(path);
  if (error) throw error;
  return { path, token: data.token };
}

export async function createDocumentAction(input: {
  title: string;
  description: string;
  doc_type: string;
  category: string;
  version: string;
  storage_path: string;
  file_name: string;
  file_size: number | null;
  mime_type: string | null;
}) {
  const { supabase, profile, orgId } = await requireManager();
  if (!input.storage_path.startsWith(`${orgId}/`)) throw new Error("Invalid file location.");
  await createDocument(supabase, orgId, profile.id, {
    ...parseDetails(input),
    storage_path: input.storage_path,
    file_name: input.file_name,
    file_size: input.file_size,
    mime_type: input.mime_type,
  });
  revalidatePath("/documents");
}

export async function updateDocumentAction(
  id: string,
  input: { title: string; description: string; doc_type: string; category: string; version: string }
) {
  const { supabase } = await requireManager();
  await updateDocument(supabase, id, parseDetails(input));
  revalidatePath("/documents");
}

export async function deleteDocumentAction(id: string) {
  const { supabase } = await requireManager();
  const doc = await getDocument(supabase, id);
  if (!doc) return;
  await deleteDocument(supabase, doc);
  revalidatePath("/documents");
}
