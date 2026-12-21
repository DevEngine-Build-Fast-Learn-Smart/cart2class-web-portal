"use client";

import { useState } from "react";
import { CheckCircle2, Mic } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SubmitButton } from "@/components/ui/button";
import { AudioPlayer } from "@/components/ui/audio-player";
import { TableToolbar, TablePagination } from "@/components/ui/table-controls";
import { reviewRecording } from "./workflow-actions";

export type TeacherRecordingItem = {
  id: string;
  student_name: string;
  review_status: string;
  reviewer_feedback: string | null;
  recorded_at: string | null;
  playback_url: string;
};

function formatDate(value: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(value));
}

export function TeacherRecordingsClientView({
  recordings,
}: {
  recordings: TeacherRecordingItem[];
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(6);

  const q = search.trim().toLowerCase();
  const filtered = recordings.filter((rec) => {
    if (statusFilter === "pending" && rec.review_status !== "pending") return false;
    if (statusFilter === "reviewed" && rec.review_status !== "reviewed") return false;
    if (statusFilter === "retry_requested" && rec.review_status !== "retry_requested") return false;
    if (!q) return true;
    return (
      rec.student_name.toLowerCase().includes(q) ||
      (rec.reviewer_feedback ?? "").toLowerCase().includes(q)
    );
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const counts = {
    pending: recordings.filter((r) => r.review_status === "pending").length,
    reviewed: recordings.filter((r) => r.review_status === "reviewed").length,
    retry: recordings.filter((r) => r.review_status === "retry_requested").length,
  };

  return (
    <main className="page-shell space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Teacher portal</p>
          <h1 className="mt-1 text-[1.75rem] font-bold tracking-tight text-[#0F1F38]">Reading Reviews</h1>
          <p className="mt-1 text-sm text-slate-500">Listen to student reading recordings and leave feedback.</p>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-amber-700">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            {counts.pending} pending
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            {counts.reviewed} approved
          </span>
          {counts.retry > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-rose-700">
              <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
              {counts.retry} retry
            </span>
          )}
        </div>
      </div>

      <section className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-sm">
        <TableToolbar
          search={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          searchPlaceholder="Search student or feedback..."
          hasActiveFilters={Boolean(search || statusFilter !== "all")}
          onClearFilters={() => {
            setSearch("");
            setStatusFilter("all");
            setPage(1);
          }}
          resultCount={filtered.length}
          totalCount={recordings.length}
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
            <option value="pending">Pending</option>
            <option value="reviewed">Approved</option>
            <option value="retry_requested">Needs Retry</option>
          </select>
        </TableToolbar>

        {paged.length > 0 ? (
          <div className="grid gap-3 p-4 md:grid-cols-2 2xl:grid-cols-3">
            {paged.map((recording) => {
              const status = recording.review_status;
              const approved = status === "reviewed";
              const initials = recording.student_name
                .split(/\s+/)
                .filter(Boolean)
                .slice(0, 2)
                .map((w) => w[0]?.toUpperCase())
                .join("");
              return (
                <article
                  key={recording.id}
                  className="flex flex-col gap-2.5 rounded-xl border border-slate-200/90 bg-white p-3.5 transition hover:border-slate-300"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-[11px] font-bold text-blue-700">
                      {initials || <Mic className="h-3.5 w-3.5" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate text-sm font-semibold text-[#0F1F38]">{recording.student_name}</h2>
                      <p className="text-[11px] text-slate-500">{formatDate(recording.recorded_at)}</p>
                    </div>
                    <Badge tone={approved ? "green" : status === "retry_requested" ? "red" : "amber"}>
                      {approved ? "Approved" : status === "retry_requested" ? "Needs Retry" : "Pending"}
                    </Badge>
                  </div>

                  <AudioPlayer src={recording.playback_url} compact />

                  <form action={reviewRecording} className="flex flex-col gap-2">
                    <input type="hidden" name="recordingId" value={recording.id} />
                    <textarea
                      name="feedback"
                      defaultValue={recording.reviewer_feedback ?? ""}
                      rows={1}
                      placeholder="Add feedback or retry guidance…"
                      className="min-h-[34px] w-full resize-y rounded-lg border border-slate-200 bg-slate-50/60 px-2.5 py-2 text-xs text-ink placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
                    />
                    <div className="flex items-center justify-end gap-1.5">
                      <SubmitButton
                        name="decision"
                        value="retry"
                        className="h-7 rounded-md border border-rose-200 bg-white px-2.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-50"
                      >
                        Mark Wrong / Retry
                      </SubmitButton>
                      {approved ? (
                        <button
                          type="button"
                          disabled
                          aria-disabled="true"
                          title="Already approved and shared with the parent"
                          className="inline-flex h-7 cursor-not-allowed items-center gap-1 rounded-md border border-slate-200 bg-slate-100 px-2.5 text-[11px] font-semibold text-slate-400"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          Approved & Shared
                        </button>
                      ) : (
                        <SubmitButton
                          name="decision"
                          value="approved"
                          className="h-7 rounded-md bg-emerald-600 px-2.5 text-[11px] font-semibold text-white hover:bg-emerald-700"
                        >
                          Approve & Share
                        </SubmitButton>
                      )}
                    </div>
                  </form>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="p-10 text-center">
            <Mic className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-xs font-semibold text-slate-500">
              {recordings.length === 0 ? "No recordings to review." : "No recordings match your filter."}
            </p>
          </div>
        )}

        <TablePagination
          page={safePage}
          pageSize={pageSize}
          totalItems={filtered.length}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          pageSizeOptions={[6, 12, 24]}
          itemLabel="Per page"
        />
      </section>
    </main>
  );
}
