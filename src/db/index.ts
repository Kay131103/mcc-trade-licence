import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

/**
 * Storage: PostgreSQL.
 *
 * - `DATABASE_URL` (Neon's free tier is the intended production target,
 *   but any Postgres works) — the URL carries credentials and SSL mode.
 * - Tables are created if missing and demo data is seeded exactly once
 *   on a fresh database, so deploys are hands-off.
 */
export type AppDb = NodePgDatabase<typeof schema>;

declare global {
  // eslint-disable-next-line no-var
  var __mccPool: Pool | undefined;
}

function connectionString(): string {
  const url =
    process.env.DATABASE_URL ??
    process.env.NEON_DATABASE_URL ??
    process.env.POSTGRES_URL;
  if (!url?.trim()) {
    throw new Error(
      "DATABASE_URL is not set. Create a free database at neon.tech and " +
        "put its connection string in .env as DATABASE_URL=postgresql://..."
    );
  }
  return url.trim();
}

function makePool(): Pool {
  const url = connectionString();
  const isLocal = /localhost|127\.0\.0\.1/.test(url);
  return new Pool({
    connectionString: url,
    max: 5,
    // Cloud providers (Neon) require TLS; a local server does not.
    ssl: isLocal ? undefined : { rejectUnauthorized: false },
  });
}

function getPool(): Pool {
  globalThis.__mccPool ??= makePool();
  return globalThis.__mccPool;
}

/** Get the (lazily initialised) shared database. */
export function getDb(): AppDb {
  return drizzle(getPool(), { schema });
}

const DDL = `
  CREATE TABLE IF NOT EXISTS applications (
    id SERIAL PRIMARY KEY,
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
    id SERIAL PRIMARY KEY,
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
    id SERIAL PRIMARY KEY,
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
declare global {
  // eslint-disable-next-line no-var
  var __mccDbReady: Promise<AppDb> | undefined;
}

export async function initDb(): Promise<AppDb> {
  // Once per process: DDL + seed check cost 2–3 network round trips, so
  // repeat calls reuse the completed initialisation instead.
  globalThis.__mccDbReady ??= (async () => {
    const db = getDb();
    const pool = getPool();
    await pool.query(DDL);
    const counts = await pool.query<{ c: number }>("SELECT COUNT(*)::int AS c FROM users");
    if ((counts.rows[0]?.c ?? 0) === 0) {
      const { seed } = await import("./seed");
      await seed(db);
    }
    return db;
  })();
  return globalThis.__mccDbReady;
}

/** Writes commit immediately on a real server — kept as a no-op for call sites. */
export function persistDb(): void {}
