// One small function, query(), hides which database is in use:
//   DATABASE_URL set  -> a real Postgres server (Neon in production)
//   DATABASE_URL empty -> PGlite, a Postgres that runs inside Node and saves to .data/
// Both speak the same SQL, so the rest of the app never needs to know.

import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

type Runner = (sql: string, params: unknown[]) => Promise<{ rows: unknown[] }>;

// Next.js reloads modules while you edit. Keeping the connection on globalThis
// stops it from opening a new one on every reload.
const store = globalThis as typeof globalThis & { kyunDb?: Promise<Runner> };

async function connect(): Promise<Runner> {
  const url = process.env.DATABASE_URL;

  if (url) {
    const { Pool } = await import("pg");
    const pool = new Pool({ connectionString: url, max: 5 });
    pool.on("error", (error) => console.error("Idle database connection failed:", error.message));
    return (sql, params) => pool.query(sql, params);
  }

  if (process.env.VERCEL) throw new Error("DATABASE_URL is not set.");

  const { PGlite } = await import("@electric-sql/pglite");
  const folder = process.env.PGLITE_DIR ?? join(process.cwd(), ".data", "pglite");
  if (!folder.startsWith("memory://")) mkdirSync(folder, { recursive: true });
  const local = new PGlite(folder);
  await local.exec(readFileSync(join(process.cwd(), "db", "schema.sql"), "utf8"));
  return (sql, params) => local.query(sql, params);
}

export async function query<Row>(sql: string, params: unknown[] = []): Promise<Row[]> {
  store.kyunDb ??= connect().catch((error) => {
    store.kyunDb = undefined; // let the next request try again
    throw error;
  });
  const run = await store.kyunDb;
  return (await run(sql, params)).rows as Row[];
}
