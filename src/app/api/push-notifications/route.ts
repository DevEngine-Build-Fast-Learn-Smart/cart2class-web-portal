import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isFcmConfigured, sendFcmMulticast } from "@/lib/push/fcm-sender";

export const dynamic = "force-dynamic";

async function requireStaffUser() {
  const supabase = await createClient();
  if (!supabase) {
    return { error: NextResponse.json({ error: "Service unavailable" }, { status: 503 }) };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }

  const admin = createAdminClient();
  const [{ data: memberships }, { data: profile }] = await Promise.all([
    admin
      .from("role_memberships")
      .select("role,organization_id")
      .eq("user_id", user.id)
      .eq("is_active", true),
    admin.from("profiles").select("display_name").eq("id", user.id).maybeSingle(),
  ]);

  const roles = (memberships ?? []).map((m) => m.role as string);
  const isAdmin = roles.includes("admin");
  const isTeacher = roles.includes("teacher");

  if (!isAdmin && !isTeacher) {
    return { error: NextResponse.json({ error: "Admin or teacher access required" }, { status: 403 }) };
  }

  const organizationId = memberships?.[0]?.organization_id ?? null;

  // For teachers, fetch their assigned class IDs
  let teacherClassIds: string[] = [];
  if (!isAdmin && isTeacher) {
    const { data: assignments } = await admin
      .from("teacher_class_assignments")
      .select("class_id")
      .eq("teacher_user_id", user.id);
    teacherClassIds = (assignments ?? []).map((a) => a.class_id as string);
  }

  return {
    user,
    admin,
    isAdmin,
    isTeacher,
    senderRole: isAdmin ? "admin" : "teacher",
    senderName: profile?.display_name || user.email || "Staff",
    organizationId,
    teacherClassIds,
  };
}

export async function GET() {
  const auth = await requireStaffUser();
  if ("error" in auth) return auth.error;
  const { admin, isAdmin, user, teacherClassIds } = auth;

  const historyQuery = admin
    .from("push_notifications")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

  if (!isAdmin) {
    historyQuery.eq("sender_user_id", user.id);
  }

  const classesQuery = admin
    .from("classes")
    .select("id,name,grade_level,school_id,schools(name)")
    .order("name");
  if (!isAdmin && teacherClassIds.length > 0) {
    classesQuery.in("id", teacherClassIds);
  } else if (!isAdmin) {
    classesQuery.in("id", ["00000000-0000-0000-0000-000000000000"]);
  }

  const [{ data: history }, { data: tokens }, { data: classes }, { data: schools }] =
    await Promise.all([
      historyQuery,
      admin
        .from("device_push_tokens")
        .select("id,platform,class_id,school_id,role,is_active")
        .eq("is_active", true),
      classesQuery,
      isAdmin
        ? admin.from("schools").select("id,name").eq("is_active", true).order("name")
        : Promise.resolve({ data: [] }),
    ]);

  const activeTokens = tokens ?? [];

  return NextResponse.json({
    fcmConfigured: isFcmConfigured(),
    stats: {
      totalDevices: activeTokens.length,
      iosDevices: activeTokens.filter((t) => t.platform === "ios").length,
      androidDevices: activeTokens.filter((t) => t.platform === "android").length,
    },
    classes: classes ?? [],
    schools: schools ?? [],
    history: history ?? [],
  });
}

export async function POST(request: Request) {
  const auth = await requireStaffUser();
  if ("error" in auth) return auth.error;
  const {
    user,
    admin,
    isAdmin,
    senderRole,
    senderName,
    organizationId,
    teacherClassIds,
  } = auth;

  try {
    const body = (await request.json()) as {
      title?: string;
      body?: string;
      targetType?: "all" | "school" | "class" | "role";
      targetId?: string;
      targetLabel?: string;
      notificationType?: string;
      scheduledFor?: string | null;
    };

    const title = body.title?.trim();
    const message = body.body?.trim();
    const targetType = body.targetType || (isAdmin ? "all" : "class");
    const targetId = body.targetId?.trim() || null;

    if (!title || !message) {
      return NextResponse.json(
        { error: "Title and message body are required." },
        { status: 400 }
      );
    }

    if (!isAdmin && targetType !== "class") {
      return NextResponse.json(
        { error: "Teachers can only send notifications to their assigned classes." },
        { status: 403 }
      );
    }

    if (
      !isAdmin &&
      targetType === "class" &&
      (!targetId || !teacherClassIds.includes(targetId))
    ) {
      return NextResponse.json(
        { error: "You can only notify classes assigned to you." },
        { status: 403 }
      );
    }

    const scheduledDate = body.scheduledFor ? new Date(body.scheduledFor) : null;
    const isScheduledForFuture =
      scheduledDate !== null &&
      !Number.isNaN(scheduledDate.getTime()) &&
      scheduledDate.getTime() > Date.now() + 30_000;

    if (isScheduledForFuture) {
      const { data: created, error } = await admin
        .from("push_notifications")
        .insert({
          organization_id: organizationId,
          sender_user_id: user.id,
          sender_name: senderName,
          sender_role: senderRole,
          target_type: targetType,
          target_id: targetId,
          target_label: body.targetLabel || "Selected Group",
          title,
          body: message,
          notification_type: body.notificationType || "announcement",
          scheduled_for: scheduledDate.toISOString(),
          status: "scheduled",
        })
        .select("*")
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({ notification: created });
    }

    // Resolve matching active device tokens
    let tokenQuery = admin
      .from("device_push_tokens")
      .select("token")
      .eq("is_active", true);

    if (targetType === "class" && targetId) {
      tokenQuery = tokenQuery.eq("class_id", targetId);
    } else if (targetType === "school" && targetId) {
      tokenQuery = tokenQuery.eq("school_id", targetId);
    } else if (targetType === "role" && targetId) {
      tokenQuery = tokenQuery.eq("role", targetId);
    }

    const { data: tokenRows } = await tokenQuery;
    const tokens = (tokenRows ?? []).map((r) => r.token as string);

    const dispatch = await sendFcmMulticast({
      tokens,
      title,
      body: message,
      data: {
        type: body.notificationType || "announcement",
        targetType,
        ...(targetId ? { targetId } : {}),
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
        : dispatch.sent > 0 && dispatch.failed > 0
          ? "partial"
          : "failed";

    const { data: record, error } = await admin
      .from("push_notifications")
      .insert({
        organization_id: organizationId,
        sender_user_id: user.id,
        sender_name: senderName,
        sender_role: senderRole,
        target_type: targetType,
        target_id: targetId,
        target_label: body.targetLabel || "All Users",
        title,
        body: message,
        notification_type: body.notificationType || "announcement",
        status,
        sent_count: dispatch.sent,
        failed_count: dispatch.failed,
        error_message: dispatch.errorMessage || null,
        sent_at: dispatch.sent > 0 ? new Date().toISOString() : null,
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      notification: record,
      dispatch,
    });
  } catch (err) {
    console.error("POST /api/push-notifications failed:", err);
    return NextResponse.json(
      { error: "Failed to send push notification." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const auth = await requireStaffUser();
  if ("error" in auth) return auth.error;
  const { admin, isAdmin, user } = auth;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing notification id." }, { status: 400 });
  }

  let q = admin.from("push_notifications").delete().eq("id", id);
  if (!isAdmin) {
    q = q.eq("sender_user_id", user.id);
  }
  const { error } = await q;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ deleted: true });
}
