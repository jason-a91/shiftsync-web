export type UserRole = "super_admin" | "admin" | "coordinator" | "staff" | "participant";

export const ROLES: UserRole[] = ["super_admin", "admin", "coordinator", "staff", "participant"];

// Keep this in sync with the `role_permissions` seed data in
// supabase/migrations/0001_foundation.sql through 0004_money.sql — that
// table is what RLS policies consult via has_permission(); this map is what
// the app/UI layer consults via can(). Add a capability to both places together.
export const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  super_admin: [
    "organisations.manage",
    "users.manage",
    "participants.manage",
    "staff.manage",
    "intakes.manage",
    "onboarding.manage",
    "shifts.manage",
    "tasks.manage",
    "billing.manage",
    "timesheets.manage",
    "expenses.manage",
    "documents.manage",
    "instructions.manage",
  ],
  admin: [
    "organisations.manage",
    "users.manage",
    "participants.manage",
    "staff.manage",
    "intakes.manage",
    "onboarding.manage",
    "shifts.manage",
    "tasks.manage",
    "billing.manage",
    "timesheets.manage",
    "expenses.manage",
    "documents.manage",
    "instructions.manage",
  ],
  coordinator: [
    "participants.manage",
    "staff.manage",
    "intakes.manage",
    "onboarding.manage",
    "shifts.manage",
    "tasks.manage",
    "billing.manage",
    "timesheets.manage",
    "expenses.manage",
    "documents.manage",
  ],
  staff: [],
  participant: [],
};

export function can(role: UserRole | null | undefined, permission: string): boolean {
  if (!role) return false;
  if (role === "super_admin") return true;
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function hasAnyPermission(role: UserRole | null | undefined, permissions: string[]): boolean {
  return permissions.some((permission) => can(role, permission));
}

// Nav/route "modules", one per app/(staff)/(group) directory (see
// app/(staff)/layout.tsx) plus the participant portal. Every page's URL is
// registered in PAGE_GROUPS below so middleware.ts can look up which of
// these gates it — this is the single per-route metadata table the
// Base44 app never had (every page there self-gated ad hoc instead).
export const ROUTE_GROUP_ROLES: Record<string, UserRole[]> = {
  platform: ["super_admin"],
  "daily-ops": ["admin", "coordinator", "staff"],
  people: ["admin", "coordinator", "staff"],
  care: ["admin", "coordinator", "staff"],
  money: ["admin", "coordinator", "staff"],
  "quality-safety": ["admin", "coordinator", "staff"],
  training: ["admin", "coordinator", "staff"],
  organisation: ["admin", "coordinator", "staff"],
  portal: ["participant"],
};

export function canAccessRouteGroup(role: UserRole | null | undefined, group: string): boolean {
  if (!role) return false;
  if (role === "super_admin") return true;
  return ROUTE_GROUP_ROLES[group]?.includes(role) ?? false;
}

// Path -> route group. Extend this as each phase adds real pages; a path
// matches if it equals a key or starts with "<key>/".
export const PAGE_GROUPS: Record<string, string> = {
  "/organisations": "platform",
  "/dashboard": "daily-ops",
  "/my-workday": "daily-ops",
  "/roster": "daily-ops",
  "/shift-notes": "daily-ops",
  "/tasks": "daily-ops",
  "/messages": "daily-ops",
  "/participants": "people",
  "/intake": "people",
  "/staff": "people",
  "/staff-onboarding": "people",
  "/progress-reports": "care",
  "/care-instructions": "care",
  "/behaviour-support": "care",
  "/bsp-supervision": "care",
  "/pac-call-guide": "care",
  "/billing": "money",
  "/billing-approval": "money",
  "/timesheets": "money",
  "/expense-claims": "money",
  "/staff-hours": "money",
  "/compliance": "quality-safety",
  "/incidents": "quality-safety",
  "/complaints": "quality-safety",
  "/risk": "quality-safety",
  "/governance": "quality-safety",
  "/conflicts-of-interest": "quality-safety",
  "/continuity": "quality-safety",
  "/qa-register": "quality-safety",
  "/continuous-improvement": "quality-safety",
  "/audits": "quality-safety",
  "/reports": "quality-safety",
  "/training": "training",
  "/capability-matrix": "training",
  "/kpi-tracker": "training",
  "/documents": "organisation",
  "/files": "organisation",
  "/handbook": "organisation",
  "/settings": "organisation",
  "/users": "organisation",
  "/portal": "portal",
  "/my-id": "portal",
  "/history": "portal",
};

export function groupForPath(pathname: string): string | null {
  const matches = Object.keys(PAGE_GROUPS).filter(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );
  if (matches.length === 0) return null;
  matches.sort((a, b) => b.length - a.length);
  return PAGE_GROUPS[matches[0]];
}

export const DEFAULT_STAFF_PATH = "/dashboard";
export const DEFAULT_PARTICIPANT_PATH = "/portal";

export function defaultPathForRole(role: UserRole | null | undefined): string {
  return role === "participant" ? DEFAULT_PARTICIPANT_PATH : DEFAULT_STAFF_PATH;
}
