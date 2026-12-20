"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Barcode,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileEdit,
  Plus,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SubmitButton } from "@/components/ui/button";
import { TableToolbar, TablePagination } from "@/components/ui/table-controls";
import { BulkQrSheetButton, QrExportButton } from "@/components/shared/code-export";
import { publishMission } from "@/features/dashboard/workflow-actions";

type MissionRow = {
  id: string;
  title: string;
  description?: string | null;
  status: string;
  sharing_status: string;
  current_version: number;
  estimated_minutes: number;
  grade_min: number;
  grade_max: number;
};

const statusTone = (status: string): "green" | "amber" | "slate" | "blue" =>
  status === "active" || status === "published" || status === "approved"
    ? "green"
    : status === "submitted" || status === "pending" || status === "under_review"
      ? "amber"
      : status === "draft"
        ? "blue"
        : "slate";

export function AdminMissionsView({
  missions,
  barcodeCount,
}: {
  missions: MissionRow[];
  barcodeCount: number;
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [libraryFilter, setLibraryFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const publishedCount = missions.filter((m) => m.status === "published").length;
  const draftCount = missions.filter((m) => m.status === "draft").length;
  const inReviewCount = missions.filter(
    (m) => m.status !== "published" && (m.sharing_status === "submitted" || m.sharing_status === "under_review")
  ).length;

  const eligibleForQr = missions.filter(
    (m) => m.status === "published" && (m.sharing_status === "approved" || m.sharing_status === "featured")
  );

  const q = search.trim().toLowerCase();
  const filteredMissions = missions.filter((m) => {
    if (statusFilter !== "all" && m.status !== statusFilter) return false;
    if (libraryFilter !== "all" && m.sharing_status !== libraryFilter) return false;
    if (!q) return true;
    return (
      m.title.toLowerCase().includes(q) ||
      (m.description ?? "").toLowerCase().includes(q)
    );
  });

  const totalPages = Math.max(1, Math.ceil(filteredMissions.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedMissions = filteredMissions.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  return (
    <main className="page-shell space-y-5">
      {/* Compact Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4">
        <div>
          <p className="eyebrow">A.L.M.A. administrator</p>
          <h1 className="mt-0.5 text-2xl font-black tracking-tight text-navy">Mission Management</h1>
          <p className="mt-0.5 text-sm text-muted">
            Create, publish, version, and distribute Cart2Class learning missions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {eligibleForQr.length > 0 && (
            <BulkQrSheetButton
              type="mission"
              label="Published Mission QRs"
              targets={eligibleForQr.map((m) => ({
                id: m.id,
                label: m.title,
                subtitle: `Mission QR · v${m.current_version}`,
              }))}
            />
          )}
          <Link
            href="/admin/barcodes"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <Barcode className="h-3.5 w-3.5 text-slate-500" />
            Barcodes ({barcodeCount})
          </Link>
          <Link
            href="/admin/missions?tab=builder"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0F2440] px-3.5 text-xs font-semibold text-white transition hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5" /> Open Mission Builder
          </Link>
        </div>
      </div>

      {/* Compact Metric Cards */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Missions</span>
            <ClipboardCheck className="h-4 w-4 text-brand" />
          </div>
          <p className="mt-2 text-2xl font-black text-navy">{missions.length}</p>
          <p className="mt-0.5 text-xs text-slate-500">All learning missions</p>
        </div>
        <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Published</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-black text-navy">{publishedCount}</p>
          <p className="mt-0.5 text-xs text-slate-500">Live for learners</p>
        </div>
        <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Drafts</span>
            <FileEdit className="h-4 w-4 text-blue-600" />
          </div>
          <p className="mt-2 text-2xl font-black text-navy">{draftCount}</p>
          <p className="mt-0.5 text-xs text-slate-500">In progress</p>
        </div>
        <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">In Review</span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-black text-navy">{inReviewCount}</p>
          <p className="mt-0.5 text-xs text-slate-500">Awaiting approval</p>
        </div>
      </div>

      {/* Missions Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
        <TableToolbar
          search={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          searchPlaceholder="Search missions by title or topic..."
          hasActiveFilters={Boolean(search || statusFilter !== "all" || libraryFilter !== "all")}
          onClearFilters={() => {
            setSearch("");
            setStatusFilter("all");
            setLibraryFilter("all");
            setPage(1);
          }}
          resultCount={filteredMissions.length}
          totalCount={missions.length}
        >
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
          <select
            value={libraryFilter}
            onChange={(e) => {
              setLibraryFilter(e.target.value);
              setPage(1);
            }}
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            <option value="all">All Library</option>
            <option value="approved">Approved</option>
            <option value="featured">Featured</option>
            <option value="submitted">Submitted</option>
            <option value="private">Private</option>
            <option value="rejected">Rejected</option>
          </select>
        </TableToolbar>

        <div className="w-full overflow-x-auto">
          <table className="w-full table-fixed text-left text-[13px]">
            <thead className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="w-[34%] px-4 py-3">Mission</th>
                <th className="w-[14%] px-3 py-3">Publication</th>
                <th className="w-[14%] px-3 py-3">Library</th>
                <th className="w-[14%] px-3 py-3">Details</th>
                <th className="w-[24%] px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pagedMissions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-xs text-slate-500">
                    {missions.length === 0
                      ? "No missions yet. Open the Mission Builder to create your first mission."
                      : "No missions match your search or filter."}
                  </td>
                </tr>
              ) : (
                pagedMissions.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <span className="block truncate font-bold text-[#0F1F38]">{m.title}</span>
                      <span className="block truncate text-xs text-slate-500">
                        Grades {m.grade_min === 0 ? "K" : m.grade_min}–{m.grade_max}
                        {m.description ? ` · ${m.description}` : ""}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <Badge tone={statusTone(m.status)}>{m.status}</Badge>
                    </td>
                    <td className="px-3 py-3">
                      <Badge tone={statusTone(m.sharing_status)}>{m.sharing_status || "private"}</Badge>
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-600">
                      <span className="font-semibold text-[#0F1F38]">v{m.current_version ?? 1}</span>
                      {" · "}
                      <span>{m.estimated_minutes ?? 12} min</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/admin/missions?id=${m.id}`}
                          className="inline-flex h-7 items-center rounded-lg border border-blue-200 bg-blue-50 px-2.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
                        >
                          Edit
                        </Link>
                        {m.sharing_status === "approved" && m.status !== "published" && (
                          <form action={publishMission}>
                            <input type="hidden" name="missionId" value={m.id} />
                            <SubmitButton className="h-7 rounded-lg bg-[#0F2440] px-2.5 text-xs font-semibold text-white hover:bg-slate-800">
                              Publish
                            </SubmitButton>
                          </form>
                        )}
                        {m.status === "published" &&
                          (m.sharing_status === "approved" || m.sharing_status === "featured") && (
                            <QrExportButton
                              compact
                              type="mission"
                              target={{
                                id: m.id,
                                label: m.title,
                                subtitle: `Grades ${m.grade_min === 0 ? "K" : m.grade_min}–${m.grade_max} · Mission v${m.current_version}`,
                              }}
                            />
                          )}
                      </div>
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
          totalItems={filteredMissions.length}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </div>
    </main>
  );
}
