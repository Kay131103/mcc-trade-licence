import type { Application, Event } from "@/db/schema";
import { STEPS, slaInfo, stepOf } from "@/lib/flow";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { t, type Lang } from "@/lib/i18n";

/* ── status chip ────────────────────────────────────────────────────── */

const STATUS_STYLE: Record<string, string> = {
  NEW: "bg-sky-100 text-sky-800 ring-sky-200",
  DOCS_VERIFIED: "bg-violet-100 text-violet-800 ring-violet-200",
  INSPECTION_DONE: "bg-amber-100 text-amber-800 ring-amber-200",
  FEE_PAID: "bg-orange-100 text-orange-800 ring-orange-200",
  AWAITING_APPROVAL: "bg-orange-100 text-orange-800 ring-orange-200",
  APPROVED: "bg-emerald-100 text-emerald-800 ring-emerald-200",
  REJECTED: "bg-rose-100 text-rose-800 ring-rose-200",
  RETURNED: "bg-stone-100 text-stone-700 ring-stone-300",
};

export function StatusChip({ app, lang }: { app: Application; lang: Lang }) {
  const label = t(lang, `st_${app.status}` as Parameters<typeof t>[1]);
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${STATUS_STYLE[app.status] ?? "bg-stone-100"}`}>
      {label}
    </span>
  );
}

/* ── SAKALA deadline chip ───────────────────────────────────────────── */

export function SlaChip({ app, lang }: { app: Application; lang: Lang }) {
  const { state, daysLeft } = slaInfo(app);
  const map = {
    overdue: { cls: "bg-red-600 text-white", text: `${t(lang, "overdue")} · ${Math.abs(daysLeft)}d` },
    "due-today": { cls: "bg-amber-500 text-white", text: t(lang, "dueToday") },
    "on-track": { cls: "bg-emerald-600 text-white", text: `${t(lang, "daysLeft")} ${daysLeft}d` },
    done: { cls: "bg-stone-300 text-stone-700", text: t(lang, "done") },
  } as const;
  const s = map[state];
  return <span className={`inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-semibold ${s.cls}`}>{s.text}</span>;
}

/* ── step tracker ───────────────────────────────────────────────────── */

export function StepTracker({ app, lang }: { app: Application; lang: Lang }) {
  const current = stepOf(app);
  return (
    <ol className="flex flex-wrap gap-1.5 text-xs">
      {STEPS.map((s) => {
        const state = current > s.n ? "done" : current === s.n ? "now" : "todo";
        return (
          <li
            key={s.n}
            title={s[lang]}
            className={`flex items-center gap-1 rounded-full px-2.5 py-1 font-medium ${
              state === "now"
                ? "bg-teal-700 text-white"
                : state === "done"
                  ? "bg-teal-100 text-teal-800"
                  : "bg-stone-100 text-stone-500"
            }`}
          >
            <span className={`grid h-4 w-4 place-items-center rounded-full text-[10px] ${state === "now" ? "bg-white/25" : "bg-white ring-1 ring-stone-300"}`}>
              {state === "done" ? "✓" : s.n}
            </span>
            {s[lang]}
          </li>
        );
      })}
    </ol>
  );
}

/* ── stat card ──────────────────────────────────────────────────────── */

export function StatCard({ n, label, tone }: { n: number; label: string; tone?: string }) {
  const toneCls = tone ?? "text-teal-700";
  return (
    <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-stone-200">
      <div className={`text-2xl font-bold ${toneCls}`}>{n}</div>
      <div className="mt-0.5 text-xs text-stone-500">{label}</div>
    </div>
  );
}

/* ── key/value pair ─────────────────────────────────────────────────── */

export function KV({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wide text-stone-400">{k}</div>
      <div className="text-sm text-stone-800">{v}</div>
    </div>
  );
}

/* ── history timeline ───────────────────────────────────────────────── */

const ACTION_ICON: Record<string, string> = {
  SUBMITTED: "📥",
  DOCS_VERIFIED: "📋",
  INSPECTION_SUBMITTED: "🏠",
  FEE_RECORDED: "💰",
  APPROVED: "✅",
  REJECTED: "⛔",
  RETURNED: "↩️",
  RESUBMITTED: "🔁",
};

export function Timeline({ events, lang }: { events: Event[]; lang: Lang }) {
  if (events.length === 0) return <p className="text-sm text-stone-400">{t(lang, "empty")}</p>;
  return (
    <ul className="space-y-0">
      {events.map((e, i) => (
        <li key={e.id} className="relative flex gap-3 pb-4 last:pb-0">
          {i < events.length - 1 && <span className="absolute left-[13px] top-7 h-full w-px bg-stone-200" />}
          <span className="z-10 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white text-sm ring-1 ring-stone-200">
            {ACTION_ICON[e.action] ?? "•"}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 text-sm font-medium text-stone-800">
              <span>{t(lang, ("st_" + e.toStatus) as Parameters<typeof t>[1])}</span>
              {e.aiAssisted === 1 && (
                <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                  ✦ {t(lang, "aiAssistTag")}
                </span>
              )}
            </div>
            <div className="text-xs text-stone-500">
              {fmtDateTime(e.at)} · {e.actor}
            </div>
            {e.note && <div className="mt-1 rounded-md bg-stone-50 px-2.5 py-1.5 text-sm text-stone-700 ring-1 ring-stone-100">{e.note}</div>}
          </div>
        </li>
      ))}
    </ul>
  );
}

/* ── small section heading ──────────────────────────────────────────── */

export function SectionTitle({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-500">{children}</h2>
      {right}
    </div>
  );
}

export function AppDates({ app, lang }: { app: Application; lang: Lang }) {
  const { dueDate } = slaInfo(app);
  return (
    <div className="flex gap-6">
      <KV k={t(lang, "applyDate")} v={fmtDate(app.applyDate)} />
      <KV k={t(lang, "slaDue")} v={fmtDate(dueDate.toISOString().slice(0, 10))} />
    </div>
  );
}
