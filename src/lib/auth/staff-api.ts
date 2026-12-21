import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { extractBearerToken, verifyToken } from "@/lib/auth/token";

type StaffAuth =
  | { ok: true; userId: string; isAdmin: boolean; classIds: string[] | null }
  | { ok: false; response: NextResponse };

/**
 * Authenticates a staff-app request (Bearer staff token) and resolves which
 * classes the caller may touch. `classIds === null` means every class (admin).
 * Teachers are limited to their active teacher_class_assignments rows.
 */
export async function authorizeStaffRequest(
  req: Request,
  supabase: SupabaseClient
): Promise<StaffAuth> {
  const token = extractBearerToken(req.headers.get("authorization"));
  const payload = token ? verifyToken(token) : null;
  if (!payload || (payload.role !== "teacher" && payload.role !== "admin")) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  const userId = payload.sub;
  const { data: memberships } = await supabase
    .from("role_memberships")
    .select("role")
    .eq("user_id", userId)
    .eq("is_active", true);
  const roles = (memberships ?? []).map((m) => m.role as string);
  if (!roles.includes("teacher") && !roles.includes("admin")) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }

  if (roles.includes("admin")) {
    return { ok: true, userId, isAdmin: true, classIds: null };
  }

  const { data: links } = await supabase
    .from("teacher_class_assignments")
    .select("class_id")
    .eq("teacher_user_id", userId)
    .eq("is_active", true);
  const classIds = Array.from(new Set((links ?? []).map((l) => l.class_id as string)));
  return { ok: true, userId, isAdmin: false, classIds };
}

export function canAccessClass(auth: { classIds: string[] | null }, classId: string | null | undefined) {
  if (!classId) return false;
  return auth.classIds === null || auth.classIds.includes(classId);
}

export const forbidden = () => NextResponse.json({ error: "Forbidden" }, { status: 403 });
