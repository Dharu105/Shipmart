// Applies the SQL migrations in ./drizzle. Run with `npm run db:migrate`.
// With --on-build (used by Vercel) it skips instead of failing when there is nothing to do.
import { existsSync } from "node:fs";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";

for (const file of [".env.local", ".env"]) if (existsSync(file)) process.loadEnvFile(file);

const onBuild = process.argv.includes("--on-build");
const skip = (reason) => {
  console.warn(`Database migration skipped: ${reason}`);
  process.exit(0);
};

// Preview builds usually share the production database, so they don't change it unless asked to.
if (onBuild && process.env.VERCEL_ENV === "preview" && process.env.MIGRATE_ON_PREVIEW !== "1") {
  skip("this is a preview build (set MIGRATE_ON_PREVIEW=1 to migrate from previews).");
}
if (!process.env.DATABASE_URL) {
  if (onBuild) skip("DATABASE_URL is not set.");
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
try {
  await migrate(drizzle(pool), { migrationsFolder: "./drizzle" });
  console.log("Database is up to date.");
} catch (error) {
  console.error("Database migration failed:", error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
