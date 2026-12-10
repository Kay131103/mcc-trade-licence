import type { Application, Event } from "@/db/schema";
import { DOCS, INSPECTION_ITEMS, TRADES, WARDS, type DocKey, type InspectionKey } from "./domain";
import { computeFee } from "./fees";
import { slaInfo, SLA_DAYS } from "./flow";
import { fmtDate, fmtMoney } from "./format";
import type { Lang } from "./i18n";

/**
 * ─────────────────────────────────────────────────────────────────────
 *  AI assistance engine (fully local, deterministic)
 * ─────────────────────────────────────────────────────────────────────
 *  In production this module would call an LLM with the same function
 *  signatures. For this assignment it is a deterministic rules engine
 *  that produces the same *shape* of output a model would: flags,
 *  confidence, and draft text the officer can accept or edit. This keeps
 *  the demo working anywhere (no API key, no network) while the UI and
 *  data model already treat it as "a suggestion, never a decision".
 */

export interface AiFlag {
  severity: "high" | "medium" | "low";
  kn: string;
  en: string;
}

export interface AiDocCheck {
  riskScore: number;
  flags: AiFlag[];
  draftNoteKn: string;
  draftNoteEn: string;
}

type Docs = Partial<Record<DocKey, boolean>>;

function parseDocs(app: Application): Docs {
  try {
    return JSON.parse(app.docs || "{}") as Docs;
  } catch {
    return {};
  }
}

function tradeOf(app: Application) {
  return TRADES[app.tradeType as keyof typeof TRADES] ?? TRADES.KIRANA;
}

export function isFoodTrade(app: Application): boolean {
  return tradeOf(app).food;
}

/* ── Step 1 · Document verification ─────────────────────────────────── */

export function aiDocCheck(app: Application): AiDocCheck {
  const docs = parseDocs(app);
  const food = isFoodTrade(app);
  const flags: AiFlag[] = [];

  for (const key of Object.keys(DOCS) as DocKey[]) {
    const info = DOCS[key];
    const needed = food || !info.requiredForFoodOnly;
    if (needed && !docs[key]) {
      flags.push({
        severity: key === "FSSAI" ? "high" : key === "PROPERTY_DOC" ? "medium" : "low",
        kn: `${info.kn} ಕಾಣೆಯಾಗಿದೆ`,
        en: `${info.en} is missing`,
      });
    }
  }

  // Cross-checks a health inspector would want flagged before a site visit.
  if (app.tradeType === "BAR" && !docs["FSSAI"]) {
    flags.push({
      severity: "high",
      kn: "ಬಾರ್ & ರೆಸ್ಟೋರೆಂಟ್ ಸಲ್ಲಿಕೆಗೆ FSSAI ಅಗತ್ಯ — ಶುಲ್ಕ ನಿಗದಿ ಮೊದಲು ಪಡೆಯಿರಿ",
      en: "FSSAI is mandatory for a bar & restaurant — obtain before fee stage",
    });
  }
  if (app.ward === "BOKKAPATNA" && (app.tradeType === "FISH" || app.tradeType === "MEAT")) {
    flags.push({
      severity: "low",
      kn: "ಬೊಕ್ಕಪಟ್ಟಣ ಬಂದರ್ ಪ್ರದೇಶ — ಮೀನು/ಮಾಂಸ ಅಂಗಡಿಗೆ ಒಳಚರಂಡಿ ಸಂಪರ್ಕ ಪರಿಶೀಲಿಸಿ",
      en: "Harbour area — verify drainage connection for fish/meat shops",
    });
  }

  const riskScore = flags.reduce(
    (s, f) => s + (f.severity === "high" ? 3 : f.severity === "medium" ? 2 : 1),
    0
  );

  const missingKn = flags.map((f, i) => `${i + 1}. ${f.kn}`).join(" ");
  const missingEn = flags.map((f, i) => `${i + 1}. ${f.en}`).join(" ");

  const draftNoteKn =
    flags.length === 0
      ? `ಎಲ್ಲಾ ಅಗತ್ಯ ದಾಖಲೆಗಳು ಇವೆ. ${tradeOf(app).kn} — ${WARDS[app.ward]?.kn ?? app.ward} ವಾರ್ಡು. ಕ್ಷೇತ್ರ ಪರಿಶೀಲನೆಗೆ ಶಿಫಾರಸು.`
      : `${missingKn} ಕಾಣೆಯಾಗಿದೆ. ಇತರ ದಾಖಲೆಗಳು ಸ್ವೀಕೃತ. ಕೊರತೆ ಪೂರೈಸಿದ ನಂತರ ಕ್ಷೇತ್ರ ಪರಿಶೀಲನೆಗೆ ಶಿಫಾರಸು.`;

  const draftNoteEn =
    flags.length === 0
      ? `All required documents on record. ${tradeOf(app).en} — ${WARDS[app.ward]?.en ?? app.ward} ward. Recommended for field inspection.`
      : `Missing: ${missingEn}. Other documents received. Recommend field inspection after the shortfall is cleared.`;

  return { riskScore, flags, draftNoteKn, draftNoteEn };
}

/* ── Step 2 · Field inspection ──────────────────────────────────────── */

export interface AiInspection {
  flags: AiFlag[];
  draftReportKn: string;
  draftReportEn: string;
}

type Checks = Partial<Record<InspectionKey, boolean>>;

export function parseChecks(app: Application): Checks {
  try {
    return JSON.parse(app.inspectionChecks || "{}") as Checks;
  } catch {
    return {};
  }
}

export function inspectionItemsFor(app: Application): InspectionKey[] {
  const food = isFoodTrade(app);
  return (
    Object.keys(INSPECTION_ITEMS) as InspectionKey[]
  ).filter((k) => !INSPECTION_ITEMS[k].foodOnly || food);
}

export function aiInspectionDraft(app: Application, notes: string, checksOverride?: Checks): AiInspection {
  const checks: Checks = checksOverride ?? parseChecks(app);
  const food = isFoodTrade(app);
  const items = inspectionItemsFor(app);
  const failed = items.filter((k) => !checks[k]);
  const flags: AiFlag[] = [];

  for (const k of failed) {
    const info = INSPECTION_ITEMS[k];
    const high = k === "PREMISES_SUITABLE" || (food && k === "HYGIENE");
    flags.push({
      severity: high ? "high" : "medium",
      kn: `${info.kn} — ಕ್ಷೇತ್ರ ಪರಿಶೀಲನೆಯಲ್ಲಿ ದೊರೆಯಲಿಲ್ಲ`,
      en: `${info.en} — not observed during inspection`,
    });
  }

  const trade = tradeOf(app);
  const wardKn = WARDS[app.ward]?.kn ?? app.ward;
  const wardEn = WARDS[app.ward]?.en ?? app.ward;
  const passedKn = items.filter((k) => checks[k]).map((k) => INSPECTION_ITEMS[k].kn);
  const passedEn = items.filter((k) => checks[k]).map((k) => INSPECTION_ITEMS[k].en);

  const draftReportKn =
    `${app.businessNameKn} (${trade.kn}), ${wardKn}, ದಿನಾಂಕ ${fmtDate(app.inspectionDate || app.applyDate)} — ` +
    (passedKn.length ? `ಕ್ಷೇತ್ರ ಪರಿಶೀಲನೆ ನಡೆಸಲಾಯಿತು. ಸ್ಪಷ್ಟ: ${passedKn.join(", ")}. ` : "ಕ್ಷೇತ್ರ ಪರಿಶೀಲನೆ ನಡೆಸಲಾಯಿತು. ") +
    (failed.length ? `ಕೊರತೆ: ${failed.map((k) => INSPECTION_ITEMS[k].kn).join(", ")}. ` : "") +
    (notes ? `ನಿರೀಕ್ಷಕರ ಟಿಪ್ಪಣಿ: ${notes} ` : "") +
    (failed.length === 0 ? "ಮುಂದಿನ ಹಂತಕ್ಕೆ ಶಿಫಾರಸು." : "ಕೊರತೆ ಪೂರೈಸುವಂತೆ ಸೂಚನೆ ನೀಡಲಾಗಿದೆ.");

  const draftReportEn =
    `Inspection of ${app.businessName} (${trade.en}), ${wardEn}, on ${fmtDate(app.inspectionDate || app.applyDate)} — ` +
    (passedEn.length ? `Observed: ${passedEn.join(", ")}. ` : "") +
    (failed.length ? `Shortfalls: ${failed.map((k) => INSPECTION_ITEMS[k].en).join(", ")}. ` : "") +
    (notes ? `Inspector's notes: ${notes} ` : "") +
    (failed.length === 0 ? "Recommended to proceed." : "Applicant advised to rectify the shortfalls.");

  return { flags, draftReportKn, draftReportEn };
}

/* ── Step 3 · Fee assessment ────────────────────────────────────────── */

export interface AiFee {
  total: number;
  noteKn: string;
  noteEn: string;
  suggestReturn: boolean;
  flags: AiFlag[];
}

export function aiFeeAdvice(app: Application): AiFee {
  const fee = computeFee(app.tradeType, app.ward, app.areaSqft);
  const docs = parseDocs(app);
  const food = isFoodTrade(app);
  const flags: AiFlag[] = [];
  let suggestReturn = false;

  if (food && !docs["FSSAI"]) {
    flags.push({
      severity: "high",
      kn: "FSSAI ಇಲ್ಲದೆ ಶುಲ್ಕ ವಸೂಲಿ ಶಿಫಾರಸು ಮಾಡಲಾಗುವುದಿಲ್ಲ — ಮೊದಲು ದಾಖಲೆ ಪೂರೈಸಿ",
      en: "Fee collection not advised without FSSAI — clear the document first",
    });
    suggestReturn = true;
  }
  if (app.status === "RETURNED") {
    flags.push({
      severity: "medium",
      kn: "ಹಿಂತಿರುಗಿಸಲಾದ ಅರ್ಜಿ — ಪರಿಹಾರ ದಾಖಲಾಗಿದೆಯೇ ಎಂದು ದೃಢೀಕರಿಸಿ",
      en: "Returned application — confirm the rework has reached you",
    });
  }

  const noteKn = `ವ್ಯಾಪಾರ ಬಗೆ, ವಲಯ ಹಾಗೂ ಜಾಗದ ಆಧಾರದಂತೆ ಸೂಚಿತ ಶುಲ್ಕ ${fmtMoney(fee.total)}. ದರಪಟ್ಟಿ: ಮೂಲ + ವಲಯ + ಜಾಗ ಹೆಚ್ಚಳ.`;
  const noteEn = `Suggested fee ${fmtMoney(fee.total)} based on trade type, zone and area. Rate card: base + zone + area surcharges.`;
  return { total: fee.total, noteKn, noteEn, suggestReturn, flags };
}

/* ── Step 4 · Final decision ────────────────────────────────────────── */

export interface AiDecision {
  summaryKn: string[];
  summaryEn: string[];
  flags: AiFlag[];
  recommend: "approve" | "return" | "reject";
  recommendKn: string;
  recommendEn: string;
  draftNoteKn: string;
  draftNoteEn: string;
}

export function aiCaseSummary(app: Application, events: Event[]): AiDecision {
  const trade = tradeOf(app);
  const docs = parseDocs(app);
  const checks = parseChecks(app);
  const { daysLeft } = slaInfo(app);
  const flags: AiFlag[] = [];

  // Collect unresolved flags from earlier steps.
  const docAi = aiDocCheck(app);
  for (const f of docAi.flags) flags.push(f);
  const insp = aiInspectionDraft(app, app.inspectionNotes);
  for (const f of insp.flags) flags.push(f);

  if (daysLeft < 0 && app.status !== "APPROVED") {
    flags.push({
      severity: "medium",
      kn: `SAKALA ಅವಧಿ ${Math.abs(daysLeft)} ದಿನ ಮೀರಿದೆ — ನಿರ್ಧಾರ ತಡೆಯುವುದರ ಬದಲು ದಾಖಲಿಸಿ`,
      en: `SAKALA timeline exceeded by ${Math.abs(daysLeft)} days — record a decision rather than holding`,
    });
  }

  const major = flags.filter((f) => f.severity === "high").length;
  const minor = flags.filter((f) => f.severity !== "high").length;
  const recommend: AiDecision["recommend"] = major > 0 ? "return" : minor > 1 ? "return" : "approve";

  const visits = events.filter((e) => e.action === "INSPECTION_SUBMITTED").length;

  const summaryKn = [
    `${app.businessNameKn} — ${trade.kn}, ${WARDS[app.ward]?.kn ?? app.ward} ವಾರ್ಡು (ವಲಯ ${WARDS[app.ward]?.zone ?? "?"}).`,
    `ಅರ್ಜಿದಾರ ${app.applicantNameKn}; ಅರ್ಜಿ ${fmtDate(app.applyDate)} ದಾಖಲಾಗಿದೆ.`,
    `ದಾಖಲೆ ಪರಿಶೀಲನೆ ${app.docsVerified ? "ಮುಗಿದಿದೆ" : "ಬಾಕಿ"}; ಕ್ಷೇತ್ರ ಪರಿಶೀಲನೆ ${visits > 0 ? `${visits} ಬಾರಿ ನಡೆದಿದೆ` : "ಇನ್ನೂ ನಡೆದಿಲ್ಲ"}.`,
    `ಶುಲ್ಕ ${app.feePaid ? `${fmtMoney(app.feeAmount)} ಪಾವತಿಯಾಗಿದೆ` : "ಪಾವತಿ ದಾಖಲಾಗಿಲ್ಲ"}.`,
  ];
  const summaryEn = [
    `${app.businessName} — ${trade.en}, ${WARDS[app.ward]?.en ?? app.ward} ward (zone ${WARDS[app.ward]?.zone ?? "?"}).`,
    `Applicant ${app.applicantName}; filed on ${fmtDate(app.applyDate)}.`,
    `Document check ${app.docsVerified ? "completed" : "pending"}; field inspection ${visits > 0 ? `done ${visits} time(s)` : "not yet done"}.`,
    `Fee ${app.feePaid ? `${fmtMoney(app.feeAmount)} paid` : "not recorded"}.`,
  ];

  const recommendKn =
    recommend === "approve"
      ? "ಅನುಮೋದನೆಗೆ ಶಿಫಾರಸು — ದಾಖಲೆ, ಕ್ಷೇತ್ರ ಪರಿಶೀಲನೆ ಮತ್ತು ಶುಲ್ಕ ಪೂರ್ಣ"
      : "ಸ್ಪಷ್ಟನೆಗಾಗಿ ಹಿಂತಿರುಗಿಸುವುದು ಸೂಕ್ತ — ಆದರೆ ಅಂತಿಮ ನಿರ್ಧಾರ ಅಧಿಕಾರಿಯದು";
  const recommendEn =
    recommend === "approve"
      ? "Recommend approval — documents, inspection and fee are complete"
      : "A return for clarification looks appropriate — but the call is the officer's";

  const draftNoteKn =
    recommend === "approve"
      ? `ದಾಖಲೆ, ಕ್ಷೇತ್ರ ಪರಿಶೀಲನೆ ಮತ್ತು ಶುಲ್ಕ ಪಾವತಿ ದೃಢಪಟ್ಟಿದೆ. ಕರ್ನಾಟಕ ನಗರಸಭೆ ಕಾಯ್ದೆ ಅಡಿಯಲ್ಲಿ ${trade.kn} ವ್ಯಾಪಾರಕ್ಕೆ ಪರವಾನಗಿ ನೀಡಲು ಅನುಮೋದಿಸಲಾಗಿದೆ.`
      : `ಗಮನಕ್ಕೆ ಬಂದ ಅಂಶಗಳು: ${flags.map((f) => f.kn).join("; ")}. ಅರ್ಜಿದಾರರು ಸಂಬಂಧಿಸಿದ ಕೊರತೆ ಪೂರೈಸಿ ಪುನಃ ಹಾಜರಾಗಬೇಕು.`;

  const draftNoteEn =
    recommend === "approve"
      ? `Documents, field inspection and fee payment verified. Licence for ${trade.en} is approved under the Karnataka Municipal Corporations Act.`
      : `Points noted: ${flags.map((f) => f.en).join("; ")}. The applicant must clear the shortfalls and reappear.`;

  return {
    summaryKn,
    summaryEn,
    flags,
    recommend,
    recommendKn,
    recommendEn,
    draftNoteKn,
    draftNoteEn,
  };
}

/** Days used of the SAKALA window, shown as context in AI panels. */
export function slaContextKn(app: Application): string {
  const { daysLeft } = slaInfo(app);
  return daysLeft >= 0
    ? `SAKALA ಅವಧಿ ${SLA_DAYS} ದಿನ; ${daysLeft} ದಿನ ಉಳಿದಿದೆ.`
    : `SAKALA ಅವಧಿ ${Math.abs(daysLeft)} ದಿನ ಮೀರಿದೆ.`;
}

export function slaContextEn(app: Application): string {
  const { daysLeft } = slaInfo(app);
  return daysLeft >= 0
    ? `SAKALA window is ${SLA_DAYS} days; ${daysLeft} day(s) remain.`
    : `SAKALA window exceeded by ${Math.abs(daysLeft)} day(s).`;
}
