"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { eq, desc } from "drizzle-orm";
import { initDb, persistDb } from "@/db";
import { applications, events } from "@/db/schema";
import { currentUser, login, logout, type User } from "@/lib/session";
import { computeFee } from "@/lib/fees";
import { nowISO, todayISO } from "@/lib/format";
import { TRADES, WARDS, type TradeType } from "@/lib/domain";
import { stepOf } from "@/lib/flow";

/* ── helpers ────────────────────────────────────────────────────────── */

/**
 * Status transition driven by the step the file is actually at (not
 * just its current status), so a returned file that is reworked in
 * place still advances correctly.
 */
function advanceStatus(app: { status: string }): string {
  const s = stepOf(app);
  if (s <= 1) return "DOCS_VERIFIED";
  if (s === 2) return "INSPECTION_DONE";
  return "AWAITING_APPROVAL";
}

async function requireUser(): Promise<User> {
  const user = await currentUser();
  if (!user) redirect("/login");
  return user;
}

interface Actor {
  actor: string;
  actorRole: string;
}

function actorOf(user: User): Actor {
  return { actor: `${user.nameKn} (${user.role === "health_officer" ? "ಆರೋಗ್ಯಾಧಿಕಾರಿ" : "ಆರೋಗ್ಯ ನಿರೀಕ್ಷಕ"})`, actorRole: user.role };
}

async function logEvent(
  applicationId: number,
  act: Actor & { action: string; fromStatus: string; toStatus: string; note?: string; aiAssisted?: boolean }
): Promise<void> {
  const db = await initDb();
  await db.insert(events).values({
    applicationId,
    at: nowISO(),
    actor: act.actor,
    actorRole: act.actorRole,
    action: act.action,
    fromStatus: act.fromStatus,
    toStatus: act.toStatus,
    note: act.note ?? "",
    aiAssisted: act.aiAssisted ? 1 : 0,
  });
}

async function loadApp(id: number) {
  const db = await initDb();
  const rows = await db.select().from(applications).where(eq(applications.id, id));
  const app = rows[0];
  if (!app) redirect("/");
  return app;
}

function done(): void {
  persistDb();
  revalidatePath("/");
  revalidatePath("/applications");
}

/* ── auth & language ────────────────────────────────────────────────── */

export async function loginAction(formData: FormData): Promise<void> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const user = await login(username, password);
  if (!user) redirect("/login?err=1");
  redirect("/");
}

export async function logoutAction(): Promise<void> {
  await logout();
  redirect("/login");
}

export async function setLangAction(formData: FormData): Promise<void> {
  const lang = formData.get("lang") === "en" ? "en" : "kn";
  (await cookies()).set("lang", lang, { path: "/", maxAge: 60 * 60 * 24 * 365 });
  revalidatePath("/", "layout");
}

/* ── new application ────────────────────────────────────────────────── */

export async function createAppAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const trade = String(formData.get("tradeType") ?? "KIRANA") as TradeType;
  const ward = String(formData.get("ward") ?? "HAMPANKATTA");
  const areaSqft = Number(formData.get("areaSqft") ?? 0) || 0;

  const docs: Record<string, boolean> = {};
  for (const d of formData.getAll("docs")) docs[String(d)] = true;

  const db = await initDb();
  const [app] = await db
    .insert(applications)
    .values({
      applicantName: String(formData.get("applicantName") ?? "").trim(),
      applicantNameKn: String(formData.get("applicantNameKn") ?? "").trim() || String(formData.get("applicantName") ?? "").trim(),
      phone: String(formData.get("phone") ?? "").trim(),
      businessName: String(formData.get("businessName") ?? "").trim(),
      businessNameKn: String(formData.get("businessNameKn") ?? "").trim() || String(formData.get("businessName") ?? "").trim(),
      tradeType: trade,
      ward,
      zone: WARDS[ward]?.zone ?? "C",
      address: String(formData.get("address") ?? "").trim(),
      areaSqft,
      applyDate: todayISO(),
      status: "NEW",
      docs: JSON.stringify(docs),
      createdAt: nowISO(),
    })
    .returning();

  const a = actorOf(user);
  await logEvent(app.id, {
    ...a,
    action: "SUBMITTED",
    fromStatus: "",
    toStatus: "NEW",
    note: `${TRADES[trade].kn} — ಅರ್ಜಿ ದಾಖಲಾಗಿದೆ.`,
  });
  done();
  redirect(`/applications/${app.id}`);
}

/* ── step 1 · document verification ─────────────────────────────────── */

export async function verifyDocsAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = Number(formData.get("id"));
  const app = await loadApp(id);
  const aiAssisted = formData.get("aiUsed") === "1";
  const note = String(formData.get("note") ?? "").trim();

  const docs: Record<string, boolean> = {};
  for (const d of formData.getAll("docs")) docs[String(d)] = true;

  const db = await initDb();
  await db
    .update(applications)
    .set({ docs: JSON.stringify(docs), docsVerified: 1, docNote: note, status: advanceStatus(app) })
    .where(eq(applications.id, id));

  const a = actorOf(user);
  await logEvent(app.id, {
    ...a,
    action: "DOCS_VERIFIED",
    fromStatus: app.status,
    toStatus: advanceStatus(app),
    note: note || "ದಾಖಲೆ ಪರಿಶೀಲನೆ ಮುಗಿದಿದೆ.",
    aiAssisted,
  });
  done();
  redirect(`/applications/${id}`);
}

export async function returnDocsAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = Number(formData.get("id"));
  const app = await loadApp(id);
  const note = String(formData.get("note") ?? "").trim();
  if (!note) redirect(`/applications/${id}?err=note`);

  const db = await initDb();
  await db.update(applications).set({ docNote: note, status: "RETURNED" }).where(eq(applications.id, id));

  const a = actorOf(user);
  await logEvent(app.id, { ...a, action: "RETURNED", fromStatus: app.status, toStatus: "RETURNED", note, aiAssisted: formData.get("aiUsed") === "1" });
  done();
  redirect(`/applications/${id}`);
}

/* ── step 2 · field inspection ──────────────────────────────────────── */

export async function submitInspectionAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = Number(formData.get("id"));
  const app = await loadApp(id);
  const aiAssisted = formData.get("aiUsed") === "1";
  const notes = String(formData.get("notes") ?? "").trim();

  const checks: Record<string, boolean> = {};
  for (const c of formData.getAll("checks")) checks[String(c)] = true;

  const db = await initDb();
  await db
    .update(applications)
    .set({
      inspectionChecks: JSON.stringify(checks),
      inspectionNotes: notes,
      inspectionBy: `${user.nameKn} (${user.role === "health_officer" ? "ಆರೋಗ್ಯಾಧಿಕಾರಿ" : "ಆರೋಗ್ಯ ನಿರೀಕ್ಷಕ"})`,
      inspectionDate: todayISO(),
      status: advanceStatus(app),
    })
    .where(eq(applications.id, id));

  const a = actorOf(user);
  await logEvent(app.id, {
    ...a,
    action: "INSPECTION_SUBMITTED",
    fromStatus: app.status,
    toStatus: advanceStatus(app),
    note: notes || "ಕ್ಷೇತ್ರ ಪರಿಶೀಲನಾ ವರದಿ ಸಲ್ಲಿಸಲಾಗಿದೆ.",
    aiAssisted,
  });
  done();
  redirect(`/applications/${id}`);
}

/* ── step 3 · fee assessment ────────────────────────────────────────── */

export async function recordFeeAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = Number(formData.get("id"));
  const app = await loadApp(id);
  const amount = Number(formData.get("amount") ?? 0) || 0;
  const fee = computeFee(app.tradeType, app.ward, app.areaSqft);

  if (amount <= 0) redirect(`/applications/${id}?err=fee`);

  const db = await initDb();
  await db
    .update(applications)
    .set({ feeAmount: amount, feeBreakdown: JSON.stringify(fee), feePaid: 1, status: "AWAITING_APPROVAL" })
    .where(eq(applications.id, id));

  const a = actorOf(user);
  await logEvent(app.id, {
    ...a,
    action: "FEE_RECORDED",
    fromStatus: app.status,
    toStatus: "AWAITING_APPROVAL",
    note: `${TRADES[app.tradeType as TradeType]?.kn ?? ""} ಶುಲ್ಕ ₹${amount.toLocaleString("en-IN")} ಪಾವತಿ ದಾಖಲಾಗಿದೆ.`,
    aiAssisted: formData.get("aiUsed") === "1",
  });
  done();
  redirect(`/applications/${id}`);
}

/* ── step 4 · final decision ────────────────────────────────────────── */

async function nextLicenceNo(): Promise<string> {
  const db = await initDb();
  const rows = await db.select({ id: applications.id }).from(applications).orderBy(desc(applications.id));
  return `MCC/TL/${new Date().getFullYear()}/${String(500 + rows.length).padStart(4, "0")}`;
}

export async function decisionAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = Number(formData.get("id"));
  const app = await loadApp(id);
  const decision = String(formData.get("decision") ?? "");
  const note = String(formData.get("note") ?? "").trim();

  if ((decision === "REJECT" || decision === "RETURN") && !note) {
    redirect(`/applications/${id}?err=note`);
  }

  const a = actorOf(user);
  const db = await initDb();

  if (decision === "APPROVE") {
    const licenceNo = await nextLicenceNo();
    await db
      .update(applications)
      .set({
        status: "APPROVED",
        licenceNo,
        decisionNote: note || "ಅನುಮೋದಿಸಲಾಗಿದೆ.",
        decidedBy: a.actor,
        decidedDate: todayISO(),
      })
      .where(eq(applications.id, id));
    await logEvent(app.id, { ...a, action: "APPROVED", fromStatus: app.status, toStatus: "APPROVED", note: note || "ಪರವಾನಗಿ ನೀಡಲಾಗಿದೆ.", aiAssisted: formData.get("aiUsed") === "1" });
  } else if (decision === "REJECT") {
    await db
      .update(applications)
      .set({ status: "REJECTED", decisionNote: note, decidedBy: a.actor, decidedDate: todayISO() })
      .where(eq(applications.id, id));
    await logEvent(app.id, { ...a, action: "REJECTED", fromStatus: app.status, toStatus: "REJECTED", note, aiAssisted: formData.get("aiUsed") === "1" });
  } else {
    await db
      .update(applications)
      .set({ status: "RETURNED", decisionNote: note, decidedBy: a.actor, decidedDate: todayISO() })
      .where(eq(applications.id, id));
    await logEvent(app.id, { ...a, action: "RETURNED", fromStatus: app.status, toStatus: "RETURNED", note, aiAssisted: formData.get("aiUsed") === "1" });
  }
  done();
  redirect(`/applications/${id}`);
}

/* ── resubmission of a returned application ─────────────────────────── */

export async function resubmitAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = Number(formData.get("id"));
  const app = await loadApp(id);
  const note = String(formData.get("note") ?? "").trim();

  const db = await initDb();
  await db.update(applications).set({ status: "NEW", docsVerified: 0 }).where(eq(applications.id, id));
  const a = actorOf(user);
  await logEvent(app.id, {
    ...a,
    action: "RESUBMITTED",
    fromStatus: app.status,
    toStatus: "NEW",
    note: note || "ಅರ್ಜಿದಾರ ಕೊರತೆ ಪೂರೈಸಿ ಪುನಃ ಸಲ್ಲಿಸಿದ್ದಾರೆ.",
  });
  done();
  redirect(`/applications/${id}`);
}
