import type { Application } from "@/db/schema";

/**
 * Workflow state machine.
 *
 *   NEW ──(docs verified)──▶ DOCS_VERIFIED ──(inspection)──▶ INSPECTION_DONE
 *        ──(fee paid)──▶ FEE_PAID (= AWAITING_APPROVAL) ──(decision)──▶
 *        APPROVED | REJECTED
 *
 * RETURNED sends the application back to the applicant; a resubmission
 * moves it to NEW again, preserving the full history.
 */
export type Status =
  | "NEW"
  | "DOCS_VERIFIED"
  | "INSPECTION_DONE"
  | "FEE_PAID"
  | "AWAITING_APPROVAL"
  | "APPROVED"
  | "REJECTED"
  | "RETURNED";

/** Terminal/exception states first, then the four working steps. */
export const STEPS = [
  { n: 1, key: "DOCS", kn: "ದಾಖಲೆ ಪರಿಶೀಲನೆ", en: "Document verification" },
  { n: 2, key: "INSPECTION", kn: "ಕ್ಷೇತ್ರ ಪರಿಶೀಲನೆ", en: "Field inspection" },
  { n: 3, key: "FEE", kn: "ಶುಲ್ಕ ನಿಗದಿ", en: "Fee assessment" },
  { n: 4, key: "APPROVAL", kn: "ಅಂತಿಮ ನಿರ್ಧಾರ", en: "Final decision" },
] as const;

const STATUS_TO_STEP: Record<string, number> = {
  NEW: 1,
  RETURNED: 1,
  DOCS_VERIFIED: 2,
  INSPECTION_DONE: 3,
  FEE_PAID: 4,
  AWAITING_APPROVAL: 4,
  APPROVED: 5,
  REJECTED: 5,
};

export function stepOf(app: Pick<Application, "status">): number {
  return STATUS_TO_STEP[app.status] ?? 1;
}

export function isTerminal(status: string): boolean {
  return status === "APPROVED" || status === "REJECTED";
}

export function nextStatus(status: string): Status {
  switch (status) {
    case "NEW":
      return "DOCS_VERIFIED";
    case "DOCS_VERIFIED":
      return "INSPECTION_DONE";
    case "INSPECTION_DONE":
    case "FEE_PAID":
    case "AWAITING_APPROVAL":
      return "AWAITING_APPROVAL";
    default:
      return "NEW";
  }
}

export const OPEN_STATUSES: string[] = [
  "NEW",
  "DOCS_VERIFIED",
  "INSPECTION_DONE",
  "FEE_PAID",
  "AWAITING_APPROVAL",
  "RETURNED",
];

/** SAKALA-style service guarantee: a decision is due within 10 working-ish days. */
export const SLA_DAYS = 10;

export function slaInfo(app: Application, today = new Date()): {
  dueDate: Date;
  daysLeft: number;
  state: "overdue" | "due-today" | "on-track" | "done";
} {
  const applied = new Date(app.applyDate + "T00:00:00");
  const dueDate = new Date(applied);
  dueDate.setDate(dueDate.getDate() + SLA_DAYS);
  const daysLeft = Math.round(
    (dueDate.getTime() - today.setHours(0, 0, 0, 0)) / 86400000
  );
  const done = isTerminal(app.status);
  return {
    dueDate,
    daysLeft,
    state: done
      ? "done"
      : daysLeft < 0
        ? "overdue"
        : daysLeft === 0
          ? "due-today"
          : "on-track",
  };
}

/**
 * Priority score for the dashboard queue: overdue applications and ones
 * with pending rework float to the top, then plain age.
 */
export function priorityScore(app: Application): number {
  const { daysLeft } = slaInfo(app);
  const overdue = daysLeft < 0 ? Math.abs(daysLeft) * 10 : 0;
  const returned = app.status === "RETURNED" ? 25 : 0;
  const age = Math.max(0, 10 - daysLeft);
  return overdue * 10 + returned + age;
}
