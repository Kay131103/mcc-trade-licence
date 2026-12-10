"use client";

import { type AiFlag } from "@/lib/ai";
import type { Lang } from "@/lib/i18n";

/**
 * AI suggestion card. Renders the engine's flags and a draft note the
 * officer can drop into the adjacent textarea with one click — always
 * editable, never auto-submitted. Sets the form's hidden `aiUsed`
 * checkbox so the acceptance shows up in the application history.
 */
export function AiNote({
  lang,
  draftKn,
  draftEn,
  flags = [],
  targetId,
  labels,
  heading,
  context,
}: {
  lang: Lang;
  draftKn: string;
  draftEn: string;
  flags?: AiFlag[];
  targetId: string;
  labels: { suggestion: string; use: string; aiTag: string; disclaimer: string; recommend?: string; noRisk: string };
  heading?: string;
  context?: string;
}) {
  const draft = lang === "kn" ? draftKn : draftEn;

  function useDraft() {
    const el = document.getElementById(targetId) as HTMLTextAreaElement | null;
    if (el) {
      el.value = draft;
      el.focus();
    }
    const cb = document.getElementById(`${targetId}__aiused`) as HTMLInputElement | null;
    if (cb) cb.value = "1";
  }

  const dot = { high: "bg-red-500", medium: "bg-amber-500", low: "bg-sky-400" } as const;

  return (
    <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 p-3">
      <input type="hidden" id={`${targetId}__aiused`} name="aiUsed" value="0" />
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-indigo-800">
          <span className="grid h-5 w-5 place-items-center rounded bg-indigo-600 text-[10px] text-white">✦</span>
          {heading ?? labels.suggestion}
        </span>
        <button
          type="button"
          onClick={useDraft}
          className="rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-indigo-700"
        >
          {labels.use}
        </button>
      </div>

      {flags.length > 0 ? (
        <ul className="mb-2 space-y-1">
          {flags.map((f, i) => (
            <li key={i} className="flex items-start gap-2 text-sm text-stone-700">
              <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${dot[f.severity]}`} />
              <span>{lang === "kn" ? f.kn : f.en}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mb-2 text-sm text-emerald-700">{labels.noRisk}</p>
      )}

      {context && <p className="mb-1 text-xs text-indigo-500">{context}</p>}
      <p className="rounded-md bg-white px-2.5 py-2 text-sm text-stone-700 ring-1 ring-indigo-100">{draft}</p>
      <p className="mt-1.5 text-[11px] text-indigo-500">{labels.disclaimer}</p>
    </div>
  );
}
