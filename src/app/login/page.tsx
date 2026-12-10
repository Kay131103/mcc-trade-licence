import { redirect } from "next/navigation";
import { currentUser, getLang } from "@/lib/session";
import { t } from "@/lib/i18n";
import { setLangAction } from "../actions";
import { loginAction } from "../actions";
import { DemoFill } from "@/components/DemoFill";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ err?: string }>;
}) {
  if (await currentUser()) redirect("/");
  const lang = await getLang();
  const { err } = await searchParams;

  return (
    <main className="grid min-h-screen place-items-center bg-gradient-to-br from-teal-900 via-teal-800 to-stone-900 px-4">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center text-white">
          <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-full bg-amber-400 text-2xl">🏛️</div>
          <h1 className="text-xl font-bold">{lang === "kn" ? "ಮಂಗಳೂರು ಮಹಾನಗರ ಪಾಲಿಕೆ" : "Mangaluru City Corporation"}</h1>
          <p className="text-sm text-teal-200">{t(lang, "appName")}</p>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-xl">
          <form action={loginAction} className="space-y-4">
            <div>
              <label htmlFor="username" className="mb-1 block text-sm font-medium text-stone-700">
                {t(lang, "username")}
              </label>
              <input
                id="username"
                name="username"
                required
                autoComplete="username"
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
            </div>
            <div>
              <label htmlFor="password" className="mb-1 block text-sm font-medium text-stone-700">
                {t(lang, "password")}
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                autoComplete="current-password"
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
            </div>

            {err && (
              <p className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-rose-200">{t(lang, "badLogin")}</p>
            )}

            <button
              type="submit"
              className="w-full rounded-lg bg-teal-700 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
            >
              {t(lang, "signIn")}
            </button>
          </form>

          <div className="mt-5 border-t border-stone-100 pt-4">
            <p className="mb-2 text-xs font-medium text-stone-500">{t(lang, "demoAccounts")}:</p>
            <DemoFill
              accounts={[
                { username: "ravi", password: "mcc@123", label: lang === "kn" ? "ರವಿ — ಆರೋಗ್ಯ ನಿರೀಕ್ಷಕ" : "Ravi — Health Inspector" },
                { username: "vasanthi", password: "mcc@123", label: lang === "kn" ? "ವಸಂತಿ — ಆರೋಗ್ಯಾಧಿಕಾರಿ" : "Vasanthi — Health Officer" },
              ]}
            />
            <p className="mt-2 font-mono text-[11px] text-stone-400">ravi / mcc@123 · vasanthi / mcc@123</p>
          </div>

          <form action={setLangAction} className="mt-4 flex justify-center gap-2 border-t border-stone-100 pt-4">
            <button name="lang" value="kn" className={`rounded-md px-3 py-1 text-xs font-semibold ${lang === "kn" ? "bg-teal-700 text-white" : "bg-stone-100 text-stone-600"}`}>
              ಕನ್ನಡ
            </button>
            <button name="lang" value="en" className={`rounded-md px-3 py-1 text-xs font-semibold ${lang === "en" ? "bg-teal-700 text-white" : "bg-stone-100 text-stone-600"}`}>
              English
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
