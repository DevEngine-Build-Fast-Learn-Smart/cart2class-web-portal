import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Store IDs the signed-in user is an active member of.
 *
 * Every store-portal query must be filtered by these IDs. Never rely on the
 * `stores` row-level policy alone, because teachers are allowed to browse
 * active stores and that policy must not widen what a store manager sees.
 * A store owner with several branches gets all of their branches here.
 */
export async function getMyStoreIds(supabase: SupabaseClient): Promise<string[]> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];
  const { data } = await supabase
    .from("store_memberships")
    .select("store_id")
    .eq("user_id", user.id)
    .eq("is_active", true);
  return Array.from(new Set((data ?? []).map((row) => row.store_id as string)));
}

/** Returns an `.in()`-safe list: a sentinel UUID when the user has no stores. */
export function storeIdFilter(ids: string[]): string[] {
  return ids.length ? ids : ["00000000-0000-0000-0000-000000000000"];
}
