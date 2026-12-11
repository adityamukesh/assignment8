// Creates the tables in the Postgres database named by DATABASE_URL.
// Run it once before the first deploy: npm run db:setup

import { readFileSync } from "node:fs";
import { Client } from "pg";

if (!process.env.DATABASE_URL) {
  console.log("DATABASE_URL is empty. The local database creates its own tables, so there is nothing to do.");
  process.exit(0);
}

const client = new Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
await client.query(readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));
await client.end();
console.log("Tables are ready.");
