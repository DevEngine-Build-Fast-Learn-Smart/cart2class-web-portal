import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = createAdminClient();
  const { data: memberships } = await admin
    .from("role_memberships")
    .select("role")
    .eq("user_id", user.id)
    .eq("is_active", true);

  const roles = (memberships ?? []).map((m) => m.role);
  const isAdmin = roles.includes("admin");
  const isTeacher = roles.includes("teacher");
  if (!isAdmin && !isTeacher) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const classId = typeof body?.classId === "string" && body.classId.trim() ? body.classId.trim() : null;
  const resetAll = body?.resetAll === true;

  if (resetAll) {
    if (!isAdmin) {
      return NextResponse.json({ error: "Only administrators can reset all leaderboards." }, { status: 403 });
    }
    await admin.from("mission_attempts").delete().neq("id", "00000000-0000-0000-0000-000000000000");
    await admin.from("mission_runs").delete().neq("id", "00000000-0000-0000-0000-000000000000");
    await admin.from("reward_goals").update({ current_stars: 0 }).neq("id", "00000000-0000-0000-0000-000000000000");
    await admin.from("classes").update({ confirmed_stars: 0 }).neq("id", "00000000-0000-0000-0000-000000000000");
    return NextResponse.json({ success: true, scope: "all" });
  }

  if (!classId) {
    return NextResponse.json({ error: "Class ID is required." }, { status: 400 });
  }

  if (!isAdmin) {
    const { data: link } = await admin
      .from("teacher_class_assignments")
      .select("class_id")
      .eq("teacher_user_id", user.id)
      .eq("class_id", classId)
      .eq("is_active", true)
      .maybeSingle();
    if (!link) {
      return NextResponse.json({ error: "You can only reset leaderboards for your assigned classes." }, { status: 403 });
    }
  }

  const { data: students } = await admin.from("students").select("id").eq("class_id", classId);
  const studentIds = (students ?? []).map((s) => s.id);
  if (studentIds.length > 0) {
    await admin.from("mission_attempts").delete().in("student_id", studentIds);
    await admin.from("mission_runs").delete().in("student_id", studentIds);
  }
  await admin.from("reward_goals").update({ current_stars: 0 }).eq("class_id", classId);
  await admin.from("classes").update({ confirmed_stars: 0 }).eq("id", classId);

  return NextResponse.json({ success: true, scope: "class", classId });
}
