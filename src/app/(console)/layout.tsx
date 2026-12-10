import { redirect } from "next/navigation";
import Link from "next/link";
import { currentUser, getLang } from "@/lib/session";
import { t } from "@/lib/i18n";
import { logoutAction, setLangAction } from "../actions";

export default async function ConsoleLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  if (!user) redirect("/login");
  const lang = await getLang();

  return (
    <div className="min-h-screen">
      <header className="bg-teal-900 text-white shadow">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link href="/" className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-amber-400 text-xl text-teal-900">🏛️</span>
            <span>
              <span className="block text-sm font-bold leading-tight">{t(lang, "appOrg")}</span>
              <span className="block text-[11px] text-teal-200">{t(lang, "appName")} · {t(lang, "appTagline")}</span>
            </span>
          </Link>

          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className="hidden text-right sm:block">
              <span className="block font-medium">{lang === "kn" ? user.nameKn : user.name}</span>
              <span className="block text-[11px] text-teal-200">
                {t(lang, `role_${user.role}` as Parameters<typeof t>[1])} · {lang === "kn" ? user.officeKn : user.office}
              </span>
            </span>
            <form action={setLangAction} className="flex overflow-hidden rounded-md ring-1 ring-teal-500/50">
              <button name="lang" value="kn" className={`px-2.5 py-1 text-xs font-semibold ${lang === "kn" ? "bg-teal-500 text-white" : "hover:bg-teal-800"}`}>
                ಕನ್ನಡ
              </button>
              <button name="lang" value="en" className={`px-2.5 py-1 text-xs font-semibold ${lang === "en" ? "bg-teal-500 text-white" : "hover:bg-teal-800"}`}>
                EN
              </button>
            </form>
            <form action={logoutAction}>
              <button className="rounded-md px-2.5 py-1 text-xs text-teal-100 ring-1 ring-teal-500/50 hover:bg-teal-800">{t(lang, "signOut")}</button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>

      <footer className="mx-auto max-w-6xl px-4 pb-8 pt-2 text-center text-[11px] text-stone-400">
        {lang === "kn"
          ? "SAKALA ಸೇವಾ ಖಾತರಿ ಕಾಯ್ದೆ, 2011 — ಕರ್ನಾಟಕ ಸರ್ಕಾರ · ಪ್ರಾತ್ಯಕ್ಷಿಕೆ ಡೇಟಾ"
          : "Karnataka Guarantee of Services to Citizens Act (SAKALA), 2011 · demo data"}
      </footer>
    </div>
  );
}
