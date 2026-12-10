import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { initDb } from "@/db";
import { applications, events } from "@/db/schema";
import { getLang } from "@/lib/session";
import { t, pick } from "@/lib/i18n";
import { DOCS, TRADES, WARDS, DOC_KEYS, type DocKey } from "@/lib/domain";
import { computeFee } from "@/lib/fees";
import { slaInfo, stepOf } from "@/lib/flow";
import { fmtDate, fmtMoney } from "@/lib/format";
import { aiCaseSummary, aiDocCheck, aiFeeAdvice } from "@/lib/ai";
import { StatusChip, SlaChip, StepTracker, Timeline, KV, SectionTitle } from "@/components/ui";
import { AiNote } from "@/components/AiNote";
import { InspectionForm } from "@/components/InspectionForm";
import { DecisionForm } from "@/components/DecisionForm";
import {
  verifyDocsAction,
  returnDocsAction,
  submitInspectionAction,
  recordFeeAction,
  decisionAction,
  resubmitAction,
} from "../../../actions";
import { isFoodTrade } from "@/lib/ai";

export default async function ApplicationDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ err?: string }>;
}) {
  const { id } = await params;
  const { err } = await searchParams;
  const lang = await getLang();
  const db = await initDb();

  const rows = await db.select().from(applications).where(eq(applications.id, Number(id)));
  const app = rows[0];
  if (!app) notFound();

  const evts = await db.select().from(events).where(eq(events.applicationId, app.id)).orderBy(desc(events.id));
  const step = stepOf(app);
  const open = !["APPROVED", "REJECTED"].includes(app.status);
  const trade = TRADES[app.tradeType as keyof typeof TRADES] ?? TRADES.KIRANA;
  const ward = WARDS[app.ward];
  const storedDocs = safeParse(app.docs);

  /* AI panels (server-computed; the officer edits / accepts) */
  const docAi = aiDocCheck(app);
  const feeAi = aiFeeAdvice(app);
  const feeSchedule = computeFee(app.tradeType, app.ward, app.areaSqft);
  const caseAi = aiCaseSummary(app, evts);

  const aiLabels = {
    suggestion: t(lang, "aiSuggestion"),
    use: t(lang, "useSuggestion"),
    aiTag: t(lang, "aiUsed"),
    disclaimer: t(lang, "aiNote"),
    noRisk: t(lang, "noRisk"),
  };

  return (
    <div className="space-y-6">
      <Link href="/" className="inline-block text-sm text-teal-700 hover:underline">
        ← {t(lang, "back")}
      </Link>

      {/* header */}
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
        <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <h1 className="text-xl font-bold text-stone-900">{pick(lang, app.businessNameKn, app.businessName)}</h1>
          <StatusChip app={app} lang={lang} />
          <SlaChip app={app} lang={lang} />
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          <KV k={t(lang, "applicant")} v={pick(lang, app.applicantNameKn, app.applicantName)} />
          <KV k={t(lang, "phone")} v={app.phone} />
          <KV k={t(lang, "tradeType")} v={pick(lang, trade.kn, trade.en)} />
          <KV k={t(lang, "ward")} v={ward ? `${pick(lang, ward.kn, ward.en)} · ${t(lang, "zone")} ${ward.zone}` : app.ward} />
          <KV k={t(lang, "area")} v={`${app.areaSqft} sq ft`} />
          <KV k={t(lang, "slaDue")} v={fmtDate(slaInfo(app).dueDate.toISOString().slice(0, 10))} />
        </div>
        <div className="mt-3 border-t border-stone-100 pt-3 text-sm text-stone-600">
          <span className="text-[11px] uppercase tracking-wide text-stone-400">{t(lang, "address")}: </span>
          {app.address}
        </div>
      </section>

      {/* step tracker */}
      {open && (
        <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-stone-200">
          <StepTracker app={app} lang={lang} />
        </section>
      )}

      {/* APPROVED — licence card */}
      {app.status === "APPROVED" && (
        <section className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-600">{t(lang, "licenceCard")}</p>
              <p className="mt-1 font-mono text-2xl font-bold text-emerald-900">{app.licenceNo}</p>
              <p className="mt-1 text-sm text-stone-600">
                {t(lang, "approvedOn")} {fmtDate(app.decidedDate)} · {app.decidedBy}
              </p>
            </div>
            <span className="grid h-16 w-16 place-items-center rounded-full bg-emerald-600 text-3xl text-white">✓</span>
          </div>
          {app.decisionNote && <p className="mt-3 rounded-md bg-white px-3 py-2 text-sm text-stone-700 ring-1 ring-emerald-100">{app.decisionNote}</p>}
        </section>
      )}

      {/* REJECTED banner */}
      {app.status === "REJECTED" && (
        <section className="rounded-2xl border border-rose-200 bg-rose-50 p-5">
          <p className="text-sm font-semibold uppercase tracking-wide text-rose-600">{t(lang, "rejected")}</p>
          <p className="mt-1 text-sm text-stone-700">{app.decisionNote}</p>
          <p className="mt-1 text-xs text-stone-500">
            {app.decidedBy} · {fmtDate(app.decidedDate)}
          </p>
        </section>
      )}

      {/* RETURNED banner + resubmit */}
      {app.status === "RETURNED" && (
        <section className="rounded-2xl border border-amber-300 bg-amber-50 p-5">
          <p className="text-sm font-semibold uppercase tracking-wide text-amber-700">{t(lang, "returned")}</p>
          <p className="mt-1 text-sm text-stone-700">{app.decisionNote || app.docNote}</p>
          <p className="mt-1 text-xs text-stone-500">
            {app.decidedBy} · {fmtDate(app.decidedDate)}
          </p>
          {app.decisionNote ? (
            <p className="mt-2 text-xs text-stone-500">{t(lang, "resubmitNote")}</p>
          ) : null}
          <form action={resubmitAction} className="mt-3 flex flex-wrap items-end gap-2">
            <input type="hidden" name="id" value={app.id} />
            <input
              name="note"
              placeholder={t(lang, "notes")}
              className="min-w-64 flex-1 rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
            <button className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800">
              🔁 {t(lang, "resubmit")}
            </button>
          </form>
        </section>
      )}

      {/* ── active step panel ── */}
      {open && step === 1 && (
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
          <SectionTitle>1 · {t(lang, "docVerification")}</SectionTitle>
          <form action={verifyDocsAction} className="space-y-4">
            <input type="hidden" name="id" value={app.id} />
            <div className="grid gap-2 sm:grid-cols-2">
              {DOC_KEYS.filter((k) => isFoodTrade(app) || !DOCS[k].requiredForFoodOnly).map((k: DocKey) => (
                <label
                  key={k}
                  className="flex items-center gap-2.5 rounded-lg border border-stone-200 px-3 py-2 text-sm hover:border-stone-300"
                >
                  <input type="checkbox" name="docs" value={k} defaultChecked={!!storedDocs[k]} className="h-4 w-4 accent-teal-700" />
                  <span className="font-medium text-stone-800">{pick(lang, DOCS[k].kn, DOCS[k].en)}</span>
                  {DOCS[k].requiredForFoodOnly && (
                    <span className="ml-auto text-[10px] text-amber-600">{t(lang, "docRequireFood")}</span>
                  )}
                </label>
              ))}
            </div>

            <AiNote
              lang={lang}
              draftKn={docAi.draftNoteKn}
              draftEn={docAi.draftNoteEn}
              flags={docAi.flags}
              targetId="doc-note"
              labels={aiLabels}
            />

            <div>
              <label htmlFor="doc-note" className="mb-1 block text-sm font-medium text-stone-700">
                {t(lang, "notes")}
              </label>
              <textarea
                id="doc-note"
                name="note"
                rows={3}
                defaultValue={app.docNote}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button className="rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800">
                ✓ {t(lang, "markDocsVerified")}
              </button>
              <button formAction={returnDocsAction} className="rounded-lg border border-amber-400 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-800 hover:bg-amber-100">
                ↩️ {t(lang, "returnMissingDocs")}
              </button>
            </div>
            {err === "note" && <p className="text-sm text-rose-600">{t(lang, "decisionNoteReq")}</p>}
          </form>
        </section>
      )}

      {open && step === 2 && (
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
          <SectionTitle>2 · {t(lang, "fieldInspection")}</SectionTitle>
          <InspectionForm
            app={app}
            lang={lang}
            action={submitInspectionAction}
            labels={{
              heading: t(lang, "inspectionChecklist"),
              notesLabel: t(lang, "inspectionNotesLabel"),
              submit: t(lang, "submitInspection"),
              aiHeading: t(lang, "aiDraft"),
              use: t(lang, "useSuggestion"),
              noRisk: t(lang, "noRisk"),
              disclaimer: t(lang, "aiNote"),
              inspectedBy: t(lang, "inspectedBy"),
            }}
          />
        </section>
      )}

      {open && step === 3 && (
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
          <SectionTitle>3 · {t(lang, "feeAssessment")}</SectionTitle>
          <form action={recordFeeAction} className="space-y-4">
            <input type="hidden" name="id" value={app.id} />
            <table className="w-full max-w-md text-sm">
              <tbody className="divide-y divide-stone-100">
                {feeSchedule.lines.map((l, i) => (
                  <tr key={i}>
                    <td className="py-1.5 text-stone-600">{pick(lang, l.labelKn, l.labelEn)}</td>
                    <td className="py-1.5 text-right font-medium text-stone-800">{fmtMoney(l.amount)}</td>
                  </tr>
                ))}
                <tr className="bg-teal-50/60">
                  <td className="py-2 font-semibold text-teal-900">{t(lang, "feeTotal")}</td>
                  <td className="py-2 text-right text-base font-bold text-teal-900">{fmtMoney(feeSchedule.total)}</td>
                </tr>
              </tbody>
            </table>

            <AiNote
              lang={lang}
              draftKn={feeAi.noteKn}
              draftEn={feeAi.noteEn}
              flags={feeAi.flags}
              targetId="fee-amount"
              labels={aiLabels}
            />

            <div className="max-w-xs">
              <label htmlFor="fee-amount" className="mb-1 block text-sm font-medium text-stone-700">
                {t(lang, "feeOverride")}
              </label>
              <input
                id="fee-amount"
                name="amount"
                type="number"
                min={0}
                defaultValue={app.feeAmount ?? feeSchedule.total}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
            </div>
            {err === "fee" && <p className="text-sm text-rose-600">{t(lang, "feeAmountReq")}</p>}

            <button className="rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800">
              💰 {t(lang, "markFeePaid")}
            </button>
          </form>
        </section>
      )}

      {open && step === 4 && (
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
          <SectionTitle>4 · {t(lang, "finalDecision")}</SectionTitle>
          <DecisionForm
            app={app}
            lang={lang}
            ai={caseAi}
            action={decisionAction}
            labels={{
              summary: t(lang, "caseSummary"),
              recommend: t(lang, "recommend"),
              flags: t(lang, "riskFlags"),
              noteLabel: t(lang, "decisionNoteLabel"),
              approve: t(lang, "approve"),
              reject: t(lang, "reject"),
              return: t(lang, "return"),
              use: t(lang, "useSuggestion"),
              record: t(lang, "recordDecision"),
              disclaimer: t(lang, "aiNote"),
              aiTag: t(lang, "aiUsed"),
              noRisk: t(lang, "noRisk"),
            }}
          />
          {err === "note" && <p className="mt-2 text-sm text-rose-600">{t(lang, "decisionNoteReq")}</p>}
        </section>
      )}

      {/* ── case file: records from completed steps ── */}
      {(app.docsVerified === 1 || app.inspectionDate) && (
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
          <SectionTitle>{lang === "kn" ? "ಪೂರ್ಣಗೊಂಡ ಹಂತಗಳ ದಾಖಲೆ" : "Completed steps"}</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2">
            {app.docsVerified === 1 && (
              <div className="rounded-lg bg-stone-50 p-3 ring-1 ring-stone-100">
                <p className="text-xs font-semibold uppercase text-stone-400">1 · {t(lang, "docVerification")}</p>
                <ul className="mt-1.5 space-y-0.5 text-sm text-stone-700">
                  {DOC_KEYS.map((k) => {
                    const have = !!storedDocs[k];
                    const relevant = isFoodTrade(app) || !DOCS[k].requiredForFoodOnly;
                    if (!relevant) return null;
                    return (
                      <li key={k}>
                        {have ? "✅" : "❌"} {pick(lang, DOCS[k].kn, DOCS[k].en)}
                      </li>
                    );
                  })}
                </ul>
                {app.docNote && <p className="mt-2 text-xs text-stone-500">{app.docNote}</p>}
              </div>
            )}
            {app.inspectionDate && (
              <div className="rounded-lg bg-stone-50 p-3 ring-1 ring-stone-100">
                <p className="text-xs font-semibold uppercase text-stone-400">2 · {t(lang, "fieldInspection")}</p>
                <p className="mt-1.5 text-sm text-stone-700">
                  {fmtDate(app.inspectionDate)} · {app.inspectionBy}
                </p>
                {app.inspectionNotes && <p className="mt-1 text-xs text-stone-500">{app.inspectionNotes}</p>}
              </div>
            )}
            {app.feePaid === 1 && (
              <div className="rounded-lg bg-stone-50 p-3 ring-1 ring-stone-100">
                <p className="text-xs font-semibold uppercase text-stone-400">3 · {t(lang, "feeAssessment")}</p>
                <p className="mt-1.5 text-sm font-semibold text-stone-800">
                  {fmtMoney(app.feeAmount)} · {t(lang, "feePaidLabel")}
                </p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ── history ── */}
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
        <SectionTitle>{t(lang, "history")}</SectionTitle>
        <Timeline events={evts} lang={lang} />
      </section>
    </div>
  );
}

function safeParse(json: string): Record<string, boolean> {
  try {
    return JSON.parse(json || "{}") as Record<string, boolean>;
  } catch {
    return {};
  }
}
