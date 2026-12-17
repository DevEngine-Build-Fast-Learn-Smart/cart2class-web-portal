import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendFcmMulticast } from "@/lib/push/fcm-sender";

export const dynamic = "force-dynamic";

/**
 * Dispatches any scheduled push notifications whose scheduled_for <= now.
 * Can be called by Vercel Cron or manually by an Admin.
 */
export async function POST() {
  try {
    const admin = createAdminClient();
    const nowIso = new Date().toISOString();

    const { data: due } = await admin
      .from("push_notifications")
      .select("*")
      .eq("status", "scheduled")
      .lte("scheduled_for", nowIso)
      .limit(20);

    let processed = 0;
    for (const item of due ?? []) {
      let tokenQuery = admin
        .from("device_push_tokens")
        .select("token")
        .eq("is_active", true);

      if (item.target_type === "class" && item.target_id) {
        tokenQuery = tokenQuery.eq("class_id", item.target_id);
      } else if (item.target_type === "school" && item.target_id) {
        tokenQuery = tokenQuery.eq("school_id", item.target_id);
      } else if (item.target_type === "role" && item.target_id) {
        tokenQuery = tokenQuery.eq("role", item.target_id);
      }

      const { data: tokenRows } = await tokenQuery;
      const tokens = (tokenRows ?? []).map((r) => r.token as string);

      const dispatch = await sendFcmMulticast({
        tokens,
        title: item.title,
        body: item.body,
        data: {
          type: item.notification_type || "lesson_reminder",
          notificationId: item.id,
        },
      });

      if (dispatch.invalidTokens.length > 0) {
        await admin
          .from("device_push_tokens")
          .update({ is_active: false })
          .in("token", dispatch.invalidTokens);
      }

      const status =
        dispatch.sent > 0 && dispatch.failed === 0
          ? "sent"
          : dispatch.sent > 0
            ? "partial"
            : "failed";

      await admin
        .from("push_notifications")
        .update({
          status,
          sent_count: dispatch.sent,
          failed_count: dispatch.failed,
          error_message: dispatch.errorMessage || null,
          sent_at: dispatch.sent > 0 ? new Date().toISOString() : null,
        })
        .eq("id", item.id);

      processed += 1;
    }

    return NextResponse.json({ processed });
  } catch (err) {
    console.error("dispatch-upcoming failed:", err);
    return NextResponse.json(
      { error: "Failed to dispatch scheduled notifications." },
      { status: 500 }
    );
  }
}

export async function GET() {
  return POST();
}
