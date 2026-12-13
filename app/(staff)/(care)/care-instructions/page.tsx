import Badge from "@/components/ui/Badge";
import { listParticipants } from "@/lib/data/participants";
import {
  listAcknowledgements,
  listAllocatedWorkers,
  listInstructions,
  type CareInstructionWithParticipant,
} from "@/lib/data/care-instructions";
import { requireCurrentProfile } from "@/lib/current-profile";
import { can } from "@/lib/rbac/policy";
import AcknowledgeButton from "./AcknowledgeButton";
import DeleteInstructionButton from "./DeleteInstructionButton";
import InstructionForm from "./InstructionForm";

const AUDIENCE_LABEL = {
  all: "Support workers & therapy assistants",
  support_worker: "Support workers",
  therapy_assistant: "Therapy assistants",
} as const;

const dateFmt = new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "short", year: "numeric" });

function groupByParticipant(rows: CareInstructionWithParticipant[]) {
  const groups = new Map<string, { name: string; items: CareInstructionWithParticipant[] }>();
  for (const row of rows) {
    const g = groups.get(row.participant_id) ?? { name: row.participant_name || "Unknown participant", items: [] };
    g.items.push(row);
    groups.set(row.participant_id, g);
  }
  return [...groups.entries()]
    .map(([id, g]) => ({ id, ...g }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

function Hero({ title, subtitle, action }: { title: string; subtitle: string; action?: React.ReactNode }) {
  return (
    <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-900 to-fuchsia-700 px-6 py-8 text-white sm:px-8">
      <div className="pointer-events-none absolute -right-10 -top-16 h-64 w-64 rounded-full bg-white/10" />
      <div className="pointer-events-none absolute -bottom-20 right-24 h-40 w-40 rounded-full bg-white/10" />
      <div className="relative flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">{title}</h1>
          <p className="mt-2 max-w-xl text-sm text-white/85">{subtitle}</p>
        </div>
        {action}
      </div>
    </section>
  );
}

export default async function CareInstructionsPage() {
  const { supabase, profile } = await requireCurrentProfile();
  const canManage = can(profile.role, "instructions.manage");

  const instructions = await listInstructions(supabase);
  const acks = await listAcknowledgements(
    supabase,
    instructions.map((i) => i.id)
  );
  const ackKey = (instructionId: string, profileId: string, version: number) =>
    `${instructionId}:${profileId}:${version}`;
  const ackSet = new Set(acks.map((a) => ackKey(a.instruction_id, a.profile_id, a.version)));
  const groups = groupByParticipant(instructions);

  // ---------------------------------------------------------------- Staff view
  if (!canManage) {
    const unread = instructions.filter((i) => !ackSet.has(ackKey(i.id, profile.id, i.version))).length;

    return (
      <div className="mx-auto max-w-4xl">
        <Hero
          title="Care instructions"
          subtitle={
            instructions.length === 0
              ? "Instructions from your supervisor for the participants you support will appear here."
              : `${instructions.length} ${instructions.length === 1 ? "plan" : "plans"} for your participants · ${unread} to read`
          }
        />

        <div className="mt-6 space-y-8">
          {groups.map((group) => (
            <section key={group.id}>
              <h2 className="text-sm font-semibold text-gray-900">{group.name}</h2>
              <div className="mt-3 space-y-4">
                {group.items.map((i) => {
                  const acknowledged = ackSet.has(ackKey(i.id, profile.id, i.version));
                  return (
                    <article key={i.id} className="rounded-xl border bg-white p-5 shadow-sm">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="font-semibold text-gray-900">{i.title}</h3>
                          <p className="mt-0.5 text-xs text-gray-500">
                            Version {i.version}
                            {i.published_at && ` · published ${dateFmt.format(new Date(i.published_at))}`}
                            {i.review_date && ` · review by ${dateFmt.format(new Date(`${i.review_date}T00:00:00Z`))}`}
                          </p>
                        </div>
                        <Badge tone={acknowledged ? "green" : "amber"}>{acknowledged ? "Read" : "Needs reading"}</Badge>
                      </div>
                      <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-gray-800">{i.body}</p>
                      {!acknowledged && (
                        <div className="mt-4">
                          <AcknowledgeButton instructionId={i.id} version={i.version} />
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
          {groups.length === 0 && (
            <p className="rounded-xl border border-dashed p-8 text-center text-sm text-gray-400">
              No instructions have been shared with you yet.
            </p>
          )}
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------- Supervisor view
  const participants = await listParticipants(supabase, { activeOnly: true });
  const participantOptions = participants.map((p) => ({ id: p.id, name: p.name }));
  const allocated = await listAllocatedWorkers(
    supabase,
    groups.map((g) => g.id)
  );

  const published = instructions.filter((i) => i.status === "published");
  const pendingAcks = published.reduce((total, i) => {
    const workers = allocated.get(i.participant_id) ?? [];
    return total + workers.filter((w) => !ackSet.has(ackKey(i.id, w.profile_id, i.version))).length;
  }, 0);
  const drafts = instructions.length - published.length;

  return (
    <div className="mx-auto max-w-5xl">
      <Hero
        title="Care instructions"
        subtitle="Write the plan for each participant and share it with the support workers and therapy assistants allocated to them."
        action={
          <InstructionForm
            participants={participantOptions}
            trigger={
              <button type="button" className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-gray-900">
                New instructions
              </button>
            }
          />
        }
      />

      <h2 className="mt-6 text-sm font-semibold text-gray-900">Overview</h2>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Published plans", value: published.length },
          { label: "Drafts", value: drafts },
          { label: "Participants covered", value: new Set(published.map((i) => i.participant_id)).size },
          { label: "Acknowledgements outstanding", value: pendingAcks },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border bg-white p-4 shadow-sm">
            <div className="text-xs leading-snug text-gray-500">{s.label}</div>
            <div className="mt-2 text-2xl font-bold text-gray-900">{s.value}</div>
          </div>
        ))}
      </div>

      <div className="mt-8 space-y-8">
        {groups.map((group) => {
          const workers = allocated.get(group.id) ?? [];
          return (
            <section key={group.id}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-sm font-semibold text-gray-900">{group.name}</h2>
                <span className="text-xs text-gray-500">
                  {workers.length === 0
                    ? "No staff allocated yet"
                    : `Allocated: ${workers.map((w) => w.name).join(", ")}`}
                </span>
              </div>
              <div className="mt-3 grid gap-4 md:grid-cols-2">
                {group.items.map((i) => {
                  const isPublished = i.status === "published";
                  const pending = workers.filter((w) => !ackSet.has(ackKey(i.id, w.profile_id, i.version)));
                  return (
                    <article key={i.id} className="overflow-hidden rounded-xl border bg-white shadow-sm">
                      <div
                        className={`px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white ${
                          isPublished ? "bg-gradient-to-br from-emerald-500 to-teal-600" : "bg-gradient-to-br from-gray-400 to-gray-500"
                        }`}
                      >
                        {isPublished ? `Published · v${i.version}` : "Draft"}
                      </div>
                      <div className="p-4">
                        <h3 className="font-semibold text-gray-900">{i.title}</h3>
                        <p className="mt-0.5 text-xs text-gray-500">
                          {AUDIENCE_LABEL[i.audience]}
                          {i.review_date && ` · review by ${dateFmt.format(new Date(`${i.review_date}T00:00:00Z`))}`}
                        </p>
                        <p className="mt-3 line-clamp-3 whitespace-pre-wrap text-sm text-gray-600">{i.body}</p>

                        {isPublished && (
                          <div className="mt-3">
                            <Badge tone={pending.length === 0 && workers.length > 0 ? "green" : "amber"}>
                              {workers.length === 0
                                ? "No one to acknowledge"
                                : `${workers.length - pending.length} of ${workers.length} acknowledged`}
                            </Badge>
                            {pending.length > 0 && (
                              <p className="mt-1 text-xs text-gray-500">
                                Waiting on: {pending.map((w) => w.name).join(", ")}
                              </p>
                            )}
                          </div>
                        )}

                        <div className="mt-4 flex items-center gap-2">
                          <InstructionForm
                            participants={participantOptions}
                            instruction={i}
                            trigger={
                              <button type="button" className="rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-gray-50">
                                Edit
                              </button>
                            }
                          />
                          <DeleteInstructionButton id={i.id} title={i.title} />
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}
        {groups.length === 0 && (
          <p className="rounded-xl border border-dashed p-8 text-center text-sm text-gray-400">
            No instructions yet. Use &ldquo;New instructions&rdquo; to write the first plan.
          </p>
        )}
      </div>
    </div>
  );
}
