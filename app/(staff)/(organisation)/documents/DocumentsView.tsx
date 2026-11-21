"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import Badge from "@/components/ui/Badge";
import type { DocumentType, OrgDocument } from "@/lib/data/types";
import { DOC_TYPES, fileKind, formatSize } from "./constants";
import { deleteDocumentAction } from "./actions";
import DocumentDialog from "./DocumentDialog";

type Sort = "recent" | "name" | "type";
type Dialog = { doc?: OrgDocument; file?: File | null } | null;

const dateFmt = new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "short", year: "numeric" });

export default function DocumentsView({ documents, canManage }: { documents: OrgDocument[]; canManage: boolean }) {
  const [q, setQ] = useState("");
  const [type, setType] = useState<DocumentType | "all">("all");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState<Sort>("recent");
  const [view, setView] = useState<"list" | "grid">("list");
  const [dialog, setDialog] = useState<Dialog>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const categories = useMemo(() => [...new Set(documents.map((d) => d.category))].sort(), [documents]);
  const typeCounts = useMemo(() => {
    const m = new Map<string, number>();
    documents.forEach((d) => m.set(d.doc_type, (m.get(d.doc_type) ?? 0) + 1));
    return m;
  }, [documents]);

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const rows = documents.filter(
      (d) =>
        (type === "all" || d.doc_type === type) &&
        (category === "all" || d.category === category) &&
        (!needle || `${d.title} ${d.description ?? ""} ${d.category} ${d.file_name}`.toLowerCase().includes(needle))
    );
    rows.sort((a, b) =>
      sort === "name"
        ? a.title.localeCompare(b.title)
        : sort === "type"
          ? a.doc_type.localeCompare(b.doc_type) || a.title.localeCompare(b.title)
          : b.created_at.localeCompare(a.created_at)
    );
    return rows;
  }, [documents, q, type, category, sort]);

  const filtering = q !== "" || type !== "all" || category !== "all";

  function remove(id: string) {
    setError(null);
    startTransition(async () => {
      try {
        await deleteDocumentAction(id);
        setConfirmId(null);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not delete the document.");
      }
    });
  }

  const control = "h-10 rounded-md border bg-white px-3 text-sm";

  return (
    <div className="mt-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-gray-500">
        <span>
          {documents.length} {documents.length === 1 ? "document" : "documents"}
          {categories.length > 0 && ` · ${categories.length} ${categories.length === 1 ? "category" : "categories"}`}
        </span>
        {canManage && (
          <button
            type="button"
            onClick={() => setDialog({})}
            className="rounded-md bg-gray-900 px-3 py-2 text-sm font-medium text-white"
          >
            Upload document
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by name, description or category"
          aria-label="Search documents"
          className={`${control} min-w-0 flex-1 basis-64`}
        />
        <select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)} className={control}>
          <option value="all">All categories</option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value as Sort)} className={control}>
          <option value="recent">Newest first</option>
          <option value="name">Name A–Z</option>
          <option value="type">Type</option>
        </select>
        <div className="inline-flex overflow-hidden rounded-md border" role="group" aria-label="View">
          {(["list", "grid"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={`h-10 px-3 text-sm capitalize ${view === v ? "bg-gray-900 text-white" : "bg-white text-gray-600"}`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by type">
        <Chip active={type === "all"} onClick={() => setType("all")} label="All types" count={documents.length} />
        {DOC_TYPES.filter((t) => typeCounts.has(t.value)).map((t) => (
          <Chip
            key={t.value}
            active={type === t.value}
            onClick={() => setType(t.value)}
            label={t.label}
            count={typeCounts.get(t.value) ?? 0}
          />
        ))}
      </div>

      {canManage && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const f = e.dataTransfer.files[0];
            if (f) setDialog({ file: f });
          }}
          className={`flex items-center gap-3 rounded-lg border-2 border-dashed px-4 py-3 text-sm ${
            dragging ? "border-gray-900 bg-gray-100" : "border-gray-300 text-gray-500"
          }`}
        >
          <span>
            <strong className="text-gray-900">Drop a file here</strong> or{" "}
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              className="font-medium text-gray-900 underline"
            >
              browse
            </button>
            . PDF, Word, Excel and images up to 25 MB.
          </span>
          <input
            ref={fileInput}
            type="file"
            className="sr-only"
            aria-label="Choose a file to upload"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) setDialog({ file: f });
              e.target.value = "";
            }}
          />
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {visible.length === 0 ? (
        <div className="rounded-lg border bg-white px-4 py-12 text-center">
          <h2 className="font-semibold">{documents.length ? "No documents match" : "No documents yet"}</h2>
          <p className="mt-1 text-sm text-gray-500">
            {documents.length
              ? "Try a different search or clear the filters."
              : canManage
                ? "Upload your first policy, procedure or evidence file."
                : "Documents your organisation shares will appear here."}
          </p>
          {filtering && (
            <button
              type="button"
              onClick={() => {
                setQ("");
                setType("all");
                setCategory("all");
              }}
              className="mt-3 rounded-md border px-3 py-1.5 text-sm font-medium"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : view === "list" ? (
        <ul className="divide-y overflow-hidden rounded-lg border bg-white">
          {visible.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 hover:bg-gray-50">
              <FileIcon name={d.file_name} />
              <div className="min-w-0 flex-1 basis-56">
                <a
                  href={`/documents/${d.id}/open`}
                  target="_blank"
                  rel="noreferrer"
                  className="break-words font-medium hover:underline"
                >
                  {d.title}
                </a>
                <p className="truncate text-sm text-gray-500">
                  {d.category}
                  {d.description ? ` · ${d.description}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-3 text-sm text-gray-500">
                <TypeBadge type={d.doc_type} />
                <span className="tabular-nums">v{d.version}</span>
                <span className="hidden tabular-nums sm:inline">{dateFmt.format(new Date(d.created_at))}</span>
                {d.file_size != null && (
                  <span className="hidden tabular-nums md:inline">{formatSize(d.file_size)}</span>
                )}
              </div>
              <Actions
                doc={d}
                canManage={canManage}
                onEdit={() => setDialog({ doc: d })}
                onDelete={() => setConfirmId(d.id)}
              />
              {confirmId === d.id && (
                <Confirm
                  title={d.title}
                  pending={pending}
                  onCancel={() => setConfirmId(null)}
                  onConfirm={() => remove(d.id)}
                />
              )}
            </li>
          ))}
        </ul>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-3">
          {visible.map((d) => (
            <div key={d.id} className="flex min-w-0 flex-col gap-3 rounded-lg border bg-white p-4">
              <div className="flex items-start justify-between gap-2">
                <FileIcon name={d.file_name} />
                <span className="text-sm tabular-nums text-gray-500">v{d.version}</span>
              </div>
              <div className="min-w-0">
                <p className="break-words font-medium">{d.title}</p>
                <p className="text-sm text-gray-500">
                  {d.category} · {dateFmt.format(new Date(d.created_at))}
                </p>
              </div>
              <div>
                <TypeBadge type={d.doc_type} />
              </div>
              <div className="mt-auto">
                <Actions
                  doc={d}
                  canManage={canManage}
                  onEdit={() => setDialog({ doc: d })}
                  onDelete={() => setConfirmId(d.id)}
                />
              </div>
              {confirmId === d.id && (
                <Confirm
                  title={d.title}
                  pending={pending}
                  onCancel={() => setConfirmId(null)}
                  onConfirm={() => remove(d.id)}
                />
              )}
            </div>
          ))}
        </div>
      )}

      {dialog && <DocumentDialog doc={dialog.doc} initialFile={dialog.file} onClose={() => setDialog(null)} />}
    </div>
  );
}

function Chip({ active, onClick, label, count }: { active: boolean; onClick: () => void; label: string; count: number }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-full border px-3 py-1 text-sm ${
        active ? "border-gray-900 bg-gray-900 text-white" : "bg-white text-gray-600 hover:bg-gray-50"
      }`}
    >
      {label} <span className="tabular-nums opacity-70">{count}</span>
    </button>
  );
}

function TypeBadge({ type }: { type: DocumentType }) {
  const t = DOC_TYPES.find((x) => x.value === type);
  return <Badge tone={t?.tone ?? "gray"}>{t?.label ?? type}</Badge>;
}

function FileIcon({ name }: { name: string }) {
  const k = fileKind(name);
  return (
    <span
      aria-hidden="true"
      className={`grid h-11 w-9 flex-none place-items-center rounded border bg-gray-50 text-[10px] font-bold ${k.className}`}
    >
      {k.label}
    </span>
  );
}

function Actions({
  doc,
  canManage,
  onEdit,
  onDelete,
}: {
  doc: OrgDocument;
  canManage: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const btn = "rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-gray-50";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <a href={`/documents/${doc.id}/open`} target="_blank" rel="noreferrer" className={btn}>
        Open
      </a>
      <a href={`/documents/${doc.id}/open?download`} className={btn}>
        Download
      </a>
      {canManage && (
        <>
          <button type="button" onClick={onEdit} className={btn} aria-label={`Edit ${doc.title}`}>
            Edit
          </button>
          <button type="button" onClick={onDelete} className={`${btn} text-red-600`} aria-label={`Delete ${doc.title}`}>
            Delete
          </button>
        </>
      )}
    </div>
  );
}

function Confirm({
  title,
  pending,
  onCancel,
  onConfirm,
}: {
  title: string;
  pending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      role="alertdialog"
      className="flex w-full flex-wrap items-center gap-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700"
    >
      <span className="flex-1 basis-48 font-medium">Delete “{title}”? This removes the file for everyone.</span>
      <button type="button" onClick={onCancel} className="rounded-md border bg-white px-3 py-1.5 text-gray-700">
        Keep it
      </button>
      <button
        type="button"
        onClick={onConfirm}
        disabled={pending}
        className="rounded-md bg-red-600 px-3 py-1.5 font-medium text-white disabled:opacity-50"
      >
        {pending ? "Deleting…" : "Delete"}
      </button>
    </div>
  );
}
