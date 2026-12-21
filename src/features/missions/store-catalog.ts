import { createAdminClient } from "@/lib/supabase/admin";

export type StoreCatalogItem = {
  listingId: string;
  name: string;
  barcode: string;
  category: string | null;
  price: number | null;
  packageSize: string | null;
  weightText: string | null;
  imagePath: string | null;
};

/**
 * Shelf catalog of one partner store, for teachers building a mission for it.
 * Only available, non-archived listings are returned, with shelf details only
 * (no internal fields). Whatever the store adds on its Products page shows up
 * here automatically.
 */
export async function getStoreCatalog(storeId: string | null | undefined): Promise<StoreCatalogItem[]> {
  if (!storeId) return [];
  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from("store_product_listings")
      .select("id,price,package_size,image_path,products!inner(name,barcode,category,weight_text)")
      .eq("store_id", storeId)
      .eq("is_available", true)
      .eq("is_archived", false)
      .order("updated_at", { ascending: false })
      .limit(300);
    return (data ?? [])
      .map((row: any) => {
        const p = Array.isArray(row.products) ? row.products[0] : row.products;
        return {
          listingId: row.id,
          name: p?.name ?? "",
          barcode: p?.barcode ?? "",
          category: p?.category ?? null,
          price: row.price === null || row.price === undefined ? null : Number(row.price),
          packageSize: row.package_size ?? null,
          weightText: p?.weight_text ?? null,
          imagePath: row.image_path ?? null,
        };
      })
      .filter((item) => item.name && item.barcode);
  } catch {
    return [];
  }
}
