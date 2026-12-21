import type { SupabaseClient } from "@supabase/supabase-js";
import { MapPin, QrCode } from "lucide-react";
import { QrExportButton } from "@/components/shared/code-export";
import { Badge } from "@/components/ui/badge";
import { getMyStoreIds, storeIdFilter } from "@/lib/permissions/store-scope";

export async function StoreCheckinView({ supabase }: { supabase: SupabaseClient }) {
  const myStoreIds = storeIdFilter(await getMyStoreIds(supabase));
  const [{ data: stores }, { data: activeCodes }] = await Promise.all([
    supabase.from("stores").select("id,name,address,is_active").in("id", myStoreIds).eq("is_active", true).order("name"),
    supabase
      .from("store_checkin_codes")
      .select("id,store_id,is_active,expires_at,created_at")
      .in("store_id", myStoreIds)
      .eq("is_active", true)
      .is("revoked_at", null)
      .order("created_at", { ascending: false }),
  ]);

  const codeByStore = new Map((activeCodes ?? []).map((code) => [code.store_id, code]));
  const formatDate = (value: string | null) =>
    value ? new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(value)) : "No expiry";

  return (
    <main className="page-shell space-y-5">
      <div className="border-b border-slate-200/80 pb-4">
        <p className="eyebrow">Store partner portal</p>
        <h1 className="mt-0.5 text-2xl font-black tracking-tight text-navy">Check-in QR</h1>
        <p className="mt-0.5 text-sm text-muted">
          Display or refresh your store&apos;s entrance check-in QR sign.
        </p>
      </div>

      {stores?.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {stores.map((store) => {
            const active = codeByStore.get(store.id);
            return (
              <article
                key={store.id}
                className="flex flex-col justify-between gap-3.5 rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-bold text-[#0F1F38]">{store.name}</h2>
                    <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-slate-500">
                      <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
                      <span className="truncate">{store.address ?? "Partner location"}</span>
                    </p>
                  </div>
                  <Badge tone={active ? "green" : "slate"}>{active ? "Active" : "Not issued"}</Badge>
                </div>

                {active && (
                  <p className="text-[11px] text-slate-500">
                    Issued {formatDate(active.created_at)} · {formatDate(active.expires_at)}
                  </p>
                )}

                <div className="border-t border-slate-100 pt-3">
                  <QrExportButton
                    compact
                    type="store"
                    target={{
                      id: store.id,
                      label: store.name,
                      subtitle: "Store check-in · Scan to begin a Cart2Class mission",
                    }}
                  />
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <QrCode className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-2 text-sm font-bold text-navy">No store location linked</p>
          <p className="mt-1 text-xs text-muted">Ask an administrator to link your account to an active store.</p>
        </div>
      )}
    </main>
  );
}
