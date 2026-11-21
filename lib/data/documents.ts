import type { SupabaseClient } from "@supabase/supabase-js";
import type { DocumentType, OrgDocument } from "./types";

export const DOCUMENTS_BUCKET = "documents";
export const MAX_DOCUMENT_BYTES = 25 * 1024 * 1024;

export async function listDocuments(supabase: SupabaseClient): Promise<OrgDocument[]> {
  const { data, error } = await supabase
    .from("documents")
    .select("*")
    .order("created_at", { ascending: false })
    .returns<OrgDocument[]>();
  if (error) throw error;
  return data;
}

export async function getDocument(supabase: SupabaseClient, id: string): Promise<OrgDocument | null> {
  const { data, error } = await supabase
    .from("documents")
    .select("*")
    .eq("id", id)
    .returns<OrgDocument[]>()
    .maybeSingle();
  if (error) throw error;
  return data;
}

export interface DocumentInput {
  title: string;
  description: string | null;
  doc_type: DocumentType;
  category: string;
  version: string;
}

export async function createDocument(
  supabase: SupabaseClient,
  orgId: string,
  uploadedBy: string,
  input: DocumentInput & { storage_path: string; file_name: string; file_size: number | null; mime_type: string | null }
): Promise<void> {
  const { error } = await supabase.from("documents").insert({ ...input, org_id: orgId, uploaded_by: uploadedBy });
  if (error) throw error;
}

export async function updateDocument(supabase: SupabaseClient, id: string, input: DocumentInput): Promise<void> {
  const { error } = await supabase.from("documents").update(input).eq("id", id);
  if (error) throw error;
}

export async function deleteDocument(supabase: SupabaseClient, doc: OrgDocument): Promise<void> {
  const { error } = await supabase.from("documents").delete().eq("id", doc.id);
  if (error) throw error;
  // Best effort: the row is already gone, so a leftover object is harmless.
  await supabase.storage.from(DOCUMENTS_BUCKET).remove([doc.storage_path]);
}
