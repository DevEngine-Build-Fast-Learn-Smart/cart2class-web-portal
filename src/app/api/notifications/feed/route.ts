import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const NO_CACHE = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
};

interface FeedRow {
  id: string;
  title: string;
  body: string;
  notification_type: string;
  target_type: string;
  target_id: string | null;
  target_label: string;
  sender_user_id: string | null;
  sender_name: string | null;
  sender_role: string;
  status: string;
  created_at: string;
  sent_at: string | null;
}

/**
 * In-portal notification inbox for the signed-in user.
 * Shows delivered broadcasts that target the user's role, class or school.
 */
export async function GET() {
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ items: [] }, { headers: NO_CACHE });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_CACHE });
  }

  const admin = createAdminClient();

  const [{ data: memberships }, { data: rows }] = await Promise.all([
    admin
      .from("role_memberships")
      .select("role")
      .eq("user_id", user.id)
      .eq("is_active", true),
    admin
      .from("push_notifications")
      .select(
        "id,title,body,notification_type,target_type,target_id,target_label,sender_user_id,sender_name,sender_role,status,created_at,sent_at"
      )
      // Portal inbox shows every published broadcast, even if no phone was registered yet
      .in("status", ["sent", "partial", "failed"])
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  const roles = new Set((memberships ?? []).map((m) => m.role as string));
  const all = (rows ?? []) as FeedRow[];

  // Never ring the sender's own bell for broadcasts they just sent
  const inboxRows = all.filter((n) => n.sender_user_id !== user.id);

  // Admins see every other staff member's delivered broadcasts
  if (roles.has("admin")) {
    return NextResponse.json({ items: inboxRows.slice(0, 40) }, { headers: NO_CACHE });
  }

  // Resolve the user's class & school scope
  const classIds = new Set<string>();
  const schoolIds = new Set<string>();

  if (roles.has("teacher")) {
    const { data: assignments } = await admin
      .from("teacher_class_assignments")
      .select("class_id")
      .eq("teacher_user_id", user.id)
      .eq("is_active", true);
    (assignments ?? []).forEach((a) => classIds.add(a.class_id as string));
  }

  if (roles.has("parent")) {
    const { data: links } = await admin
      .from("parent_student_relationships")
      .select("student_id")
      .eq("parent_user_id", user.id)
      .eq("is_active", true);
    const studentIds = (links ?? []).map((l) => l.student_id as string);
    if (studentIds.length > 0) {
      const { data: students } = await admin
        .from("students")
        .select("class_id,school_id")
        .in("id", studentIds);
      (students ?? []).forEach((s) => {
        if (s.class_id) classIds.add(s.class_id as string);
        if (s.school_id) schoolIds.add(s.school_id as string);
      });
    }
  }

  if (classIds.size > 0) {
    const { data: classes } = await admin
      .from("classes")
      .select("school_id")
      .in("id", Array.from(classIds));
    (classes ?? []).forEach((c) => {
      if (c.school_id) schoolIds.add(c.school_id as string);
    });
  }

  const visible = inboxRows.filter((n) => {
    switch (n.target_type) {
      case "all":
        return true;
      case "role":
        return n.target_id ? roles.has(n.target_id) : false;
      case "class":
        return n.target_id ? classIds.has(n.target_id) : false;
      case "school":
        return n.target_id ? schoolIds.has(n.target_id) : false;
      default:
        return false;
    }
  });

  return NextResponse.json({ items: visible.slice(0, 40) }, { headers: NO_CACHE });
}
