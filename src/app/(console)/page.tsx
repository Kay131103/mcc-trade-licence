import Link from "next/link";
import { desc } from "drizzle-orm";
import { initDb } from "@/db";
import { applications } from "@/db/schema";
import { getLang } from "@/lib/session";
import { t, pick } from "@/lib/i18n";
import { TRADES, WARDS } from "@/lib/domain";
import { OPEN_STATUSES, slaInfo, priorityScore } from "@/lib/flow";
import { StatCard, StatusChip, SlaChip, SectionTitle } from "@/components/ui";

export default async function Dashboard() {
  const lang = await getLang();
  const db = await initDb();
  const apps = await db.select().from(applications).orderBy(desc(applications.id));

  const open = apps.filter((a) => OPEN_STATUSES.includes(a.status));
  const overdue = open.filter((a) => slaInfo(a).state === "overdue");
  const count = (s: string) => apps.filter((a) => a.status === s).length;
  const monthApproved = apps.filter(
    (a) => a.status === "APPROVED" && a.decidedDate?.slice(0, 7) === new Date().toISOString().slice(0, 7)
  ).length;

  // Needs-attention queue: overdue first, then returned for rework, then age.
  const attention = [...open].sort((a, b) => priorityScore(b) - priorityScore(a)).slice(0, 5);
  const attentionIds = new Set(attention.map((a) => a.id));
  const rest = open.filter((a) => !attentionIds.has(a.id)).concat(apps.filter((a) => !OPEN_STATUSES.includes(a.status)));

  const name = (a: (typeof apps)[number]) => pick(lang, a.businessNameKn, a.businessName);
  const wardName = (w: string) => (WARDS[w] ? pick(lang, WARDS[w].kn, WARDS[w].en) : w);
  const tradeName = (tt: string) => (TRADES[tt as keyof typeof TRADES] ? pick(lang, TRADES[tt as keyof typeof TRADES].kn, TRADES[tt as keyof typeof TRADES].en) : tt);

  return (
    <div className="space-y-8">
      {/* stats */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h1 className="text-lg font-bold text-stone-800">{t(lang, "overview")}</h1>
          <Link
            href="/new"
            className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
          >
            + {t(lang, "newApp")}
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <StatCard n={count("NEW")} label={t(lang, "countNew")} />
          <StatCard n={count("DOCS_VERIFIED")} label={t(lang, "countInspection")} tone="text-violet-700" />
          <StatCard n={count("INSPECTION_DONE")} label={t(lang, "countFee")} tone="text-amber-700" />
          <StatCard n={count("FEE_PAID") + count("AWAITING_APPROVAL")} label={t(lang, "countApproval")} tone="text-orange-700" />
          <StatCard n={monthApproved} label={t(lang, "countApproved")} tone="text-emerald-700" />
          <StatCard n={overdue.length} label={t(lang, "countOverdue")} tone="text-red-600" />
        </div>
      </section>

      {/* attention queue */}
      <section>
        <SectionTitle>🔺 {t(lang, "attentionFirst")}</SectionTitle>
        <div className="space-y-2">
          {attention.map((a) => {
            return (
              <Link
                key={a.id}
                href={`/applications/${a.id}`}
                className="block rounded-xl border border-stone-200 bg-white p-4 shadow-sm transition hover:border-teal-400 hover:shadow"
              >
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <SlaChip app={a} lang={lang} />
                  <span className="font-semibold text-stone-800">{name(a)}</span>
                  <StatusChip app={a} lang={lang} />
                </div>
                <div className="mt-1 text-sm text-stone-500">
                  {tradeName(a.tradeType)} · {wardName(a.ward)} · {t(lang, "applicant")}: {pick(lang, a.applicantNameKn, a.applicantName)}
                </div>
              </Link>
            );
          })}
          {attention.length === 0 && <p className="text-sm text-stone-400">{t(lang, "empty")}</p>}
        </div>
      </section>

      {/* everything else */}
      <section>
        <SectionTitle>{t(lang, "allApps")}</SectionTitle>
        <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-stone-50 text-left text-xs uppercase tracking-wide text-stone-400">
              <tr>
                <th className="px-4 py-2.5 font-medium">{t(lang, "business")}</th>
                <th className="px-4 py-2.5 font-medium">{t(lang, "tradeType")}</th>
                <th className="hidden px-4 py-2.5 font-medium sm:table-cell">{t(lang, "ward")}</th>
                <th className="px-4 py-2.5 font-medium">{t(lang, "status")}</th>
                <th className="hidden px-4 py-2.5 font-medium sm:table-cell">{t(lang, "slaDue")}</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {rest.map((a) => (
                <tr key={a.id} className="hover:bg-stone-50/70">
                  <td className="px-4 py-2.5 font-medium text-stone-800">{name(a)}</td>
                  <td className="px-4 py-2.5 text-stone-600">{tradeName(a.tradeType)}</td>
                  <td className="hidden px-4 py-2.5 text-stone-600 sm:table-cell">{wardName(a.ward)}</td>
                  <td className="px-4 py-2.5">
                    <StatusChip app={a} lang={lang} />
                  </td>
                  <td className="hidden px-4 py-2.5 sm:table-cell">
                    <SlaChip app={a} lang={lang} />
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <Link href={`/applications/${a.id}`} className="font-medium text-teal-700 hover:underline">
                      {t(lang, "view")} →
                    </Link>
                  </td>
                </tr>
              ))}
              {rest.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-stone-400">
                    {t(lang, "empty")}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
