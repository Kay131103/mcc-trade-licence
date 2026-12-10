/**
 * Dev-only helper: spins up an embedded local Postgres so the app can be
 * tested without a cloud account. Run: npm run pg
 * (Not part of the app runtime.)
 */
import EmbeddedPostgres from "embedded-postgres";
import path from "node:path";

const pg = new EmbeddedPostgres({
  databaseDir: path.join(process.cwd(), "data", "pgdata"),
  user: "mcc",
  password: "mcc",
  port: 5433,
  persistent: true,
  // Windows default locale (WIN1252) cannot store Kannada — force UTF-8.
  initdbFlags: ["--encoding=UTF8", "--locale=C"],
});

async function main() {
  await pg.initialise();
  await pg.start();
  try {
    await pg.createDatabase("mcc");
  } catch {
    // already exists on a persistent data dir — fine
  }
  console.log("Local Postgres ready. Use: DATABASE_URL=postgresql://mcc:mcc@127.0.0.1:5433/mcc");
  process.on("SIGINT", async () => {
    await pg.stop();
    process.exit(0);
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
