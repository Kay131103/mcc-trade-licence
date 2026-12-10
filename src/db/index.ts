import fs from "node:fs";
import path from "node:path";
import { createClient, type Client } from "@libsql/client";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import * as schema from "./schema";

/**
 * Storage: libSQL (Turso-compatible SQLite).
 *
 * - With `TURSO_DATABASE_URL` (+ optional `TURSO_AUTH_TOKEN`) set, every
 *   write goes straight to a free cloud database, so demo data survives
 *   restarts on any host.
 * - Without it, the same driver opens a local `file:` SQLite database —
 *   zero-config local development. One code path for both.
 */
export type AppDb = LibSQLDatabase<typeof schema>;

interface State {
  client: Client;
  db: AppDb;
}

declare global {
  // eslint-disable-next-line no-var
  var __mccDbState: State | undefined;
  // eslint-disable-next-line no-var
  var __mccDbInit: Promise<State> | undefined;
}

function makeClient(): Client {
  const url = process.env.TURSO_DATABASE_URL?.trim();
  if (url) {
    const token = process.env.TURSO_AUTH_TOKEN?.trim();
    return createClient({ url, authToken: token || undefined });
  }
  const file = path.join(process.cwd(), "data", "mcc.db");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  // Windows paths need forward slashes for a file: URL.
  return createClient({ url: `file:${file.replace(/\\/g, "/")}` });
}

async function initState(): Promise<State> {
  const client = makeClient();
  const db = drizzle(client, { schema });
  const state: State = { client, db };
  globalThis.__mccDbState = state;
  return state;
}

/** Get the (lazily initialised) shared database. */
export function getDb(): Promise<State> {
  if (globalThis.__mccDbState) return Promise.resolve(globalThis.__mccDbState);
  globalThis.__mccDbInit ??= initState();
  return globalThis.__mccDbInit;
}

const DDL = `
  CREATE TABLE IF NOT EXISTS applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    applicant_name TEXT NOT NULL,
    applicant_name_kn TEXT NOT NULL,
    phone TEXT NOT NULL,
    business_name TEXT NOT NULL,
    business_name_kn TEXT NOT NULL,
    trade_type TEXT NOT NULL,
    ward TEXT NOT NULL,
    zone TEXT NOT NULL DEFAULT 'C',
    address TEXT NOT NULL,
    area_sqft INTEGER NOT NULL DEFAULT 0,
    apply_date TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'NEW',
    docs TEXT NOT NULL DEFAULT '{}',
    docs_verified INTEGER NOT NULL DEFAULT 0,
    doc_note TEXT NOT NULL DEFAULT '',
    inspection_checks TEXT NOT NULL DEFAULT '{}',
    inspection_notes TEXT NOT NULL DEFAULT '',
    inspection_by TEXT NOT NULL DEFAULT '',
    inspection_date TEXT NOT NULL DEFAULT '',
    fee_amount INTEGER,
    fee_breakdown TEXT NOT NULL DEFAULT '',
    fee_paid INTEGER NOT NULL DEFAULT 0,
    licence_no TEXT NOT NULL DEFAULT '',
    decision_note TEXT NOT NULL DEFAULT '',
    decided_by TEXT NOT NULL DEFAULT '',
    decided_date TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT ''
  );
  CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    application_id INTEGER NOT NULL,
    at TEXT NOT NULL,
    actor TEXT NOT NULL,
    actor_role TEXT NOT NULL,
    action TEXT NOT NULL,
    from_status TEXT NOT NULL DEFAULT '',
    to_status TEXT NOT NULL DEFAULT '',
    note TEXT NOT NULL DEFAULT '',
    ai_assisted INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    name TEXT NOT NULL,
    name_kn TEXT NOT NULL,
    role TEXT NOT NULL,
    office TEXT NOT NULL,
    office_kn TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_events_app ON events (application_id);
`;

/** Create tables if missing and seed demo data exactly once on a fresh database. */
export async function initDb(): Promise<AppDb> {
  const state = await getDb();
  await state.client.executeMultiple(DDL);
  const users = await state.client.execute("SELECT COUNT(*) AS c FROM users");
  if (Number(users.rows[0]?.c ?? 0) === 0) {
    const { seed } = await import("./seed");
    await seed(state.db);
  }
  return state.db;
}

/**
 * Writes on libSQL commit immediately (it is a real database server, not
 * an in-memory snapshot), so the old flush-to-disk step is no longer
 * needed. Kept as a no-op so call sites stay unchanged.
 */
export function persistDb(): void {}
