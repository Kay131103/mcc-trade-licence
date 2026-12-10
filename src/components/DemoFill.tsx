"use client";

/** Fills the login form with demo credentials on click. */
export function DemoFill({
  accounts,
}: {
  accounts: { username: string; password: string; label: string }[];
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {accounts.map((a) => (
        <button
          key={a.username}
          type="button"
          onClick={() => {
            (document.getElementById("username") as HTMLInputElement).value = a.username;
            (document.getElementById("password") as HTMLInputElement).value = a.password;
          }}
          className="rounded-md border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-800 hover:bg-teal-100"
        >
          {a.label}
        </button>
      ))}
    </div>
  );
}
