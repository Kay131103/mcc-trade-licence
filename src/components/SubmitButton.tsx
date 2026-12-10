"use client";

import { useFormStatus } from "react-dom";

/** Submit button with a pending state so login never feels frozen. */
export function SubmitButton({ label, pendingLabel }: { label: string; pendingLabel: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-lg bg-teal-700 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:cursor-wait disabled:opacity-70"
    >
      {pending ? `⏳ ${pendingLabel}` : label}
    </button>
  );
}
