import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
  Pragma: "no-cache",
};

/** Resolves the signed-in portal user and confirms an active admin role. */
export async function requireAdminApi() {
  const supabase = await createClient();
  if (!supabase) {
    return { error: NextResponse.json({ error: "Service unavailable" }, { status: 503, headers: NO_STORE_HEADERS }) };
  }
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE_HEADERS }) };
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
    return {
      error: NextResponse.json({ error: "Administrator access required" }, { status: 403, headers: NO_STORE_HEADERS }),
    };
  }
  return { user, admin };
}
