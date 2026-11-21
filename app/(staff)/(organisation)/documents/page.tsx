import { listDocuments } from "@/lib/data/documents";
import { requireCurrentProfile } from "@/lib/current-profile";
import { can } from "@/lib/rbac/policy";
import DocumentsView from "./DocumentsView";

export default async function DocumentsPage() {
  const { supabase, profile } = await requireCurrentProfile();
  const documents = await listDocuments(supabase);
  const canManage = can(profile.role, "documents.manage");

  return (
    <div>
      <div className="mb-1">
        <h1 className="text-2xl font-semibold">File repository</h1>
        <p className="text-sm text-gray-500">Policies, procedures, forms and evidence documents</p>
      </div>
      <DocumentsView documents={documents} canManage={canManage} />
    </div>
  );
}
