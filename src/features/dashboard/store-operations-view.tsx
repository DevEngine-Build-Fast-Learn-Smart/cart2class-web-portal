import type { SupabaseClient } from "@supabase/supabase-js";
import { StoreOperationsClientView } from "./store-operations-client-view";
import { getMyStoreIds, storeIdFilter } from "@/lib/permissions/store-scope";

export async function StoreOperationsView({
  slug,
  supabase,
  profileName,
}: {
  slug: "participation" | "rewards" | "profile" | "notifications" | "settings";
  supabase: SupabaseClient;
  profileName: string;
}) {
  if (slug === "participation") {
    const { data, error } = await supabase.rpc("my_store_participation");
    return (
      <StoreOperationsClientView
        slug="participation"
        profileName={profileName}
        participation={(data ?? []) as any[]}
        hasError={Boolean(error)}
      />
    );
  }

  if (slug === "rewards") {
    const myStoreIds = storeIdFilter(await getMyStoreIds(supabase));
    const [{ data: rewards, error }, { data: preparations }] = await Promise.all([
      supabase
        .from("reward_goals")
        .select("id,title,description,current_stars,target_stars,status,ready_at,picked_up_at")
        .in("store_id", myStoreIds)
        .order("created_at", { ascending: false }),
      supabase
        .from("reward_preparations")
        .select("reward_goal_id,preparation_note,updated_at"),
    ]);
    return (
      <StoreOperationsClientView
        slug="rewards"
        profileName={profileName}
        rewards={(rewards ?? []) as any[]}
        preparations={(preparations ?? []) as any[]}
        hasError={Boolean(error)}
      />
    );
  }

  if (slug === "notifications") {
    const { data, error } = await supabase
      .from("notifications")
      .select("id,title,body,type,read_at,created_at")
      .order("created_at", { ascending: false });
    return (
      <StoreOperationsClientView
        slug="notifications"
        profileName={profileName}
        notifications={(data ?? []) as any[]}
        hasError={Boolean(error)}
      />
    );
  }

  if (slug === "settings") {
    return <StoreOperationsClientView slug="settings" profileName={profileName} />;
  }

  const myStoreIds = storeIdFilter(await getMyStoreIds(supabase));
  let { data: stores } = await supabase
    .from("stores")
    .select("id,name,contact_email,address,business_hours,representative_name,logo_url,is_active")
    .in("id", myStoreIds)
    .eq("is_active", true)
    .order("name");
  if (!stores) {
    const { data: fb } = await supabase
      .from("stores")
      .select("id,name,contact_email,address,business_hours,representative_name,is_active")
      .in("id", myStoreIds)
      .eq("is_active", true)
      .order("name");
    stores = fb as any;
  }

  return (
    <StoreOperationsClientView
      slug="profile"
      profileName={profileName}
      stores={(stores ?? []) as any[]}
    />
  );
}
