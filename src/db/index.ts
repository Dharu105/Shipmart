import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const globalForDb = globalThis as typeof globalThis & { __shipsmartPool?: Pool };

export const pool =
  globalForDb.__shipsmartPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL || "postgresql://postgres:postgres@127.0.0.1:5432/app_db",
    // Keep per-instance usage low: serverless platforms run many instances.
    max: 5,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__shipsmartPool = pool;
}

export const db = drizzle(pool, { schema });
export type Db = typeof db;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
