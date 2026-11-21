"use client";

import { useRef, useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import type { OrgDocument } from "@/lib/data/types";
import { ACCEPT, CATEGORIES, DOC_TYPES, formatSize, MAX_BYTES } from "./constants";
import { createDocumentAction, prepareUploadAction, updateDocumentAction } from "./actions";

const BUCKET = "documents";

function stripExt(name: string) {
  return name.replace(/\.[^.]+$/, "");
}

export default function DocumentDialog({
  doc,
  initialFile,
  onClose,
}: {
  doc?: OrgDocument;
  initialFile?: File | null;
  onClose: () => void;
}) {
  const editing = !!doc;
  const [file, setFile] = useState<File | null>(initialFile ?? null);
  const [title, setTitle] = useState(doc?.title ?? (initialFile ? stripExt(initialFile.name) : ""));
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const categories = doc && !CATEGORIES.includes(doc.category) ? [doc.category, ...CATEGORIES] : CATEGORIES;

  function pick(f: File | null | undefined) {
    if (!f) return;
    if (f.size > MAX_BYTES) {
      setError("That file is over 25 MB. Choose a smaller one.");
      return;
    }
    setError(null);
    setFile(f);
    if (!title) setTitle(stripExt(f.name));
  }

  function submit(formData: FormData) {
    setError(null);
    const details = {
      title: String(formData.get("title") ?? ""),
      description: String(formData.get("description") ?? ""),
      doc_type: String(formData.get("doc_type") ?? "other"),
      category: String(formData.get("category") ?? "General"),
      version: String(formData.get("version") ?? "1.0"),
    };
    startTransition(async () => {
      try {
        if (doc) {
          await updateDocumentAction(doc.id, details);
        } else {
          if (!file) {
            setError("Choose a file to upload.");
            return;
          }
          const { path, token } = await prepareUploadAction(file.name, file.size);
          const { error: upErr } = await createClient().storage.from(BUCKET).uploadToSignedUrl(path, token, file);
          if (upErr) throw upErr;
          try {
            await createDocumentAction({
              ...details,
              storage_path: path,
              file_name: file.name,
              file_size: file.size,
              mime_type: file.type || null,
            });
          } catch (saveErr) {
            await createClient().storage.from(BUCKET).remove([path]);
            throw saveErr;
          }
        }
        onClose();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
      }
    });
  }

  const field = "mt-1 w-full rounded-md border bg-white px-3 py-1.5 text-sm";

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40"
      onMouseDown={(e) => e.target === e.currentTarget && !pending && onClose()}
      onKeyDown={(e) => e.key === "Escape" && !pending && onClose()}
    >
      <form
        action={submit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="doc-dialog-title"
        className="flex h-full w-full max-w-md flex-col gap-4 overflow-y-auto bg-white p-6 shadow-xl"
      >
        <h2 id="doc-dialog-title" className="text-lg font-semibold">
          {editing ? "Edit document" : "Upload document"}
        </h2>

        {doc ? (
          <p className="rounded-md bg-gray-50 px-3 py-2 text-sm text-gray-600">
            File: <span className="font-medium text-gray-900">{doc.file_name}</span>
            <span className="block text-xs text-gray-500">
              To replace the file, upload the new one and delete this entry.
            </span>
          </p>
        ) : (
          <div>
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPT}
              className="sr-only"
              aria-label="Choose a file"
              onChange={(e) => pick(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className={`flex w-full items-center gap-3 rounded-lg border-2 border-dashed p-4 text-left text-sm ${
                file ? "border-green-500 bg-green-50" : "border-gray-300 text-gray-600 hover:bg-gray-50"
              }`}
            >
              {file ? (
                <span>
                  <span className="block font-medium text-gray-900">{file.name}</span>
                  <span className="text-xs text-gray-600">
                    {formatSize(file.size)} · click to choose a different file
                  </span>
                </span>
              ) : (
                <span>
                  <span className="block font-medium text-gray-900">Choose a file</span>
                  <span className="text-xs">PDF, Word, Excel, PowerPoint or image, up to 25 MB</span>
                </span>
              )}
            </button>
          </div>
        )}

        <div>
          <label htmlFor="title" className="block text-sm font-medium text-gray-700">
            Title
          </label>
          <input
            id="title"
            name="title"
            autoFocus
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={field}
          />
          <p className="mt-1 text-xs text-gray-500">The name staff would search for.</p>
        </div>
        <div>
          <label htmlFor="description" className="block text-sm font-medium text-gray-700">
            Description <span className="font-normal text-gray-400">(optional)</span>
          </label>
          <input id="description" name="description" defaultValue={doc?.description ?? ""} className={field} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="doc_type" className="block text-sm font-medium text-gray-700">
              Type
            </label>
            <select id="doc_type" name="doc_type" required defaultValue={doc?.doc_type ?? "form"} className={field}>
              {DOC_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="category" className="block text-sm font-medium text-gray-700">
              Category
            </label>
            <select id="category" name="category" defaultValue={doc?.category ?? "General"} className={field}>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="version" className="block text-sm font-medium text-gray-700">
            Version
          </label>
          <input id="version" name="version" required defaultValue={doc?.version ?? "1.0"} className={field} />
        </div>

        {error && (
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="mt-auto flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            className="rounded-md border px-3 py-2 text-sm font-medium"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={pending}
            className="rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {pending ? (editing ? "Saving…" : "Uploading…") : editing ? "Save changes" : "Upload"}
          </button>
        </div>
      </form>
    </div>
  );
}
