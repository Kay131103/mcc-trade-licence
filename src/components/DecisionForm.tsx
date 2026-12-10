"use client";

import { useState } from "react";
import type { Application } from "@/db/schema";
import type { AiDecision } from "@/lib/ai";
import type { Lang } from "@/lib/i18n";

/**
 * Final decision panel. The AI has already assembled the case summary
 * and drafted the order note; the officer picks approve / reject /
 * return and — this is the point of the app — makes the final call.
 */
export function DecisionForm({
  app,
  lang,
  ai,
  action,
  labels,
}: {
  app: Application;
  lang: Lang;
  ai: AiDecision;
  action: (formData: FormData) => void;
  labels: {
    summary: string;
    recommend: string;
    flags: string;
    noteLabel: string;
    approve: string;
    reject: string;
    return: string;
    use: string;
    record: string;
    disclaimer: string;
    aiTag: string;
    noRisk: string;
  };
}) {
  const [decision, setDecision] = useState<"APPROVE" | "REJECT" | "RETURN">(
    ai.recommend === "approve" ? "APPROVE" : "RETURN"
  );
  const [note, setNote] = useState("");
  const [aiUsed, setAiUsed] = useState(false);

  const draft = draftFor(decision, ai, lang);

  function useDraft() {
    setNote(draft);
    setAiUsed(true);
  }

  const optionCls = (on: boolean) =>
    `flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition ${
      on ? "border-teal-600 bg-teal-50 text-teal-900" : "border-stone-200 bg-white text-stone-600 hover:border-stone-300"
    }`;

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="id" value={app.id} />
      <input type="hidden" name="aiUsed" value={aiUsed ? "1" : "0"} />

      {/* AI case summary */}
      <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 p-3">
        <span className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-indigo-800">
          <span className="grid h-5 w-5 place-items-center rounded bg-indigo-600 text-[10px] text-white">✦</span>
          {labels.summary}
        </span>
        <ul className="mb-2 list-disc space-y-1 pl-5 text-sm text-stone-700">
          {(lang === "kn" ? ai.summaryKn : ai.summaryEn).map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
        {ai.flags.length > 0 ? (
          <div className="mb-2">
            <p className="mb-1 text-xs font-semibold text-red-600">⚠ {labels.flags}</p>
            <ul className="space-y-1">
              {ai.flags.map((f, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-stone-700">
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${f.severity === "high" ? "bg-red-500" : "bg-amber-500"}`} />
                  <span>{lang === "kn" ? f.kn : f.en}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="mb-2 text-sm text-emerald-700">{labels.noRisk}</p>
        )}
        <p className="rounded-md bg-white px-2.5 py-2 text-sm font-medium text-indigo-900 ring-1 ring-indigo-100">
          {labels.recommend}: {lang === "kn" ? ai.recommendKn : ai.recommendEn}
        </p>
      </div>

      {/* decision radio */}
      <div className="grid gap-2 sm:grid-cols-3">
        <label className={optionCls(decision === "APPROVE")}>
          <input
            type="radio"
            name="decision"
            value="APPROVE"
            checked={decision === "APPROVE"}
            onChange={() => setDecision("APPROVE")}
            className="h-4 w-4 accent-emerald-600"
          />
          ✅ {labels.approve}
        </label>
        <label className={optionCls(decision === "REJECT")}>
          <input
            type="radio"
            name="decision"
            value="REJECT"
            checked={decision === "REJECT"}
            onChange={() => setDecision("REJECT")}
            className="h-4 w-4 accent-rose-600"
          />
          ⛔ {labels.reject}
        </label>
        <label className={optionCls(decision === "RETURN")}>
          <input
            type="radio"
            name="decision"
            value="RETURN"
            checked={decision === "RETURN"}
            onChange={() => setDecision("RETURN")}
            className="h-4 w-4 accent-amber-600"
          />
          ↩️ {labels.return}
        </label>
      </div>

      <div>
        <div className="mb-1 flex items-center justify-between">
          <label htmlFor="decision-note" className="block text-sm font-medium text-stone-700">
            {labels.noteLabel}
          </label>
          <button type="button" onClick={useDraft} className="rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-indigo-700">
            ✦ {labels.use}
          </button>
        </div>
        <textarea
          id="decision-note"
          name="note"
          rows={4}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
        />
      </div>

      <button type="submit" className="rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800">
        {labels.record}
      </button>
      <p className="text-[11px] text-indigo-500">{labels.disclaimer}</p>
    </form>
  );
}

function draftFor(decision: string, ai: AiDecision, lang: Lang): string {
  const kn = lang === "kn";
  if (decision === "APPROVE") return kn ? ai.draftNoteKn : ai.draftNoteEn;
  if (decision === "RETURN") return kn ? ai.draftNoteKn : ai.draftNoteEn;
  // rejection draft is assembled from the flags
  const reasons = ai.flags.map((f) => (kn ? f.kn : f.en)).join("; ") || (kn ? "ಸಂಬಂಧಿಸಿದ ಅರ್ಹತಾ ನಿಬಂಧನೆ ಪೂರೈಸಲಾಗಿಲ್ಲ" : "eligibility conditions not met");
  return kn
    ? `ಕ್ಷೇತ್ರ ಪರಿಶೀಲನೆ ಹಾಗೂ ದಾಖಲೆ ಪರಿಶೀಲನೆಯ ವರದಿಗಳ ಆಧಾರದಂತೆ (${reasons}) ಈ ಅರ್ಜಿಯನ್ನು ತಿರಸ್ಕರಿಸಲಾಗಿದೆ. ಮರು ಅರ್ಜಿ ಸಲ್ಲಿಸಬಹುದು.`
    : `Based on the document check and field inspection (${reasons}), this application is rejected. A fresh application may be filed.`;
}
