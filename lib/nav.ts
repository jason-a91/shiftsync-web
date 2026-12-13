export interface NavItem {
  label: string;
  href: string;
}

export interface NavSection {
  label: string;
  group: string;
  items: NavItem[];
}

// One placeholder page per module for Phase 0. Later phases add items here
// as real pages land — see the matching group's directory under
// app/(staff)/(<group>)/.
export const NAV_SECTIONS: NavSection[] = [
  { label: "Platform", group: "platform", items: [{ label: "Organisations", href: "/organisations" }] },
  {
    label: "Daily ops",
    group: "daily-ops",
    items: [
      { label: "Dashboard", href: "/dashboard" },
      { label: "My workday", href: "/my-workday" },
      { label: "Roster", href: "/roster" },
      { label: "Shift notes", href: "/shift-notes" },
      { label: "Tasks", href: "/tasks" },
      { label: "Messages", href: "/messages" },
    ],
  },
  {
    label: "People",
    group: "people",
    items: [
      { label: "Participants", href: "/participants" },
      { label: "Staff", href: "/staff" },
      { label: "Client intake", href: "/intake" },
      { label: "Staff onboarding", href: "/staff-onboarding" },
    ],
  },
  {
    label: "Care & plans",
    group: "care",
    items: [
      { label: "Care instructions", href: "/care-instructions" },
      { label: "Progress reports", href: "/progress-reports" },
    ],
  },
  {
    label: "Money",
    group: "money",
    items: [
      { label: "Billing", href: "/billing" },
      { label: "Billing approval", href: "/billing-approval" },
      { label: "Timesheets", href: "/timesheets" },
      { label: "Expense claims", href: "/expense-claims" },
      { label: "Staff hours", href: "/staff-hours" },
    ],
  },
  { label: "Quality & safety", group: "quality-safety", items: [{ label: "Compliance hub", href: "/compliance" }] },
  { label: "Training", group: "training", items: [{ label: "Training", href: "/training" }] },
  {
    label: "Organisation",
    group: "organisation",
    items: [
      { label: "File repository", href: "/documents" },
      { label: "Users & access", href: "/users" },
    ],
  },
];
