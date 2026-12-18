import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const BACKUP_TABLES: ReadonlyArray<{ table: string; sheet: string }> = [
  { table: "schools", sheet: "Schools" },
  { table: "classes", sheet: "Classes" },
  { table: "students", sheet: "Students" },
  { table: "profiles", sheet: "User Profiles" },
  { table: "role_memberships", sheet: "Role Memberships" },
  { table: "stores", sheet: "Partner Stores" },
  { table: "missions", sheet: "Missions" },
  { table: "mission_assignments", sheet: "Mission Assignments" },
  { table: "mission_attempts", sheet: "Mission Attempts" },
  { table: "student_progress", sheet: "Student Progress" },
  { table: "products", sheet: "Products" },
  { table: "product_barcodes", sheet: "Product Barcodes" },
  { table: "reward_goals", sheet: "Reward Goals" },
  { table: "reward_events", sheet: "Reward Events" },
  { table: "store_checkin_events", sheet: "Store Check-Ins" },
  { table: "reading_recordings", sheet: "Reading Recordings" },
  { table: "push_notifications", sheet: "Push Notifications" },
  { table: "data_deletion_requests", sheet: "Deletion Requests" },
  { table: "audit_logs", sheet: "Audit Logs" },
];

function serializeCell(value: unknown): string | number | boolean {
  if (value === null || value === undefined) return "";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return value;
  }
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

export async function GET() {
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Service unavailable" }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data: membership } = await admin
    .from("role_memberships")
    .select("role")
    .eq("user_id", user.id)
    .eq("role", "admin")
    .eq("is_active", true)
    .limit(1)
    .maybeSingle();

  if (!membership) {
    return NextResponse.json(
      { error: "Administrator access required." },
      { status: 403 }
    );
  }

  try {
    const results = await Promise.all(
      BACKUP_TABLES.map(async ({ table, sheet }) => {
        const { data } = await admin.from(table).select("*").limit(10000);
        return { table, sheet, rows: (data ?? []) as Record<string, unknown>[] };
      })
    );

    const workbook = XLSX.utils.book_new();
    const exportedAt = new Date().toISOString();

    // 1. Summary sheet first
    const summaryRows = results.map((r) => ({
      Sheet: r.sheet,
      Table: r.table,
      Records: r.rows.length,
      ExportedAt: exportedAt,
    }));
    const summarySheet = XLSX.utils.json_to_sheet(summaryRows);
    summarySheet["!cols"] = [
      { wch: 24 },
      { wch: 26 },
      { wch: 12 },
      { wch: 28 },
    ];
    XLSX.utils.book_append_sheet(workbook, summarySheet, "Summary");

    // 2. One worksheet per database table
    for (const { sheet, rows } of results) {
      const safeSheetName = sheet.slice(0, 31);
      const flatRows =
        rows.length > 0
          ? rows.map((row) => {
              const out: Record<string, string | number | boolean> = {};
              for (const [k, v] of Object.entries(row)) {
                out[k] = serializeCell(v);
              }
              return out;
            })
          : [{ Notice: "No records in this table at export time" }];

      const ws = XLSX.utils.json_to_sheet(flatRows);
      const keys = Object.keys(flatRows[0]);
      ws["!cols"] = keys.map((k) => ({
        wch: Math.min(40, Math.max(14, k.length + 4)),
      }));
      XLSX.utils.book_append_sheet(workbook, ws, safeSheetName);
    }

    const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }) as Buffer;
    const dateStamp = exportedAt.slice(0, 10);
    const filename = `cart2class-backup-${dateStamp}.xlsx`;

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
      },
    });
  } catch (err) {
    console.error("GET /api/admin/backup-excel failed:", err);
    return NextResponse.json(
      { error: "Failed to generate Excel backup." },
      { status: 500 }
    );
  }
}
