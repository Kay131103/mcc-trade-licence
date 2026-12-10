import type { AppDb } from "./index";
import { hashPassword } from "@/lib/session";
import { applications, events, users } from "./schema";
import { TRADES, WARDS, type TradeType } from "@/lib/domain";
import { computeFee } from "@/lib/fees";

/**
 * Demo dataset for Mangaluru City Corporation.
 * Dates are computed relative to "today" so the SAKALA deadline chips
 * (on-track / due-today / overdue) always show a realistic mix.
 */
function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

function ts(daysAgoN: number, hour: number, min = 0): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgoN);
  d.setHours(hour, min, 0, 0);
  return d.toISOString();
}

function docs(...provided: string[]): string {
  const o: Record<string, boolean> = {};
  for (const k of provided) o[k] = true;
  return JSON.stringify(o);
}

function checks(...passed: string[]): string {
  const o: Record<string, boolean> = {};
  for (const k of passed) o[k] = true;
  return JSON.stringify(o);
}

interface SeedApp {
  applicantName: string;
  applicantNameKn: string;
  phone: string;
  businessName: string;
  businessNameKn: string;
  tradeType: TradeType;
  ward: string;
  address: string;
  areaSqft: number;
  applyDaysAgo: number;
  status: string;
  docs_: string;
  docsVerified?: number;
  docNote?: string;
  inspectionChecks_?: string;
  inspectionNotes?: string;
  feePaid?: number;
  licenceNo?: string;
  decisionNote?: string;
}

const APPS: SeedApp[] = [
  {
    applicantName: "Jayanth Shetty",
    applicantNameKn: "ಜಯಂತ್ ಶೆಟ್ಟಿ",
    phone: "94480 12345",
    businessName: "Shetty Lunch Home",
    businessNameKn: "ಶೆಟ್ಟಿ ಲಂಚ್ ಹೋಮ್",
    tradeType: "HOTEL",
    ward: "HAMPANKATTA",
    address: "K.S. Rao Road, ಹಂಪಂಕಟ್ಟೆ, ಮಂಗಳೂರು",
    areaSqft: 350,
    applyDaysAgo: 12,
    status: "AWAITING_APPROVAL",
    docs_: docs("PROPERTY_DOC", "TENANT_NOC", "FSSAI", "ID_PROOF", "PHOTO"),
    docsVerified: 1,
    docNote: "ಎಲ್ಲಾ ದಾಖಲೆಗಳು ಸ್ವೀಕೃತ. FSSAI 2027ರ ವರೆಗೆ ಸಿಂಧುವಾಗಿದೆ.",
    inspectionChecks_: checks("PREMISES_SUITABLE", "HYGIENE", "WASTE_DISPOSAL", "WATER_SOURCE", "FIRE_SAFETY", "SIGNAGE"),
    inspectionNotes: "ಫಿಶ್ ಕರ್ರಿ ಬಿಸಿ ತಟ್ಟೆ ಸರಿಯಾಗಿದೆ; ಹೊಸ ಎಕ್ಸಾಸ್ಟ್ ಹಾಕಿದ್ದಾರೆ.",
    feePaid: 4688,
  },
  {
    applicantName: "Abdul Razak",
    applicantNameKn: "ಅಬ್ದುಲ್ ರಜಾಕ್",
    phone: "98801 22334",
    businessName: "Hilal Fish Merchants",
    businessNameKn: "ಹಿಲಾಲ್ ಫಿಶ್ ಮರ್ಚೆಂಟ್ಸ್",
    tradeType: "FISH",
    ward: "BOKKAPATNA",
    address: "ಬೊಕ್ಕಪಟ್ಟಣ ಬಂದರ್ ರಸ್ತೆ, ಮಂಗಳೂರು",
    areaSqft: 180,
    applyDaysAgo: 8,
    status: "NEW",
    docs_: docs("PROPERTY_DOC", "ID_PROOF", "PHOTO"),
  },
  {
    applicantName: "Praveena K.",
    applicantNameKn: "ಪ್ರವೀಣ ಕೆ.",
    phone: "97410 55221",
    businessName: "Chandrika Tiffin Room",
    businessNameKn: "ಚಂದ್ರಿಕಾ ತಿಂಡಿಗೃಹ",
    tradeType: "HOTEL",
    ward: "CAR_STREET",
    address: "ಕಾರ್ ಸ್ಟ್ರೀಟ್, ಮಂಗಳೂರು",
    areaSqft: 420,
    applyDaysAgo: 5,
    status: "DOCS_VERIFIED",
    docs_: docs("PROPERTY_DOC", "TENANT_NOC", "FSSAI", "GST_CERT", "ID_PROOF", "PHOTO"),
    docsVerified: 1,
    docNote: "GST ಮತ್ತು FSSAI ಪ್ರಮಾಣಪತ್ರ ಸ್ಪಷ್ಟ. ನಕಲು ಪರಿಶೀಲಿಸಲಾಗಿದೆ.",
  },
  {
    applicantName: "Ibrahim Safwan",
    applicantNameKn: "ಇಬ್ರಾಹಿಂ ಸಫ್ವಾನ್",
    phone: "96633 40506",
    businessName: "Yeyyadi Chicken Centre",
    businessNameKn: "ಯೆಯ್ಯಾಡಿ ಚಿಕನ್ ಸೆಂಟರ್",
    tradeType: "MEAT",
    ward: "YEYYADI",
    address: "ಯೆಯ್ಯಾಡಿ ಸರ್ಕಲ್ ಹತ್ತಿರ, ಮಂಗಳೂರು",
    areaSqft: 150,
    applyDaysAgo: 6,
    status: "INSPECTION_DONE",
    docs_: docs("PROPERTY_DOC", "TENANT_NOC", "FSSAI", "ID_PROOF", "PHOTO"),
    docsVerified: 1,
    inspectionChecks_: checks("PREMISES_SUITABLE", "HYGIENE", "WASTE_DISPOSAL", "WATER_SOURCE", "SIGNAGE"),
    inspectionNotes: "ಕೋಳಿ ಕೇಜ್ ಸ್ವಚ್ಛ; ಚಿಕನ್ ವೇಸ್ಟ್ MCC ಸಂಗ್ರಹಣೆಗೆ ಕೊಡುತ್ತಾರೆ.",
  },
  {
    applicantName: "Suresh Shetty",
    applicantNameKn: "ಸುರೇಶ್ ಶೆಟ್ಟಿ",
    phone: "98452 11800",
    businessName: "Bejai Kirana Stores",
    businessNameKn: "ಬೆಜೈ ಕಿರಾಣಾ ಸ್ಟೋರ್ಸ್",
    tradeType: "KIRANA",
    ward: "BEJAI",
    address: "ಬೆಜೈ ಮೆನ್ ರೋಡ್, ಮಂಗಳೂರು",
    areaSqft: 300,
    applyDaysAgo: 3,
    status: "NEW",
    docs_: docs("PROPERTY_DOC", "TENANT_NOC", "GST_CERT", "ID_PROOF", "PHOTO"),
  },
  {
    applicantName: "Vinayak Poojary",
    applicantNameKn: "ವಿನಾಯಕ ಪೂಜಾರಿ",
    phone: "99020 76657",
    businessName: "Surathkal Fruit Stall",
    businessNameKn: "ಸುರತ್ಕಲ್ ಹಣ್ಣು ಅಂಗಡಿ",
    tradeType: "FRUIT",
    ward: "SURATHKAL",
    address: "ಸುರತ್ಕಲ್ ಬಸ್ ಸ್ಟಾಂಡ್ ಹತ್ತಿರ, ಮಂಗಳೂರು",
    areaSqft: 120,
    applyDaysAgo: 15,
    status: "APPROVED",
    docs_: docs("PROPERTY_DOC", "ID_PROOF", "PHOTO"),
    docsVerified: 1,
    inspectionChecks_: checks("PREMISES_SUITABLE", "WASTE_DISPOSAL", "SIGNAGE"),
    inspectionNotes: "ರಸ್ತೆಯಂಚಿನ ಅಂಗಡಿ, ಅಡೆತಡೆ ಇಲ್ಲ.",
    feePaid: 500,
    licenceNo: "MCC/TL/2026/0417",
    decisionNote: "ಅನುಮೋದಿಸಲಾಗಿದೆ. ಪರವಾನಗಿ ಮುಂದಿನ ಮಾರ್ಚ್ 31ರವರೆಗೆ ಸಿಂಧು.",
  },
  {
    applicantName: "Rukmayya",
    applicantNameKn: "ರುಕ್ಮಾಯ್ಯ",
    phone: "94810 30233",
    businessName: "Mangaladevi Coconut Traders",
    businessNameKn: "ಮಂಗಳಾದೇವಿ ಕೊಬ್ಬರಿ ವ್ಯಾಪಾರ",
    tradeType: "KIRANA",
    ward: "MANGALADEVI",
    address: "ಮಂಗಳಾದೇವಿ ದೇವಸ್ಥಾನ ಬೀದಿ, ಮಂಗಳೂರು",
    areaSqft: 250,
    applyDaysAgo: 9,
    status: "RETURNED",
    docs_: docs("PROPERTY_DOC", "ID_PROOF", "PHOTO"),
    docsVerified: 1,
    docNote: "ಮಾಲೀಕರ NOC ಕಾಣೆಯಾಗಿದೆ — ಅರ್ಜಿದಾರರಿಗೆ ಹಿಂತಿರುಗಿಸಲಾಗಿದೆ.",
  },
  {
    applicantName: "Sannidhi Amma",
    applicantNameKn: "ಸನ್ನಿಧಿ ಅಮ್ಮ",
    phone: "95355 84477",
    businessName: "Kankanady Flower Traders",
    businessNameKn: "ಕಂಕನಾಡಿ ಪುಷ್ಪ ವ್ಯಾಪಾರಿಗಳು",
    tradeType: "FRUIT",
    ward: "KANKANADY",
    address: "ಕಂಕನಾಡಿ ನ್ಯೂ ಬಜಾರ್, ಮಂಗಳೂರು",
    areaSqft: 100,
    applyDaysAgo: 4,
    status: "DOCS_VERIFIED",
    docs_: docs("PROPERTY_DOC", "ID_PROOF", "PHOTO"),
    docsVerified: 1,
    docNote: "ಪುಷ್ಪ ವ್ಯಾಪಾರ — ಸಣ್ಣ ಅಂಗಡಿ, ದಾಖಲೆ ಪೂರ್ಣ.",
  },
  {
    applicantName: "Newton D'Souza",
    applicantNameKn: "ನ್ಯೂಟನ್ ಡಿ'ಸೋಜ",
    phone: "98221 95500",
    businessName: "Thokkottu Bar & Family Restaurant",
    businessNameKn: "ತೊಕ್ಕೋಟ್ಟು ಬಾರ್ & ಫ್ಯಾಮಿಲಿ ರೆಸ್ಟೋರೆಂಟ್",
    tradeType: "BAR",
    ward: "THOKKOTTU",
    address: "NH-66, ತೊಕ್ಕೋಟ್ಟು, ಮಂಗಳೂರು",
    areaSqft: 800,
    applyDaysAgo: 7,
    status: "AWAITING_APPROVAL",
    docs_: docs("PROPERTY_DOC", "TENANT_NOC", "FSSAI", "GST_CERT", "ID_PROOF", "PHOTO"),
    docsVerified: 1,
    inspectionChecks_: checks("PREMISES_SUITABLE", "HYGIENE", "WATER_SOURCE", "FIRE_SAFETY", "SIGNAGE"),
    inspectionNotes: "ತ್ಯಾಜ್ಯ ವಿಲೇವಾರಿ ವ್ಯವಸ್ಥೆ ಕಾಣೆ — ಅಪ್ರಮಾಣಿತ ಡಂಪ್ ಸಂದೇಹ.",
    feePaid: 12000,
  },
  {
    applicantName: "Ashwith Pai",
    applicantNameKn: "ಆಶ್ವಿತ್ ಪೈ",
    phone: "63610 24422",
    businessName: "Kadri Juice Corner",
    businessNameKn: "ಕದ್ರಿ ಜೂಸ್ ಕಾರ್ನರ್",
    tradeType: "HOTEL",
    ward: "KADRI",
    address: "ಕದ್ರಿ ಪಾರ್ಕ್ ಗೇಟ್, ಮಂಗಳೂರು",
    areaSqft: 90,
    applyDaysAgo: 1,
    status: "NEW",
    docs_: docs("PROPERTY_DOC", "TENANT_NOC", "FSSAI", "ID_PROOF", "PHOTO"),
  },
];

export async function seed(db: AppDb): Promise<void> {
  await db.insert(users).values([
    {
      username: "ravi",
      passwordHash: hashPassword("mcc@123"),
      name: "Ravi Kumar B.",
      nameKn: "ರವಿ ಕುಮಾರ್ ಬಿ.",
      role: "health_inspector",
      office: "Hampankatta Ward Office",
      officeKn: "ಹಂಪಂಕಟ್ಟೆ ವಾರ್ಡು ಕಚೇರಿ",
    },
    {
      username: "vasanthi",
      passwordHash: hashPassword("mcc@123"),
      name: "Dr. Vasanthi Rao",
      nameKn: "ಡಾ. ವಸಂತಿ ರಾವ್",
      role: "health_officer",
      office: "MCC Central Office",
      officeKn: "ಮಹಾಪಾಲಿಕೆ ಕೇಂದ್ರ ಕಚೇರಿ",
    },
  ]);

  for (const s of APPS) {
    const trade = TRADES[s.tradeType];
    const fee = computeFee(s.tradeType, s.ward, s.areaSqft);

    const [app] = await db
      .insert(applications)
      .values({
        applicantName: s.applicantName,
        applicantNameKn: s.applicantNameKn,
        phone: s.phone,
        businessName: s.businessName,
        businessNameKn: s.businessNameKn,
        tradeType: s.tradeType,
        ward: s.ward,
        zone: WARDS[s.ward]?.zone ?? "C",
        address: s.address,
        areaSqft: s.areaSqft,
        applyDate: daysAgo(s.applyDaysAgo),
        status: s.status,
        docs: s.docs_,
        docsVerified: s.docsVerified ?? 0,
        docNote: s.docNote ?? "",
        inspectionChecks: s.inspectionChecks_ ?? "{}",
        inspectionNotes: s.inspectionNotes ?? "",
        inspectionBy: s.inspectionChecks_ ? "ರವಿ ಕುಮಾರ್ ಬಿ. (ಆರೋಗ್ಯ ನಿರೀಕ್ಷಕ)" : "",
        inspectionDate: s.inspectionChecks_ ? daysAgo(Math.max(0, s.applyDaysAgo - 2)) : "",
        feeAmount: s.feePaid ?? fee.total,
        feeBreakdown: JSON.stringify(fee),
        feePaid: s.feePaid ? 1 : 0,
        licenceNo: s.licenceNo ?? "",
        decisionNote: s.decisionNote ?? "",
        decidedBy: s.licenceNo ? "ಡಾ. ವಸಂತಿ ರಾವ್ (ಆರೋಗ್ಯಾಧಿಕಾರಿ)" : "",
        decidedDate: s.licenceNo ? daysAgo(1) : "",
        createdAt: ts(s.applyDaysAgo, 10),
      })
      .returning();

    // Build a plausible history matching the current status.
    const history: {
      daysBack: number;
      action: string;
      from: string;
      to: string;
      note: string;
      actor?: string;
      actorRole?: string;
      ai?: number;
    }[] = [];

    history.push({
      daysBack: s.applyDaysAgo,
      action: "SUBMITTED",
      from: "",
      to: "NEW",
      note: `${trade.kn} — ಅರ್ಜಿ ದಾಖಲಾಗಿದೆ.`,
    });

    const verified = s.docsVerified === 1;
    if (verified) {
      history.push({
        daysBack: Math.max(0, s.applyDaysAgo - 1),
        action: "DOCS_VERIFIED",
        from: "NEW",
        to: "DOCS_VERIFIED",
        note: s.docNote || "ದಾಖಲೆ ಪರಿಶೀಲನೆ ಮುಗಿದಿದೆ.",
        ai: 1,
      });
    }
    if (s.inspectionChecks_) {
      history.push({
        daysBack: Math.max(0, s.applyDaysAgo - 2),
        action: "INSPECTION_SUBMITTED",
        from: "DOCS_VERIFIED",
        to: "INSPECTION_DONE",
        note: s.inspectionNotes || "ಕ್ಷೇತ್ರ ಪರಿಶೀಲನೆ ಮುಗಿದಿದೆ.",
        ai: 1,
      });
    }
    if (s.feePaid) {
      history.push({
        daysBack: Math.max(0, s.applyDaysAgo - 3),
        action: "FEE_RECORDED",
        from: "INSPECTION_DONE",
        to: "AWAITING_APPROVAL",
        note: `${trade.kn} ಶುಲ್ಕ ₹${s.feePaid.toLocaleString("en-IN")} ಪಾವತಿ ದಾಖಲಾಗಿದೆ.`,
      });
    }
    if (s.status === "RETURNED") {
      history.push({
        daysBack: Math.max(0, s.applyDaysAgo - 2),
        action: "RETURNED",
        from: "NEW",
        to: "RETURNED",
        note: "ಮಾಲೀಕರ NOC ಕಾಣೆ — ಸ್ಪಷ್ಟನೆಗಾಗಿ ಅರ್ಜಿದಾರರಿಗೆ ಹಿಂತಿರುಗಿಸಲಾಗಿದೆ.",
        actor: "ರವಿ ಕುಮಾರ್ ಬಿ. (ಆರೋಗ್ಯ ನಿರೀಕ್ಷಕ)",
        actorRole: "health_inspector",
      });
    }
    if (s.status === "APPROVED") {
      history.push({
        daysBack: 1,
        action: "APPROVED",
        from: "AWAITING_APPROVAL",
        to: "APPROVED",
        note: s.decisionNote || "ಪರವಾನಗಿ ನೀಡಲಾಗಿದೆ.",
        actor: "ಡಾ. ವಸಂತಿ ರಾವ್ (ಆರೋಗ್ಯಾಧಿಕಾರಿ)",
        actorRole: "health_officer",
      });
    }

    for (const h of history) {
      await db.insert(events).values({
        applicationId: app.id,
        at: ts(h.daysBack, 11, 30),
        actor: h.actor ?? (h.action === "SUBMITTED" ? "ಸ್ವಯಂ (ಸಕಾಲ ಪೋರ್ಟಲ್)" : "ರವಿ ಕುಮಾರ್ ಬಿ. (ಆರೋಗ್ಯ ನಿರೀಕ್ಷಕ)"),
        actorRole: h.actorRole ?? (h.action === "SUBMITTED" ? "citizen" : "health_inspector"),
        action: h.action,
        fromStatus: h.from,
        toStatus: h.to,
        note: h.note,
        aiAssisted: h.ai ?? 0,
      });
    }
  }
}
