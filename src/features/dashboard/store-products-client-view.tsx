"use client";

import { useState } from "react";
import Link from "next/link";
import { Archive, Barcode, Edit2, Package, Plus, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, SubmitButton } from "@/components/ui/button";
import { TableToolbar, TablePagination } from "@/components/ui/table-controls";
import { BarcodeExportButton } from "@/components/shared/code-export";
import { ImageUploadField } from "@/components/shared/image-upload-field";
import { archiveStoreProduct, saveStoreProduct } from "./workflow-actions";

export type StoreProductListing = {
  listing_id: string;
  store_id: string;
  product_id: string;
  name: string;
  barcode: string | null;
  barcode_symbology: string;
  category: string | null;
  description: string | null;
  brand: string | null;
  sku: string | null;
  price: number | null;
  currency: string;
  package_size: string | null;
  weight_text: string | null;
  image_path: string | null;
  is_available: boolean;
  is_archived: boolean;
  updated_at: string;
};

type StoreOption = { id: string; name: string };

function ProductFormFields({
  stores,
  listing,
  onCancel,
}: {
  stores: StoreOption[];
  listing?: StoreProductListing;
  onCancel: () => void;
}) {
  return (
    <form action={saveStoreProduct} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {listing ? (
        <>
          <input type="hidden" name="storeId" value={listing.store_id} />
          <input type="hidden" name="listingId" value={listing.listing_id} />
        </>
      ) : stores.length === 1 ? (
        <input type="hidden" name="storeId" value={stores[0].id} />
      ) : (
        <label className="text-xs font-semibold text-slate-700 sm:col-span-2 lg:col-span-3">
          Store Branch
          <select
            required
            name="storeId"
            defaultValue={stores[0]?.id ?? ""}
            className="mt-1 block h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-normal"
          >
            {stores.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </label>
      )}

      <label className="text-xs font-semibold text-slate-700">
        Product Name
        <input
          required
          minLength={2}
          name="name"
          defaultValue={listing?.name ?? ""}
          placeholder="e.g. Organic Bananas"
          className="mt-1 block h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-normal"
        />
      </label>
      <label className="text-xs font-semibold text-slate-700">
        Barcode
        <input
          name="barcode"
          defaultValue={listing?.barcode ?? ""}
          placeholder="e.g. 012345678905"
          className="mt-1 block h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 font-mono text-xs font-normal"
        />
      </label>
      <label className="text-xs font-semibold text-slate-700">
        Category
        <input
          name="category"
          defaultValue={listing?.category ?? ""}
          placeholder="e.g. Produce"
          className="mt-1 block h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-normal"
        />
      </label>
      <label className="text-xs font-semibold text-slate-700">
        Price
        <input
          name="price"
          type="number"
          min="0"
          step="0.01"
          defaultValue={listing?.price ?? ""}
          placeholder="e.g. 1.99"
          className="mt-1 block h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-normal"
        />
      </label>
      <label className="text-xs font-semibold text-slate-700">
        Currency
        <select
          name="currency"
          defaultValue={listing?.currency ?? "USD"}
          className="mt-1 block h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-normal"
        >
          <option value="USD">USD — US Dollar ($)</option>
          <option value="EUR">EUR — Euro (€)</option>
          <option value="GBP">GBP — British Pound (£)</option>
          <option value="CAD">CAD — Canadian Dollar (C$)</option>
          <option value="AUD">AUD — Australian Dollar (A$)</option>
          <option value="BDT">BDT — Bangladeshi Taka (৳)</option>
          <option value="INR">INR — Indian Rupee (₹)</option>
          <option value="AED">AED — UAE Dirham (د.إ)</option>
          <option value="SAR">SAR — Saudi Riyal (﷼)</option>
          <option value="SGD">SGD — Singapore Dollar (S$)</option>
          <option value="MYR">MYR — Malaysian Ringgit (RM)</option>
          <option value="MXN">MXN — Mexican Peso (MX$)</option>
          <option value="JPY">JPY — Japanese Yen (¥)</option>
        </select>
      </label>
      <label className="text-xs font-semibold text-slate-700">
        Package Size
        <input
          name="packageSize"
          defaultValue={listing?.package_size ?? ""}
          placeholder="e.g. 1 lb bag"
          className="mt-1 block h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-normal"
        />
      </label>
      <label className="text-xs font-semibold text-slate-700">
        Brand (optional)
        <input
          name="brand"
          defaultValue={listing?.brand ?? ""}
          placeholder="e.g. FreshFarms"
          className="mt-1 block h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-normal"
        />
      </label>
      <label className="text-xs font-semibold text-slate-700">
        SKU (optional)
        <input
          name="sku"
          defaultValue={listing?.sku ?? ""}
          placeholder="e.g. SKU-104"
          className="mt-1 block h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-normal"
        />
      </label>
      <label className="text-xs font-semibold text-slate-700">
        Weight (optional)
        <input
          name="weight"
          defaultValue={listing?.weight_text ?? ""}
          placeholder="e.g. 500g"
          className="mt-1 block h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-normal"
        />
      </label>
      <div className="sm:col-span-2 lg:col-span-3">
        <ImageUploadField
          label="Product Photo (optional)"
          fileInputName="imageFile"
          urlInputName="imagePath"
          initialUrl={listing?.image_path || null}
          shape="square"
          helpText="Upload image (max 5MB) or paste URL"
        />
      </div>
      <label className="text-xs font-semibold text-slate-700 sm:col-span-2 lg:col-span-3">
        Description (optional)
        <textarea
          name="description"
          rows={2}
          defaultValue={listing?.description ?? ""}
          placeholder="Short product details..."
          className="mt-1 block w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs font-normal"
        />
      </label>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-3 sm:col-span-2 lg:col-span-3">
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
          <input
            type="checkbox"
            name="isAvailable"
            defaultChecked={listing ? listing.is_available : true}
            className="h-4 w-4 rounded border-slate-300 text-brand"
          />
          Available at branch
        </label>
        <div className="flex gap-2">
          <Button type="button" variant="secondary" onClick={onCancel} className="h-8 px-3 text-xs">
            Cancel
          </Button>
          <SubmitButton className="h-8 rounded-lg bg-[#0F2440] px-3.5 text-xs font-semibold text-white hover:bg-slate-800">
            {listing ? "Save Changes" : "Add Product"}
          </SubmitButton>
        </div>
      </div>
    </form>
  );
}

export function StoreProductsClientView({
  stores,
  listings,
  missionBarcodeCount,
  hasError,
}: {
  stores: StoreOption[];
  listings: StoreProductListing[];
  missionBarcodeCount: number;
  hasError: boolean;
}) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingListing, setEditingListing] = useState<StoreProductListing | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "available" | "unavailable" | "archived">("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const q = search.trim().toLowerCase();
  const filtered = listings.filter((item) => {
    if (statusFilter === "available" && (item.is_archived || !item.is_available)) return false;
    if (statusFilter === "unavailable" && (item.is_archived || item.is_available)) return false;
    if (statusFilter === "archived" && !item.is_archived) return false;
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      (item.barcode ?? "").toLowerCase().includes(q) ||
      (item.category ?? "").toLowerCase().includes(q) ||
      (item.sku ?? "").toLowerCase().includes(q)
    );
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <main className="page-shell space-y-5">
      {/* Compact Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4">
        <div>
          <p className="eyebrow">Store partner portal</p>
          <h1 className="mt-0.5 text-2xl font-black tracking-tight text-navy">Products</h1>
          <p className="mt-0.5 text-sm text-muted">
            Manage branch product listings, pricing, availability, and barcodes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {missionBarcodeCount > 0 && (
            <Link
              href="/store/barcodes"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Barcode className="h-3.5 w-3.5 text-slate-500" />
              Mission Barcodes ({missionBarcodeCount})
            </Link>
          )}
          {stores.length > 0 && (
            <Button
              onClick={() => setShowAddForm((prev) => !prev)}
              className="h-9 bg-[#0F2440] px-3.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Plus className="mr-1.5 h-3.5 w-3.5" /> Add Product
            </Button>
          )}
        </div>
      </div>

      {/* Add Product Form */}
      {showAddForm && stores.length > 0 && (
        <div className="rounded-xl border border-blue-200 bg-blue-50/30 p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-200/80 pb-2.5">
            <h2 className="text-sm font-bold text-navy">Add Product Listing</h2>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-white hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <ProductFormFields stores={stores} onCancel={() => setShowAddForm(false)} />
        </div>
      )}

      {/* Products Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
        <TableToolbar
          search={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          searchPlaceholder="Search product, barcode, category, SKU..."
          hasActiveFilters={Boolean(search || statusFilter !== "all")}
          onClearFilters={() => {
            setSearch("");
            setStatusFilter("all");
            setPage(1);
          }}
          resultCount={filtered.length}
          totalCount={listings.length}
        >
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as any);
              setPage(1);
            }}
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="available">Available</option>
            <option value="unavailable">Unavailable</option>
            <option value="archived">Archived</option>
          </select>
        </TableToolbar>

        <div className="w-full overflow-x-auto">
          <table className="w-full table-fixed text-left text-[13px]">
            <thead className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="w-[30%] px-4 py-3">Product</th>
                <th className="w-[20%] px-3 py-3">Barcode</th>
                <th className="w-[18%] px-3 py-3">Price &amp; Size</th>
                <th className="w-[14%] px-3 py-3">Status</th>
                <th className="w-[18%] px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {hasError ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-xs text-slate-500">
                    Products are temporarily unavailable. Please refresh.
                  </td>
                </tr>
              ) : paged.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-xs text-slate-500">
                    {listings.length === 0
                      ? "No store product listings yet. Click Add Product to create one."
                      : "No products match your search or filter."}
                  </td>
                </tr>
              ) : (
                paged.map((item) => (
                  <tr key={item.listing_id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {item.image_path ? (
                          <img
                            src={item.image_path}
                            alt=""
                            className="h-9 w-9 shrink-0 rounded-lg border border-slate-200 bg-slate-50 object-cover"
                          />
                        ) : (
                          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-blue-50 text-blue-600">
                            <Package className="h-4 w-4" />
                          </span>
                        )}
                        <div className="min-w-0">
                          <span className="block truncate font-bold text-[#0F1F38]">{item.name}</span>
                          <span className="block truncate text-[11px] text-slate-500">
                            {item.brand || item.category || "Store product"}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      {item.barcode ? (
                        <BarcodeExportButton
                          value={item.barcode}
                          label={item.name}
                          subtitle={`${item.category ?? "Store product"} · ${item.barcode_symbology || "CODE128"}`}
                          symbology={(item.barcode_symbology as any) || "CODE128"}
                          compact
                        />
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-xs">
                      <span className="block font-semibold text-[#0F1F38]">
                        {item.price == null ? "—" : `${item.currency} ${item.price}`}
                      </span>
                      <span className="block truncate text-slate-500">
                        {item.package_size || item.weight_text || "—"}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <Badge tone={item.is_archived ? "slate" : item.is_available ? "green" : "amber"}>
                        {item.is_archived ? "Archived" : item.is_available ? "Available" : "Unavailable"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      {!item.is_archived ? (
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="secondary"
                            onClick={() => setEditingListing(item)}
                            className="h-7 px-2 text-xs font-semibold"
                          >
                            <Edit2 className="mr-1 h-3 w-3" /> Edit
                          </Button>
                          <form action={archiveStoreProduct}>
                            <input type="hidden" name="listingId" value={item.listing_id} />
                            <button
                              type="submit"
                              title="Archive product"
                              className="rounded-lg p-1.5 text-rose-600 transition hover:bg-rose-50 hover:text-rose-700"
                            >
                              <Archive className="h-3.5 w-3.5" />
                            </button>
                          </form>
                        </div>
                      ) : (
                        <span className="block text-right text-xs text-slate-400">Archived</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <TablePagination
          page={safePage}
          pageSize={pageSize}
          totalItems={filtered.length}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </div>

      {/* Edit Product Modal */}
      {editingListing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border bg-white p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-sm font-bold text-navy">Edit {editingListing.name}</h3>
              <button
                type="button"
                onClick={() => setEditingListing(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ProductFormFields
              stores={stores}
              listing={editingListing}
              onCancel={() => setEditingListing(null)}
            />
          </div>
        </div>
      )}
    </main>
  );
}
