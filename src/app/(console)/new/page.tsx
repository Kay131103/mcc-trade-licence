import Link from "next/link";
import { getLang } from "@/lib/session";
import { t } from "@/lib/i18n";
import { DOCS, TRADES, WARDS, DOC_KEYS, TRADE_KEYS, WARD_KEYS, type DocKey } from "@/lib/domain";
import { createAppAction } from "../../actions";
export default async function NewApplicationPage() {
  const lang = await getLang();

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link href="/" className="inline-block text-sm text-teal-700 hover:underline">
        ← {t(lang, "back")}
      </Link>

      <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-stone-200">
        <h1 className="mb-4 text-lg font-bold text-stone-900">{t(lang, "newAppTitle")}</h1>
        <form action={createAppAction} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={`${t(lang, "business")} — ${lang === "kn" ? "ಕನ್ನಡ" : "Kannada"}`} name="businessNameKn" required />
            <Field label={`${t(lang, "business")} — ${lang === "kn" ? "English" : "ಇಂಗ್ಲಿಷ್"}`} name="businessName" required />
            <Field label={`${t(lang, "applicant")} — ${lang === "kn" ? "ಕನ್ನಡ" : "Kannada"}`} name="applicantNameKn" required />
            <Field label={`${t(lang, "applicant")} — ${lang === "kn" ? "English" : "ಇಂಗ್ಲಿಷ್"}`} name="applicantName" required />
            <Field label={t(lang, "phone")} name="phone" required placeholder="94xxx xxxxx" />
            <div>
              <label htmlFor="tradeType" className="mb-1 block text-sm font-medium text-stone-700">
                {t(lang, "tradeType")}
              </label>
              <select
                id="tradeType"
                name="tradeType"
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              >
                {TRADE_KEYS.map((k) => (
                  <option key={k} value={k}>
                    {pick2(lang, TRADES[k].kn, TRADES[k].en)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ward" className="mb-1 block text-sm font-medium text-stone-700">
                {t(lang, "ward")}
              </label>
              <select id="ward" name="ward" className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none">
                {WARD_KEYS.map((k) => (
                  <option key={k} value={k}>
                    {pick2(lang, WARDS[k].kn, WARDS[k].en)} ({WARDS[k].zone})
                  </option>
                ))}
              </select>
            </div>
            <Field label={t(lang, "area")} name="areaSqft" type="number" required />
          </div>

          <div>
            <label htmlFor="address" className="mb-1 block text-sm font-medium text-stone-700">
              {t(lang, "address")}
            </label>
            <textarea
              id="address"
              name="address"
              rows={2}
              required
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-stone-700">{t(lang, "docsProvided")}</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {DOC_KEYS.map((k: DocKey) => (
                <label key={k} className="flex items-center gap-2.5 rounded-lg border border-stone-200 px-3 py-2 text-sm hover:border-stone-300">
                  <input type="checkbox" name="docs" value={k} defaultChecked={!DOCS[k].requiredForFoodOnly} className="h-4 w-4 accent-teal-700" />
                  <span className="font-medium text-stone-800">{pick2(lang, DOCS[k].kn, DOCS[k].en)}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <button className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800">
            📥 {t(lang, "submitApp")}
          </button>
        </form>
      </section>
    </div>
  );
}

function Field({
  label,
  name,
  type = "text",
  required,
  placeholder,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <div>
      <label htmlFor={name} className="mb-1 block text-sm font-medium text-stone-700">
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        required={required}
        placeholder={placeholder}
        className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
      />
    </div>
  );
}

function pick2(lang: "kn" | "en", kn: string, en: string): string {
  return lang === "kn" ? kn : en;
}
