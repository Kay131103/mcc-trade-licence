"use client";

import { useState } from "react";
import type { Application } from "@/db/schema";
import { INSPECTION_ITEMS, type InspectionKey } from "@/lib/domain";
import { aiInspectionDraft } from "@/lib/ai";
import type { Lang } from "@/lib/i18n";

/**
 * Field inspection form. As the inspector ticks boxes and jots notes,
 * the AI engine live-drafts the official inspection report — one click
 * drops it into the textarea for editing before submission.
 */
export function InspectionForm({
  app,
  lang,
  action,
  labels,
}: {
  app: Application;
  lang: Lang;
  action: (formData: FormData) => void;
  labels: {
    heading: string;
    notesLabel: string;
    submit: string;
    aiHeading: string;
    use: string;
    noRisk: string;
    disclaimer: string;
    inspectedBy?: string;
  };
}) {
  const initial = safeChecks(app.inspectionChecks);
  const [checks, setChecks] = useState<Set<InspectionKey>>(initial);
  const [notes, setNotes] = useState(app.inspectionNotes);
  const [aiUsed, setAiUsed] = useState(false);

  const items = inspectionItemsFor(app);
  const checksObj: Record<string, boolean> = {};
  checks.forEach((k) => (checksObj[k] = true));
  const ai = aiInspectionDraft(app, notes, checksObj);

  function toggle(k: InspectionKey) {
    setChecks((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });
  }

  function useDraft() {
    setNotes(lang === "kn" ? ai.draftReportKn : ai.draftReportEn);
    setAiUsed(true);
  }

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="id" value={app.id} />
      <input type="hidden" name="aiUsed" value={aiUsed ? "1" : "0"} />

      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-stone-700">{labels.heading}</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {items.map((k) => {
            const info = INSPECTION_ITEMS[k];
            const on = checks.has(k);
            return (
              <label
                key={k}
                className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 text-sm transition ${
                  on ? "border-teal-500 bg-teal-50/70" : "border-stone-200 bg-white hover:border-stone-300"
                }`}
              >
                <input type="checkbox" checked={on} onChange={() => toggle(k)} className="mt-0.5 h-4 w-4 accent-teal-700" />
                <span>
                  {on && <input type="hidden" name="checks" value={k} />}
                  <span className="font-medium text-stone-800">{lang === "kn" ? info.kn : info.en}</span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* live AI draft */}
      <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 p-3">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-indigo-800">
            <span className="grid h-5 w-5 place-items-center rounded bg-indigo-600 text-[10px] text-white">✦</span>
            {labels.aiHeading}
          </span>
          <button type="button" onClick={useDraft} className="rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-indigo-700">
            {labels.use}
          </button>
        </div>
        {ai.flags.length === 0 ? (
          <p className="mb-2 text-sm text-emerald-700">{labels.noRisk}</p>
        ) : (
          <ul className="mb-2 space-y-1">
            {ai.flags.map((f, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-stone-700">
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${f.severity === "high" ? "bg-red-500" : "bg-amber-500"}`} />
                <span>{lang === "kn" ? f.kn : f.en}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="rounded-md bg-white px-2.5 py-2 text-sm text-stone-700 ring-1 ring-indigo-100">
          {lang === "kn" ? ai.draftReportKn : ai.draftReportEn}
        </p>
        <p className="mt-1.5 text-[11px] text-indigo-500">{labels.disclaimer}</p>
      </div>

      <div>
        <label htmlFor="insp-notes" className="mb-1 block text-sm font-medium text-stone-700">
          {labels.notesLabel}
        </label>
        <textarea
          id="insp-notes"
          name="notes"
          rows={4}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
        />
      </div>

      {app.inspectionBy && (
        <p className="text-xs text-stone-400">
          {labels.inspectedBy}: {app.inspectionBy}
        </p>
      )}

      <button type="submit" className="rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800">
        {labels.submit}
      </button>
    </form>
  );
}

function safeChecks(json: string): Set<InspectionKey> {
  try {
    const o = JSON.parse(json || "{}") as Record<string, boolean>;
    return new Set(
      (Object.keys(o) as InspectionKey[]).filter((k) => o[k] && k in INSPECTION_ITEMS)
    );
  } catch {
    return new Set();
  }
}

function inspectionItemsFor(app: Application): InspectionKey[] {
  const food = ["FISH", "MEAT", "HOTEL", "BAR"].includes(app.tradeType);
  return (Object.keys(INSPECTION_ITEMS) as InspectionKey[]).filter(
    (k) => !INSPECTION_ITEMS[k].foodOnly || food
  );
}
