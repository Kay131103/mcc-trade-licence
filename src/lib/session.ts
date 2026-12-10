import { createHmac, timingSafeEqual, createHash } from "node:crypto";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { initDb, persistDb } from "@/db";
import { users, type User } from "@/db/schema";

export type { User };

const SECRET = process.env.SESSION_SECRET ?? "mcc-demo-secret-change-in-prod";
const COOKIE = "mcc_session";

function sign(value: string): string {
  return createHmac("sha256", SECRET).update(value).digest("hex").slice(0, 32);
}

export function hashPassword(password: string): string {
  return createHash("sha256").update(`mcc:${password}`).digest("hex");
}

function verifyPassword(password: string, hash: string): boolean {
  const a = Buffer.from(hashPassword(password));
  const b = Buffer.from(hash);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function login(username: string, password: string): Promise<User | null> {
  const db = await initDb();
  const rows = await db.select().from(users).where(eq(users.username, username));
  const found = rows[0];
  if (!found) return null;
  if (!verifyPassword(password, found.passwordHash)) return null;
  const jar = await cookies();
  jar.set(COOKIE, `${found.id}.${sign(String(found.id))}`, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return found;
}

export async function logout(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function currentUser(): Promise<User | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [id, sig] = raw.split(".");
  if (!id || !sig || sign(id) !== sig) return null;
  const db = await initDb();
  const rows = await db.select().from(users).where(eq(users.id, Number(id)));
  return rows[0] ?? null;
}

export async function getLang(): Promise<"kn" | "en"> {
  return (await cookies()).get("lang")?.value === "en" ? "en" : "kn";
}

/** Helper for mutating flows: flush the database after a write. */
export function saved(): void {
  persistDb();
}
