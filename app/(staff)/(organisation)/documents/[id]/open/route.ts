import { NextResponse } from "next/server";
import { DOCUMENTS_BUCKET, getDocument } from "@/lib/data/documents";
import { createClient } from "@/lib/supabase/server";

// Opens a document through a short-lived signed URL so the private bucket
// never needs public links. RLS decides whether the caller can see the row.
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(new URL("/login", request.url));

  const doc = await getDocument(supabase, id);
  if (!doc) return new NextResponse("Not found", { status: 404 });

  const { data, error } = await supabase.storage
    .from(DOCUMENTS_BUCKET)
    .createSignedUrl(doc.storage_path, 60, { download: new URL(request.url).searchParams.has("download") ? doc.file_name : false });
  if (error || !data) return new NextResponse("File unavailable", { status: 404 });
  return NextResponse.redirect(data.signedUrl);
}
