import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const CONFIRM_PHRASE = "RESET ALL DATA";

/**
 * Operational tables cleared in foreign-key-safe order.
 * Preserves: admin auth users/profiles/role_memberships, organizations,
 * policy_documents, policy_versions, portal_settings, and skill_tags.
 */
const TABLES_TO_CLEAR = [
  "push_notifications",
  "device_push_tokens",
  "notifications",
  "notification_preferences",
  "data_deletion_requests",
  "audit_logs",
  "sync_events_log",
  "sync_events",
  "reading_recordings",
  "question_attempts",
  "mission_responses",
  "mission_attempts",
  "mission_runs",
  "student_progress",
  "reward_events",
  "reward_preparations",
  "reward_goals",
  "store_checkin_events",
  "store_checkin_codes",
  "store_product_listings",
  "store_memberships",
  "school_store_partnerships",
  "mission_student_assignments",
  "mission_assignments",
  "mission_qr_codes",
  "mission_answer_options",
  "mission_questions",
  "mission_stages",
  "mission_products",
  "mission_assets",
  "mission_versions",
  "mission_reviews",
  "mission_ratings",
  "mission_favorites",
  "mission_flags",
  "mission_skill_tags",
  "missions",
  "product_barcodes",
  "product_data_sources",
  "products",
  "student_device_sessions",
  "student_qr_credentials",
  "parent_student_relationships",
  "students",
  "teacher_class_assignments",
  "classes",
  "stores",
  "schools",
] as const;

export async function POST(request: Request) {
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

  const body = (await request.json().catch(() => ({}))) as {
    confirmation?: string;
  };
  if (body.confirmation?.trim() !== CONFIRM_PHRASE) {
    return NextResponse.json(
      { error: `Type "${CONFIRM_PHRASE}" exactly to confirm full data reset.` },
      { status: 400 }
    );
  }

  try {
    // 1. Identify all active admin user IDs so their credentials are 100% preserved
    const { data: adminRoles } = await admin
      .from("role_memberships")
      .select("user_id")
      .eq("role", "admin")
      .eq("is_active", true);

    const protectedAdminIds = new Set<string>([
      user.id,
      ...((adminRoles ?? []).map((r) => r.user_id as string)),
    ]);

    // 2. Wipe all operational tables cleanly
    let clearedTables = 0;
    const warnings: string[] = [];
    for (const table of TABLES_TO_CLEAR) {
      // Universal non-null filter that works for both uuid and bigint primary keys
      const { error } = await admin
        .from(table)
        .delete()
        .not("created_at", "is", null);

      if (error) {
        // Fallback for tables without created_at (e.g. join tables)
        const fallback = await admin
          .from(table)
          .delete()
          .neq("id", "00000000-0000-0000-0000-000000000000");
        if (fallback.error) {
          warnings.push(`${table}: ${fallback.error.message}`);
        } else {
          clearedTables += 1;
        }
      } else {
        clearedTables += 1;
      }
    }

    // 3. Remove all non-admin role memberships, profiles, and auth.users
    let removedUsers = 0;
    const { data: allAuthUsers } = await admin.auth.admin.listUsers({
      perPage: 1000,
    });
    for (const authUser of allAuthUsers?.users ?? []) {
      if (protectedAdminIds.has(authUser.id)) continue;
      await admin
        .from("role_memberships")
        .delete()
        .eq("user_id", authUser.id);
      await admin.from("profiles").delete().eq("id", authUser.id);
      const { error: delErr } = await admin.auth.admin.deleteUser(authUser.id);
      if (!delErr) removedUsers += 1;
    }

    // 4. Clean up reading-recordings storage bucket
    try {
      const { data: recFiles } = await admin.storage
        .from("reading-recordings")
        .list("", { limit: 1000 });
      if (recFiles && recFiles.length > 0) {
        const names = recFiles.map((f) => f.name).filter(Boolean);
        if (names.length > 0) {
          await admin.storage.from("reading-recordings").remove(names);
        }
      }
    } catch {
      // non-fatal
    }

    revalidatePath("/", "layout");

    return NextResponse.json({
      success: true,
      clearedTables,
      removedUsers,
      preservedAdmins: protectedAdminIds.size,
      warnings: warnings.slice(0, 5),
    });
  } catch (err) {
    console.error("POST /api/admin/reset-data failed:", err);
    return NextResponse.json(
      { error: "Failed to clear database data." },
      { status: 500 }
    );
  }
}
