import type { SupabaseClient } from "@supabase/supabase-js";
import {
  StoreProductsClientView,
  type StoreProductListing,
} from "./store-products-client-view";
import { getMyStoreIds, storeIdFilter } from "@/lib/permissions/store-scope";

export async function StoreProductsView({ supabase }: { supabase: SupabaseClient }) {
  const myStoreIds = storeIdFilter(await getMyStoreIds(supabase));
  const [{ data: stores }, { data, error }, { count: missionBarcodeCount }] = await Promise.all([
    supabase.from("stores").select("id,name").in("id", myStoreIds).eq("is_active", true).order("name"),
    supabase.rpc("my_store_product_listings"),
    supabase
      .from("mission_products")
      .select("id", { count: "exact", head: true })
      .not("barcode", "is", null),
  ]);

  return (
    <StoreProductsClientView
      stores={(stores ?? []) as { id: string; name: string }[]}
      listings={(data ?? []) as StoreProductListing[]}
      missionBarcodeCount={missionBarcodeCount ?? 0}
      hasError={Boolean(error)}
    />
  );
}
