"use client";

import { useState, useTransition } from "react";
import {
  QrCode,
  Barcode,
  GraduationCap,
  Building2,
  Search,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  BarcodeExportButton,
  QrExportButton,
  BulkQrSheetButton
} from "@/components/shared/code-export";
import {
  createQuickProductBarcode,
  deleteProductBarcode
} from "./barcode-actions";

type ProductBarcodeItem = {
  id: string;
  name: string;
  barcode: string;
  price?: number | null;
  package_size?: string | null;
  category?: string | null;
  mission_id?: string | null;
  mission_title?: string | null;
  mission_product_id?: string | null;
  usage_count?: number;
  last_used_at?: string | null;
};

type MissionQrItem = {
  id: string;
  title: string;
  number: number;
  version: number;
  status: string;
  minutes: number;
  usage_count?: number;
  last_used_at?: string | null;
};

type StudentQrItem = {
  id: string;
  name: string;
  room: string;
  grade: number;
  active: boolean;
  usage_count?: number;
  last_used_at?: string | null;
};

type StoreQrItem = {
  id: string;
  name: string;
  active: boolean;
  usage_count?: number;
  last_used_at?: string | null;
};

function formatGrade(grade: number) {
  return grade === 0 ? "Grade K" : `Grade ${grade}`;
}

export function QrBarcodeManagementView({
  role,
  products,
  missions,
  students,
  stores
}: {
  role: "admin" | "teacher" | "store";
  products: ProductBarcodeItem[];
  missions: MissionQrItem[];
  students: StudentQrItem[];
  stores: StoreQrItem[];
}) {
  const [activeTab, setActiveTab] = useState<"all" | "products" | "missions" | "students" | "stores">("all");
  const [search, setSearch] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const q = search.trim().toLowerCase();

  const filteredProducts = products.filter(
    (p) => !q || p.name.toLowerCase().includes(q) || p.barcode.toLowerCase().includes(q)
  );
  const filteredMissions = missions.filter(
    (m) => !q || m.title.toLowerCase().includes(q) || `mission ${m.number}`.includes(q)
  );
  const filteredStudents = students.filter(
    (s) => !q || s.name.toLowerCase().includes(q) || s.room.toLowerCase().includes(q)
  );
  const filteredStores = stores.filter(
    (st) => !q || st.name.toLowerCase().includes(q)
  );

  const allCount =
    filteredProducts.length +
    filteredMissions.length +
    (role !== "store" ? filteredStudents.length : 0) +
    filteredStores.length;

  const visibleCount =
    activeTab === "all"
      ? allCount
      : activeTab === "products"
        ? filteredProducts.length
        : activeTab === "missions"
          ? filteredMissions.length
          : activeTab === "students"
            ? filteredStudents.length
            : filteredStores.length;

  const handleDeleteBarcode = (
    barcode: string,
    missionProductId?: string | null,
    productId?: string | null,
    name?: string
  ) => {
    if (!confirm(`Delete the barcode for "${name || barcode}"?`)) return;
    setToast(null);
    startTransition(async () => {
      const fd = new FormData();
      fd.append("barcode", barcode);
      if (missionProductId) fd.append("missionProductId", missionProductId);
      if (productId) fd.append("productId", productId);

      const res = await deleteProductBarcode(fd);
      if (res?.error) {
        setToast({ type: "error", message: res.error });
      } else {
        setToast({ type: "success", message: `Deleted barcode "${barcode}".` });
      }
    });
  };

  const tabs: { id: "all" | "products" | "missions" | "students" | "stores"; label: string; count: number }[] = [
    { id: "all", label: "All", count: allCount },
    { id: "products", label: "Products", count: filteredProducts.length },
    { id: "missions", label: "Missions", count: filteredMissions.length },
    ...(role !== "store"
      ? [{ id: "students" as const, label: "Students", count: filteredStudents.length }]
      : []),
    { id: "stores", label: "Stores", count: filteredStores.length }
  ];

  return (
    <main className="page-shell space-y-5">
      {/* Compact Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4">
        <div>
          <p className="eyebrow capitalize">{role} portal</p>
          <h1 className="mt-0.5 text-2xl font-black tracking-tight text-navy">QR &amp; Barcodes</h1>
          <p className="mt-0.5 text-sm text-muted">
            View, print, and manage product barcodes, mission QRs, student cards, and store check-ins.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {filteredMissions.length > 0 && (
            <BulkQrSheetButton
              type="mission"
              label="Mission QRs"
              targets={filteredMissions.map((m) => ({
                id: m.id,
                label: m.title,
                subtitle: `Mission QR · v${m.version}`
              }))}
            />
          )}
          {role !== "store" && filteredStudents.length > 0 && (
            <BulkQrSheetButton
              type="student"
              label="Student Cards"
              targets={filteredStudents.map((s) => ({
                id: s.id,
                label: s.name,
                subtitle: `${s.room} · ${formatGrade(s.grade)}`
              }))}
            />
          )}
          <Button
            onClick={() => setShowAddModal((prev) => !prev)}
            className="h-9 bg-[#0F2440] px-3.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" /> Add Barcode
          </Button>
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div
          className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
            toast.type === "success"
              ? "border-teal-200 bg-teal-50 text-teal-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          <span className="flex items-center gap-2">
            {toast.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-600" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            )}
            {toast.message}
          </span>
          <button type="button" onClick={() => setToast(null)} className="text-slate-400 hover:text-slate-700">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Add Product Barcode Form */}
      {showAddModal && (
        <div className="rounded-xl border border-blue-200 bg-blue-50/30 p-5">
          <div className="flex items-center justify-between border-b border-slate-200/80 pb-3">
            <div>
              <h2 className="text-sm font-bold text-navy">Add Product Barcode</h2>
              <p className="text-xs text-muted">Register a scannable Code128 / UPC product label.</p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-white hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setToast(null);
              const fd = new FormData(e.currentTarget);
              startTransition(async () => {
                const res = await createQuickProductBarcode(fd);
                if (res?.error) {
                  setToast({ type: "error", message: res.error });
                } else {
                  setToast({ type: "success", message: "Product barcode created." });
                  setShowAddModal(false);
                }
              });
            }}
            className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-4"
          >
            <label className="text-xs font-semibold text-slate-700 sm:col-span-2">
              Product Name *
              <input
                required
                name="name"
                placeholder="e.g. Organic Bananas"
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-normal"
              />
            </label>

            <label className="text-xs font-semibold text-slate-700 sm:col-span-2">
              Barcode (UPC / Code128) *
              <input
                required
                name="barcode"
                placeholder="e.g. 012345678905"
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs font-semibold text-navy"
              />
            </label>

            <label className="text-xs font-semibold text-slate-700">
              Price ($ USD)
              <input
                type="number"
                step="0.01"
                min="0"
                name="price"
                defaultValue="1.00"
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-normal"
              />
            </label>

            <label className="text-xs font-semibold text-slate-700">
              Unit Size
              <input
                name="packageSize"
                defaultValue="1 each"
                placeholder="e.g. 500g"
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-normal"
              />
            </label>

            <label className="text-xs font-semibold text-slate-700">
              Category
              <select
                name="category"
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-normal"
              >
                <option value="Produce">Produce</option>
                <option value="Bakery">Bakery</option>
                <option value="Dairy">Dairy</option>
                <option value="Pantry">Pantry</option>
                <option value="Educational">Educational</option>
              </select>
            </label>

            <label className="text-xs font-semibold text-slate-700">
              Mission
              <select
                name="missionId"
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-normal"
              >
                <option value="">Default Active Mission</option>
                {missions.map((m) => (
                  <option key={m.id} value={m.id}>
                    Mission {m.number}: {m.title}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex justify-end gap-2 pt-2 sm:col-span-2 md:col-span-4">
              <Button type="button" variant="secondary" onClick={() => setShowAddModal(false)} className="h-8 px-3 text-xs">
                Cancel
              </Button>
              <Button type="submit" disabled={isPending} className="h-8 bg-navy px-3.5 text-xs font-semibold text-white">
                {isPending ? (
                  <>
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> Saving...
                  </>
                ) : (
                  "Save Barcode"
                )}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Single-Row Tabs + Search Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-white px-3 py-2.5 shadow-2xs">
        <div className="flex flex-wrap items-center gap-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                activeTab === tab.id
                  ? "bg-[#0F2440] text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-[#0F1F38]"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                  activeTab === tab.id ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500"
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search codes..."
            className="h-8 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] pl-8 pr-3 text-xs placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Compact Cards Grid */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {/* Product Barcodes */}
        {(activeTab === "all" || activeTab === "products") &&
          filteredProducts.map((p) => {
            const count = p.usage_count || 0;
            return (
              <article
                key={`prod-${p.id || p.barcode}`}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs transition hover:border-slate-300"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-teal-700">
                      <Barcode className="h-3.5 w-3.5 shrink-0" />
                      <span>Product Barcode</span>
                    </div>
                    <h3 className="mt-1 truncate text-sm font-bold capitalize text-[#0F1F38]">{p.name}</h3>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      <span className="font-mono">{p.barcode}</span> · $
                      {((p.price ?? 100) / (p.price && p.price > 20 ? 100 : 1)).toFixed(2)}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                    {count} {count === 1 ? "scan" : "scans"}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                  <BarcodeExportButton
                    value={p.barcode}
                    label={p.name}
                    subtitle={`Code128: ${p.barcode}`}
                    symbology="CODE128"
                    compact
                  />
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleDeleteBarcode(p.barcode, p.mission_product_id, p.id, p.name)}
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                    title="Delete barcode"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            );
          })}

        {/* Mission QRs */}
        {(activeTab === "all" || activeTab === "missions") &&
          filteredMissions.map((m) => {
            const count = m.usage_count || 0;
            return (
              <article
                key={`mis-${m.id}`}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs transition hover:border-slate-300"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-blue-700">
                      <QrCode className="h-3.5 w-3.5 shrink-0" />
                      <span>Mission QR</span>
                    </div>
                    <h3 className="mt-1 truncate text-sm font-bold text-[#0F1F38]">{m.title}</h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Mission #{m.number} · v{m.version} · {m.minutes} min
                    </p>
                  </div>
                  <Badge tone={m.status === "published" ? "green" : "amber"}>{m.status}</Badge>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                  <QrExportButton
                    compact
                    type="mission"
                    target={{
                      id: m.id,
                      label: m.title,
                      subtitle: `Mission #${m.number} · v${m.version}`
                    }}
                  />
                  <span className="text-[11px] font-medium text-slate-400">
                    {count} {count === 1 ? "launch" : "launches"}
                  </span>
                </div>
              </article>
            );
          })}

        {/* Student Cards */}
        {role !== "store" &&
          (activeTab === "all" || activeTab === "students") &&
          filteredStudents.map((s) => {
            const count = s.usage_count || 0;
            return (
              <article
                key={`stu-${s.id}`}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs transition hover:border-slate-300"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-violet-700">
                      <GraduationCap className="h-3.5 w-3.5 shrink-0" />
                      <span>Student Card</span>
                    </div>
                    <h3 className="mt-1 truncate text-sm font-bold text-[#0F1F38]">{s.name}</h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {s.room} · {formatGrade(s.grade)}
                    </p>
                  </div>
                  <Badge tone={s.active ? "green" : "slate"}>{s.active ? "Active" : "Inactive"}</Badge>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                  <QrExportButton
                    compact
                    type="student"
                    target={{
                      id: s.id,
                      label: s.name,
                      subtitle: `${s.room} · ${formatGrade(s.grade)}`
                    }}
                  />
                  <span className="text-[11px] font-medium text-slate-400">
                    {count} {count === 1 ? "login" : "logins"}
                  </span>
                </div>
              </article>
            );
          })}

        {/* Store Check-in QRs */}
        {(activeTab === "all" || activeTab === "stores") &&
          filteredStores.map((st) => {
            const count = st.usage_count || 0;
            return (
              <article
                key={`store-${st.id}`}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs transition hover:border-slate-300"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-700">
                      <Building2 className="h-3.5 w-3.5 shrink-0" />
                      <span>Store Check-in</span>
                    </div>
                    <h3 className="mt-1 truncate text-sm font-bold text-[#0F1F38]">{st.name}</h3>
                    <p className="mt-0.5 text-xs text-slate-500">Store entrance QR</p>
                  </div>
                  <Badge tone={st.active ? "green" : "slate"}>{st.active ? "Active" : "Inactive"}</Badge>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                  <QrExportButton
                    compact
                    type="store"
                    target={{
                      id: st.id,
                      label: st.name,
                      subtitle: "Store check-in · Scan to begin mission"
                    }}
                  />
                  <span className="text-[11px] font-medium text-slate-400">
                    {count} {count === 1 ? "check-in" : "check-ins"}
                  </span>
                </div>
              </article>
            );
          })}
      </div>

      {visibleCount === 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <Barcode className="mx-auto h-9 w-9 text-slate-300" />
          <h3 className="mt-2.5 text-sm font-bold text-ink">No codes found</h3>
          <p className="mt-1 text-xs text-muted">
            {search ? "Try a different search term or switch tabs." : "Add a product barcode or mission to get started."}
          </p>
          <Button onClick={() => setShowAddModal(true)} className="mt-3.5 h-8 bg-navy px-3.5 text-xs font-semibold text-white">
            <Plus className="mr-1.5 h-3.5 w-3.5" /> Add Barcode
          </Button>
        </div>
      )}
    </main>
  );
}
