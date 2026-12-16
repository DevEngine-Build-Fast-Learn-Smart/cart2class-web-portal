/**
 * Full Supabase-to-Supabase Production Migration Script for Cart2Class
 *
 * Migrates:
 *   1. Schema: All SQL migrations in supabase/migrations/ (tables, RLS, functions, triggers, storage policies)
 *   2. Data:   auth.users, auth.identities, auth.mfa_factors, auth.mfa_amr_claims + ALL public.* tables
 *              (preserves exact UUIDs, identity IDs, sequences; skips generated columns safely)
 *   3. Storage: All buckets & files (mission-assets, reading-recordings) preserving exact paths & MIME types
 *   4. URLs:   Rewrites old <OLD_REF>.supabase.co URLs -> <NEW_REF>.supabase.co across text & jsonb columns
 *   5. Verify: Side-by-side row count & storage file count diff between Old and New projects
 *
 * Required environment variables:
 *   OLD_DB_URL         Postgres connection URI for old project (Direct or Session Pooler port 5432)
 *   NEW_DB_URL         Postgres connection URI for new project (Direct or Session Pooler port 5432)
 *   OLD_SUPABASE_URL   e.g. https://xxmzpgicfcamizjschfy.supabase.co
 *   OLD_SERVICE_KEY    Old project service_role key
 *   NEW_SUPABASE_URL   e.g. https://kewftssgjcgnqlfwzgcm.supabase.co
 *   NEW_SERVICE_KEY    New project service_role key
 *
 * Usage (from cart2class-portal/):
 *   npx tsx scripts/migrate-supabase.ts --dry-run
 *   npx tsx scripts/migrate-supabase.ts --step=all
 *   npx tsx scripts/migrate-supabase.ts --step=schema
 *   npx tsx scripts/migrate-supabase.ts --step=data
 *   npx tsx scripts/migrate-supabase.ts --step=storage
 *   npx tsx scripts/migrate-supabase.ts --step=rewrite
 *   npx tsx scripts/migrate-supabase.ts --step=verify
 */

import fs from "node:fs";
import path from "node:path";
import { Client } from "pg";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

type Step = "all" | "schema" | "data" | "storage" | "rewrite" | "verify";

interface ColumnInfo {
  column_name: string;
  data_type: string;
  udt_name: string;
  is_identity: string;
  identity_generation: string | null;
}

const AUTH_TABLES = [
  "users",
  "identities",
  "mfa_factors",
  "mfa_amr_claims",
] as const;

function getEnv(name: string): string {
  const val = process.env[name]?.trim();
  if (!val) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return val;
}

function parseArgs(): { dryRun: boolean; step: Step } {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const stepArg = args.find((a) => a.startsWith("--step="));
  const step = (stepArg ? stepArg.split("=")[1] : "all") as Step;
  const valid: Step[] = ["all", "schema", "data", "storage", "rewrite", "verify"];
  if (!valid.includes(step)) {
    throw new Error(`Invalid --step=${step}. Must be one of: ${valid.join(", ")}`);
  }
  return { dryRun, step };
}

function quoteIdent(name: string): string {
  return `"${name.replace(/"/g, '""')}"`;
}

async function connectPg(connectionString: string): Promise<Client> {
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
  });
  await client.connect();
  return client;
}

async function getPublicTables(db: Client): Promise<string[]> {
  const res = await db.query<{ table_name: string }>(
    `SELECT table_name
     FROM information_schema.tables
     WHERE table_schema = 'public'
       AND table_type = 'BASE TABLE'
     ORDER BY table_name`
  );
  return res.rows.map((r) => r.table_name);
}

async function getInsertableColumns(
  db: Client,
  schema: string,
  table: string
): Promise<ColumnInfo[]> {
  const res = await db.query<ColumnInfo>(
    `SELECT column_name, data_type, udt_name, is_identity, identity_generation
     FROM information_schema.columns
     WHERE table_schema = $1
       AND table_name = $2
       AND is_generated = 'NEVER'
     ORDER BY ordinal_position`,
    [schema, table]
  );
  return res.rows;
}

async function runSchemaMigrations(newDb: Client, dryRun: boolean) {
  console.log("\n=== STEP 1: APPLYING SQL MIGRATIONS TO NEW DB ===");
  const migrationsDir = path.resolve(process.cwd(), "supabase/migrations");
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  console.log(`Found ${files.length} migration files in ${migrationsDir}`);
  if (dryRun) {
    console.log("[dry-run] Would apply all migration files in order.");
    return;
  }

  for (const file of files) {
    const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
    process.stdout.write(`  Applying ${file} ... `);
    try {
      await newDb.query(sql);
      console.log("OK");
    } catch (err) {
      console.log("FAILED");
      throw new Error(`Migration ${file} failed: ${(err as Error).message}`);
    }
  }
}

async function copyTable(
  oldDb: Client,
  newDb: Client,
  schema: string,
  table: string,
  dryRun: boolean
): Promise<number> {
  const oldCols = await getInsertableColumns(oldDb, schema, table);
  const newCols = await getInsertableColumns(newDb, schema, table);
  const newColMap = new Map(newCols.map((c) => [c.column_name, c]));

  // Intersect columns present in both old and new DB (handles minor auth schema diffs)
  const sharedCols = oldCols.filter((c) => newColMap.has(c.column_name));
  if (sharedCols.length === 0) return 0;

  const colList = sharedCols.map((c) => quoteIdent(c.column_name)).join(", ");
  const fqTable = `${quoteIdent(schema)}.${quoteIdent(table)}`;

  const { rows } = await oldDb.query(`SELECT ${colList} FROM ${fqTable}`);
  if (dryRun) {
    console.log(`  [dry-run] ${schema}.${table}: ${rows.length} rows`);
    return rows.length;
  }

  if (rows.length === 0) {
    console.log(`  ${schema}.${table}: 0 rows (skipped)`);
    return 0;
  }

  const hasAlwaysIdentity = sharedCols.some(
    (c) => newColMap.get(c.column_name)?.identity_generation === "ALWAYS"
  );
  const overriding = hasAlwaysIdentity ? " OVERRIDING SYSTEM VALUE" : "";

  const BATCH_SIZE = 100;
  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const batch = rows.slice(i, i + BATCH_SIZE);
    const values: unknown[] = [];
    const placeholders: string[] = [];

    for (const row of batch) {
      const rowPlaceholders: string[] = [];
      for (const col of sharedCols) {
        let val = row[col.column_name];
        if (val !== null && (col.udt_name === "json" || col.udt_name === "jsonb")) {
          val = JSON.stringify(val);
        }
        values.push(val);
        rowPlaceholders.push(`$${values.length}`);
      }
      placeholders.push(`(${rowPlaceholders.join(", ")})`);
    }

    const insertSql = `INSERT INTO ${fqTable} (${colList})${overriding} VALUES ${placeholders.join(
      ", "
    )} ON CONFLICT DO NOTHING`;
    await newDb.query(insertSql, values);
  }

  console.log(`  ${schema}.${table}: copied ${rows.length} rows`);
  return rows.length;
}

async function resetSequences(newDb: Client) {
  const res = await newDb.query<{
    table_name: string;
    column_name: string;
    seq_name: string;
  }>(
    `SELECT
       c.table_name,
       c.column_name,
       pg_get_serial_sequence(format('%I.%I', c.table_schema, c.table_name), c.column_name) AS seq_name
     FROM information_schema.columns c
     WHERE c.table_schema = 'public'
       AND (c.is_identity = 'YES' OR c.column_default LIKE 'nextval(%')`
  );

  for (const row of res.rows) {
    if (!row.seq_name) continue;
    const fqTable = `public.${quoteIdent(row.table_name)}`;
    const col = quoteIdent(row.column_name);
    await newDb.query(
      `SELECT setval($1, COALESCE((SELECT MAX(${col}) FROM ${fqTable}), 1), (SELECT COUNT(*) > 0 FROM ${fqTable}))`,
      [row.seq_name]
    );
  }
}

async function runDataMigration(oldDb: Client, newDb: Client, dryRun: boolean) {
  console.log("\n=== STEP 2: COPYING AUTH & PUBLIC DATA ===");
  const publicTables = await getPublicTables(oldDb);
  const newPublicTables = new Set(await getPublicTables(newDb));

  if (!dryRun) {
    await newDb.query("SET session_replication_role = 'replica'");
  }

  try {
    if (!dryRun) {
      // Clean any seed rows inserted by migrations before copying exact production data
      const existingNewPublic = publicTables.filter((t) => newPublicTables.has(t));
      if (existingNewPublic.length > 0) {
        const truncateList = existingNewPublic
          .map((t) => `public.${quoteIdent(t)}`)
          .join(", ");
        await newDb.query(`TRUNCATE TABLE ${truncateList} RESTART IDENTITY CASCADE`);
      }
      await newDb.query(
        `TRUNCATE TABLE auth.mfa_amr_claims, auth.mfa_factors, auth.identities, auth.users CASCADE`
      );
    }

    console.log("Copying auth schema tables:");
    for (const table of AUTH_TABLES) {
      await copyTable(oldDb, newDb, "auth", table, dryRun);
    }

    console.log("Copying public schema tables:");
    for (const table of publicTables) {
      if (!newPublicTables.has(table)) {
        console.warn(`  WARNING: Table public.${table} does not exist in new DB — skipping.`);
        continue;
      }
      await copyTable(oldDb, newDb, "public", table, dryRun);
    }

    if (!dryRun) {
      await resetSequences(newDb);
      console.log("  Reset identity/serial sequences.");
    }
  } finally {
    if (!dryRun) {
      await newDb.query("SET session_replication_role = 'origin'");
    }
  }
}

interface StorageObjectItem {
  path: string;
  mimeType?: string;
}

async function listAllObjects(
  client: SupabaseClient,
  bucket: string,
  prefix = ""
): Promise<StorageObjectItem[]> {
  const results: StorageObjectItem[] = [];
  let offset = 0;
  const limit = 100;

  while (true) {
    const { data, error } = await client.storage.from(bucket).list(prefix, {
      limit,
      offset,
      sortBy: { column: "name", order: "asc" },
    });
    if (error) {
      throw new Error(`Failed listing ${bucket}/${prefix}: ${error.message}`);
    }
    if (!data || data.length === 0) break;

    for (const item of data) {
      if (item.name === ".emptyFolderPlaceholder") continue;
      const fullPath = prefix ? `${prefix}/${item.name}` : item.name;
      if (item.id === null) {
        // Folder — recurse
        const nested = await listAllObjects(client, bucket, fullPath);
        results.push(...nested);
      } else {
        results.push({
          path: fullPath,
          mimeType: (item.metadata as { mimetype?: string } | null)?.mimetype,
        });
      }
    }

    if (data.length < limit) break;
    offset += limit;
  }

  return results;
}

async function runStorageMigration(
  oldSupa: SupabaseClient,
  newSupa: SupabaseClient,
  dryRun: boolean
) {
  console.log("\n=== STEP 3: MIGRATING STORAGE BUCKETS & FILES ===");
  const { data: oldBuckets, error: oldErr } = await oldSupa.storage.listBuckets();
  if (oldErr) throw new Error(`Failed listing old buckets: ${oldErr.message}`);

  const { data: newBuckets, error: newErr } = await newSupa.storage.listBuckets();
  if (newErr) throw new Error(`Failed listing new buckets: ${newErr.message}`);
  const existingBuckets = new Map((newBuckets ?? []).map((b) => [b.id, b]));

  for (const bucket of oldBuckets ?? []) {
    console.log(`\nBucket: ${bucket.id} (public=${bucket.public})`);
    if (!dryRun) {
      if (!existingBuckets.has(bucket.id)) {
        const { error } = await newSupa.storage.createBucket(bucket.id, {
          public: bucket.public,
          fileSizeLimit: bucket.file_size_limit ?? undefined,
          allowedMimeTypes: bucket.allowed_mime_types ?? undefined,
        });
        if (error) throw new Error(`createBucket(${bucket.id}) failed: ${error.message}`);
        console.log(`  Created bucket ${bucket.id}`);
      } else {
        const { error } = await newSupa.storage.updateBucket(bucket.id, {
          public: bucket.public,
          fileSizeLimit: bucket.file_size_limit ?? undefined,
          allowedMimeTypes: bucket.allowed_mime_types ?? undefined,
        });
        if (error) console.warn(`  updateBucket(${bucket.id}) warning: ${error.message}`);
      }
    }

    const objects = await listAllObjects(oldSupa, bucket.id);
    console.log(`  Found ${objects.length} files`);
    if (dryRun) continue;

    let copied = 0;
    for (const obj of objects) {
      const { data: blob, error: dlErr } = await oldSupa.storage
        .from(bucket.id)
        .download(obj.path);
      if (dlErr || !blob) {
        throw new Error(`Download failed for ${bucket.id}/${obj.path}: ${dlErr?.message}`);
      }

      const buf = Buffer.from(await blob.arrayBuffer());
      const { error: upErr } = await newSupa.storage
        .from(bucket.id)
        .upload(obj.path, buf, {
          upsert: true,
          contentType: obj.mimeType || blob.type || "application/octet-stream",
        });
      if (upErr) {
        throw new Error(`Upload failed for ${bucket.id}/${obj.path}: ${upErr.message}`);
      }
      copied++;
      if (copied % 10 === 0 || copied === objects.length) {
        console.log(`  Uploaded ${copied}/${objects.length} files...`);
      }
    }
  }
}

async function runUrlRewrite(
  newDb: Client,
  oldUrl: string,
  newUrl: string,
  dryRun: boolean
) {
  console.log("\n=== STEP 4: REWRITING OLD SUPABASE URLS IN NEW DB ===");
  const oldHost = new URL(oldUrl).origin;
  const newHost = new URL(newUrl).origin;
  if (oldHost === newHost) {
    console.log("  Old and new URLs are identical — skipping rewrite.");
    return;
  }

  const res = await newDb.query<{
    table_name: string;
    column_name: string;
    udt_name: string;
  }>(
    `SELECT table_name, column_name, udt_name
     FROM information_schema.columns
     WHERE table_schema = 'public'
       AND is_generated = 'NEVER'
       AND udt_name IN ('text', 'varchar', 'jsonb', 'json')
     ORDER BY table_name, column_name`
  );

  let totalUpdated = 0;
  for (const col of res.rows) {
    const fqTable = `public.${quoteIdent(col.table_name)}`;
    const colIdent = quoteIdent(col.column_name);
    const isJson = col.udt_name === "jsonb" || col.udt_name === "json";

    const countRes = await newDb.query<{ cnt: string }>(
      isJson
        ? `SELECT COUNT(*)::text AS cnt FROM ${fqTable} WHERE ${colIdent}::text LIKE $1`
        : `SELECT COUNT(*)::text AS cnt FROM ${fqTable} WHERE ${colIdent} LIKE $1`,
      [`%${oldHost}%`]
    );
    const cnt = Number(countRes.rows[0]?.cnt ?? 0);
    if (cnt === 0) continue;

    if (dryRun) {
      console.log(`  [dry-run] ${col.table_name}.${col.column_name}: ${cnt} rows contain ${oldHost}`);
    } else {
      const updateSql = isJson
        ? `UPDATE ${fqTable}
           SET ${colIdent} = replace(${colIdent}::text, $1, $2)::${col.udt_name}
           WHERE ${colIdent}::text LIKE $3`
        : `UPDATE ${fqTable}
           SET ${colIdent} = replace(${colIdent}, $1, $2)
           WHERE ${colIdent} LIKE $3`;
      await newDb.query(updateSql, [oldHost, newHost, `%${oldHost}%`]);
      console.log(`  Updated ${cnt} rows in ${col.table_name}.${col.column_name}`);
    }
    totalUpdated += cnt;
  }

  if (totalUpdated === 0) {
    console.log(`  No rows contained ${oldHost}.`);
  }
}

async function runVerification(
  oldDb: Client,
  newDb: Client,
  oldSupa: SupabaseClient,
  newSupa: SupabaseClient
) {
  console.log("\n=== STEP 5: VERIFICATION REPORT (OLD vs NEW) ===");
  let mismatches = 0;

  console.log("\nAuth tables:");
  for (const table of AUTH_TABLES) {
    const oldCnt = Number(
      (await oldDb.query(`SELECT COUNT(*)::text AS c FROM auth.${quoteIdent(table)}`)).rows[0].c
    );
    const newCnt = Number(
      (await newDb.query(`SELECT COUNT(*)::text AS c FROM auth.${quoteIdent(table)}`)).rows[0].c
    );
    const ok = oldCnt === newCnt;
    if (!ok) mismatches++;
    console.log(`  ${ok ? "✅" : "❌"} auth.${table}: old=${oldCnt}, new=${newCnt}`);
  }

  console.log("\nPublic tables:");
  const publicTables = await getPublicTables(oldDb);
  for (const table of publicTables) {
    const oldCnt = Number(
      (await oldDb.query(`SELECT COUNT(*)::text AS c FROM public.${quoteIdent(table)}`)).rows[0].c
    );
    const newCnt = Number(
      (await newDb.query(`SELECT COUNT(*)::text AS c FROM public.${quoteIdent(table)}`)).rows[0].c
    );
    const ok = oldCnt === newCnt;
    if (!ok) mismatches++;
    console.log(`  ${ok ? "✅" : "❌"} public.${table}: old=${oldCnt}, new=${newCnt}`);
  }

  console.log("\nStorage buckets:");
  const { data: oldBuckets } = await oldSupa.storage.listBuckets();
  for (const bucket of oldBuckets ?? []) {
    const oldFiles = await listAllObjects(oldSupa, bucket.id);
    const newFiles = await listAllObjects(newSupa, bucket.id);
    const ok = oldFiles.length === newFiles.length;
    if (!ok) mismatches++;
    console.log(
      `  ${ok ? "✅" : "❌"} bucket/${bucket.id}: old=${oldFiles.length} files, new=${newFiles.length} files`
    );
  }

  console.log(
    mismatches === 0
      ? "\n🎉 Verification PASSED with 0 mismatches!"
      : `\n⚠️  Verification found ${mismatches} mismatch(es). Please review above.`
  );
}

async function main() {
  const { dryRun, step } = parseArgs();
  console.log(`Cart2Class Supabase Migration — step=${step}${dryRun ? " (DRY RUN)" : ""}`);

  const needsOldDb = step === "all" || step === "data" || step === "verify";
  const needsNewDb =
    step === "all" ||
    step === "schema" ||
    step === "data" ||
    step === "rewrite" ||
    step === "verify";
  const needsStorage = step === "all" || step === "storage" || step === "verify";

  const oldDb = needsOldDb ? await connectPg(getEnv("OLD_DB_URL")) : null;
  const newDb = needsNewDb ? await connectPg(getEnv("NEW_DB_URL")) : null;
  const oldSupa = needsStorage
    ? createClient(getEnv("OLD_SUPABASE_URL"), getEnv("OLD_SERVICE_KEY"), {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;
  const newSupa = needsStorage
    ? createClient(getEnv("NEW_SUPABASE_URL"), getEnv("NEW_SERVICE_KEY"), {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;

  try {
    if (step === "all" || step === "schema") {
      await runSchemaMigrations(newDb!, dryRun);
    }
    if (step === "all" || step === "data") {
      await runDataMigration(oldDb!, newDb!, dryRun);
    }
    if (step === "all" || step === "storage") {
      await runStorageMigration(oldSupa!, newSupa!, dryRun);
    }
    if (step === "all" || step === "rewrite") {
      await runUrlRewrite(newDb!, getEnv("OLD_SUPABASE_URL"), getEnv("NEW_SUPABASE_URL"), dryRun);
    }
    if (step === "all" || step === "verify") {
      if (!dryRun || step === "verify") {
        await runVerification(oldDb!, newDb!, oldSupa!, newSupa!);
      }
    }
  } finally {
    if (oldDb) await oldDb.end();
    if (newDb) await newDb.end();
  }
}

main().catch((err) => {
  console.error("\n❌ Migration failed:", err);
  process.exit(1);
});
