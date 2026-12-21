import { createAdminClient } from "@/lib/supabase/admin";

type PortalEventInput = {
  recipientIds: string[];
  type: string;
  title: string;
  body: string;
  senderName?: string;
  senderRole?: string;
  targetLabel?: string;
  payload?: Record<string, unknown>;
};

export async function createPortalNotifications(input: PortalEventInput) {
  const uniqueIds = Array.from(
    new Set(input.recipientIds.map((id) => id?.trim()).filter(Boolean))
  );
  if (uniqueIds.length === 0) return;

  try {
    const admin = createAdminClient();
    const rows = uniqueIds.map((recipientId) => ({
      recipient_user_id: recipientId,
      type: input.type,
      title: input.title,
      body: input.body,
      payload: {
        sender_name: input.senderName ?? "Cart2Class",
        sender_role: input.senderRole ?? "system",
        target_label: input.targetLabel ?? "Personal Alert",
        ...(input.payload ?? {}),
      },
    }));
    await admin.from("notifications").insert(rows);
  } catch (err) {
    console.error("Failed to create portal notifications:", err);
  }
}

export async function getActiveAdminUserIds(excludeUserId?: string): Promise<string[]> {
  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from("role_memberships")
      .select("user_id")
      .eq("role", "admin")
      .eq("is_active", true);
    return (data ?? [])
      .map((r) => String(r.user_id))
      .filter((id) => id && id !== excludeUserId);
  } catch {
    return [];
  }
}

export async function getClassTeacherIds(classId?: string | null): Promise<string[]> {
  if (!classId) return [];
  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from("teacher_class_assignments")
      .select("teacher_user_id")
      .eq("class_id", classId)
      .eq("is_active", true);
    return (data ?? []).map((r) => String(r.teacher_user_id)).filter(Boolean);
  } catch {
    return [];
  }
}

export async function getStudentParentIds(studentId?: string | null): Promise<string[]> {
  if (!studentId) return [];
  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from("parent_student_relationships")
      .select("parent_user_id")
      .eq("student_id", studentId)
      .eq("is_active", true);
    return (data ?? []).map((r) => String(r.parent_user_id)).filter(Boolean);
  } catch {
    return [];
  }
}

export async function getStoreMemberIds(storeId?: string | null): Promise<string[]> {
  if (!storeId) return [];
  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from("store_memberships")
      .select("user_id")
      .eq("store_id", storeId)
      .eq("is_active", true);
    return (data ?? []).map((r) => String(r.user_id)).filter(Boolean);
  } catch {
    return [];
  }
}
