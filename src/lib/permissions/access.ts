import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { roleLoginUrls } from "@/lib/constants/roles";
import type { Membership, Profile, Role } from "@/types/domain";

/**
 * Per-request memoized auth + profile + memberships loader.
 * Prevents duplicate getUser(), profiles, and role_memberships queries
 * within the same Next.js server render pass.
 */
export const getAuthenticatedContext = cache(async () => {
  const supabase = await createClient();
  if (!supabase) {
    return {
      unavailable: true as const,
      user: null,
      profile: null as Profile | null,
      memberships: [] as Membership[],
      supabase: null,
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      unavailable: false as const,
      user: null,
      profile: null as Profile | null,
      memberships: [] as Membership[],
      supabase,
    };
  }

  const [{ data: profile }, { data: memberships }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id,display_name,account_status,avatar_url")
      .eq("id", user.id)
      .single(),
    supabase
      .from("role_memberships")
      .select("role,organization_id,is_active")
      .eq("user_id", user.id)
      .eq("is_active", true),
  ]);

  const typedProfile: Profile | null = profile
    ? {
        id: profile.id,
        display_name: profile.display_name,
        account_status: profile.account_status,
        avatar_url:
          profile.avatar_url || user.user_metadata?.avatar_url || null,
        email: user.email || null,
      }
    : null;

  return {
    unavailable: false as const,
    user,
    profile: typedProfile,
    memberships: (memberships ?? []) as Membership[],
    supabase,
  };
});

export async function requireAnyRole(allowed: Role[]) {
  const ctx = await getAuthenticatedContext();
  if (ctx.unavailable || !ctx.supabase) {
    return {
      unavailable: true as const,
      profile: null,
      memberships: [] as Membership[],
    };
  }
  if (!ctx.user) {
    if (allowed.length === 1 && roleLoginUrls[allowed[0]]) {
      redirect(roleLoginUrls[allowed[0]] as never);
    }
    redirect("/login");
  }
  if (!ctx.profile || ctx.profile.account_status !== "active") {
    redirect("/unauthorized?reason=disabled");
  }
  if (!ctx.memberships.some((membership) => allowed.includes(membership.role))) {
    redirect(
      `${roleLoginUrls[allowed[0]] ?? "/login"}?switch-account=1` as never
    );
  }
  return {
    unavailable: false as const,
    profile: ctx.profile,
    memberships: ctx.memberships,
    supabase: ctx.supabase,
  };
}

export async function requireRole(expected: Role) {
  return requireAnyRole([expected]);
}
