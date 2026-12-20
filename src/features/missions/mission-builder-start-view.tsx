"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpenCheck, ClipboardPlus, PencilLine } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { TableToolbar, TablePagination } from "@/components/ui/table-controls";
import { CreateMissionModal } from "./create-mission-modal";

type Row = Record<string, any>;

export function MissionBuilderStartView({
  role,
  missions,
  stores,
  classes,
  students
}: {
  role: "admin" | "teacher";
  missions: Row[];
  stores: Row[];
  classes: Row[];
  students: Row[];
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const roleLabel = role === "admin" ? "A.L.M.A. administrator" : "Teacher";
  const libraryHref = `/${role}/library`;

  const q = search.trim().toLowerCase();
  const filteredMissions = missions.filter((m) => {
    if (statusFilter !== "all" && (m.status ?? "draft") !== statusFilter) return false;
    if (!q) return true;
    return (
      String(m.title ?? "").toLowerCase().includes(q) ||
      `mission ${m.mission_number ?? ""}`.includes(q)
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
          <p className="eyebrow">{roleLabel}</p>
          <h1 className="mt-0.5 text-2xl font-black tracking-tight text-navy">Mission Builder</h1>
          <p className="mt-0.5 text-sm text-muted">
            Start a new learning mission or reopen an existing draft to edit its stages.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={libraryHref}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <BookOpenCheck className="h-3.5 w-3.5 text-slate-500" /> Mission Library
          </Link>
          <CreateMissionModal
            role={role}
            stores={stores}
            classes={classes}
            students={students}
            triggerText="Create New Mission"
            triggerClassName="h-9 rounded-lg bg-[#0F2440] px-3.5 text-xs font-semibold text-white hover:bg-slate-800"
          />
        </div>
      </div>

      {/* Slim 3-Step Strip */}
      <section className="grid gap-3 md:grid-cols-3">
        <div className="flex items-center gap-3 rounded-xl border border-slate-200/90 bg-white px-4 py-3 shadow-2xs">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-blue-50 text-brand">
            <ClipboardPlus className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#0F1F38]">1. Create draft</p>
            <p className="truncate text-[11px] text-slate-500">Title, grades, store &amp; schedule</p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-slate-200/90 bg-white px-4 py-3 shadow-2xs">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-violet-50 text-violet-700">
            <PencilLine className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#0F1F38]">2. Build 4 stages</p>
            <p className="truncate text-[11px] text-slate-500">Phonics, barcodes, reading &amp; math</p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-slate-200/90 bg-white px-4 py-3 shadow-2xs">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-700">
            <BookOpenCheck className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#0F1F38]">3. Preview &amp; publish</p>
            <p className="truncate text-[11px] text-slate-500">Test learner flow &amp; go live</p>
          </div>
        </div>
      </section>

      {/* Searchable, Paginated Existing Missions */}
      <section className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
        <TableToolbar
          search={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          searchPlaceholder="Search existing missions..."
          hasActiveFilters={Boolean(search || statusFilter !== "all")}
          onClearFilters={() => {
            setSearch("");
            setStatusFilter("all");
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
        </TableToolbar>

        {pagedMissions.length > 0 ? (
          <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
            {pagedMissions.map((mission) => (
              <Link
                key={mission.id}
                href={`/${role}/missions?id=${mission.id}`}
                className="group rounded-xl border border-slate-200/90 bg-[#FAFBFD] p-3.5 transition hover:border-blue-300 hover:bg-blue-50/30"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-brand">
                      Mission #{mission.mission_number ?? "—"}
                    </p>
                    <h3 className="mt-0.5 truncate text-sm font-bold text-[#0F1F38]">{mission.title}</h3>
                  </div>
                  <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-blue-600" />
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  <Badge tone="auto">{mission.status ?? "draft"}</Badge>
                  <Badge tone="auto">{mission.sharing_status ?? "private"}</Badge>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="p-10 text-center">
            <ClipboardPlus className="mx-auto h-8 w-8 text-slate-300" />
            <h3 className="mt-2.5 text-sm font-bold text-navy">
              {missions.length === 0 ? "No missions yet" : "No matching missions"}
            </h3>
            <p className="mt-1 text-xs text-muted">
              {missions.length === 0
                ? "Create your first mission to begin building its learning stages."
                : "Try a different search term or status filter."}
            </p>
          </div>
        )}

        <TablePagination
          page={safePage}
          pageSize={pageSize}
          totalItems={filteredMissions.length}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </section>
    </main>
  );
}
