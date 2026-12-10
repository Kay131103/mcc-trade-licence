import fs from "node:fs";
import path from "node:path";
import initSqlJs, { type Database as SqlJsDatabase } from "sql.js";
import { drizzle } from "drizzle-orm/sql-js";
import * as schema from "./schema";

/**
 * SQLite via sql.js (WebAssembly) — deliberately chosen so the app runs
 * with zero native build steps on any machine or host. The database is
 * a single file, held in memory and flushed to disk after every write
 * (`persistDb()`), which is more than enough for a ward office's
 * workload and keeps deployments simple.
 */
export type AppDb = ReturnType<typeof drizzle<typeof schema>>;

interface State {
  client: SqlJsDatabase;
  db: AppDb;
}

declare global {
  // eslint-disable-next-line no-var
  var __mccDbState: State | undefined;
  // eslint-disable-next-line no-var
  var __mccDbInit: Promise<State> | undefined;
}

function dbFile(): string {
  const configured = process.env.DB_PATH;
  if (configured && configured.trim()) return configured;
  return path.join(process.cwd(), "data", "mcc.db");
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

/** Flush the in-memory database to the db file. Call after any write. */
export function persistDb(): void {
  const state = globalThis.__mccDbState;
  if (!state) return;
  const file = dbFile();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const bytes = state.client.export();
  fs.writeFileSync(file, Buffer.from(bytes));
}

async function initState(): Promise<State> {
  const wasmPath = path.join(process.cwd(), "node_modules", "sql.js", "dist", "sql-wasm.wasm");
  const raw = await fs.promises.readFile(wasmPath);
  // sql.js Config expects ArrayBuffer; slice to the exact byte range.
  const wasmBinary = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer;
  const SQL = await initSqlJs({ wasmBinary });

  const file = dbFile();
  let initial: Buffer | undefined;
  if (fs.existsSync(file)) initial = fs.readFileSync(file);

  const client = new SQL.Database(initial ? new Uint8Array(initial) : undefined);
  client.exec(DDL);

  const state: State = { client, db: drizzle(client, { schema }) };
  globalThis.__mccDbState = state;
  return state;
}

/** Get the (lazily initialised) shared database. */
export function getDb(): Promise<State> {
  if (globalThis.__mccDbState) return Promise.resolve(globalThis.__mccDbState);
  globalThis.__mccDbInit ??= initState();
  return globalThis.__mccDbInit;
}

/** Create tables and seed demo data exactly once on a fresh database. */
export async function initDb(): Promise<AppDb> {
  const state = await getDb();
  const userCount = state.client.exec("SELECT COUNT(*) AS c FROM users");
  if (userCount[0]?.values?.[0]?.[0] === 0) {
    const { seed } = await import("./seed");
    await seed(state.db);
    persistDb();
  }
  return state.db;
}
