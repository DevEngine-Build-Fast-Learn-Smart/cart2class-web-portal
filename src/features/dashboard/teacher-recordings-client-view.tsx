"use client";

import { useState } from "react";
import { Mic } from "lucide-react";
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

  return (
    <main className="page-shell space-y-5">
      {/* Compact Header */}
      <div className="border-b border-slate-200/80 pb-4">
        <p className="eyebrow">Teacher portal</p>
        <h1 className="mt-0.5 text-2xl font-black tracking-tight text-navy">Reading Reviews</h1>
        <p className="mt-0.5 text-sm text-muted">
          Listen to student reading recordings and leave feedback.
        </p>
      </div>

      <section className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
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
          <div className="grid gap-4 p-4 lg:grid-cols-2">
            {paged.map((recording) => (
              <article
                key={recording.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/90 bg-[#FAFBFD] p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-bold text-[#0F1F38]">{recording.student_name}</h2>
                    <p className="text-xs text-slate-500">{formatDate(recording.recorded_at)}</p>
                  </div>
                  <Badge
                    tone={
                      recording.review_status === "reviewed"
                        ? "green"
                        : recording.review_status === "retry_requested"
                          ? "red"
                          : "amber"
                    }
                  >
                    {recording.review_status === "reviewed"
                      ? "Approved"
                      : recording.review_status === "retry_requested"
                        ? "Needs Retry"
                        : "Pending"}
                  </Badge>
                </div>

                <AudioPlayer src={recording.playback_url} title="Reading Audio" />

                <form action={reviewRecording} className="space-y-2.5">
                  <input type="hidden" name="recordingId" value={recording.id} />
                  <textarea
                    name="feedback"
                    defaultValue={recording.reviewer_feedback ?? ""}
                    rows={2}
                    placeholder="Add encouraging feedback or retry guidance..."
                    className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs text-ink focus:border-blue-600 focus:outline-none"
                  />
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <SubmitButton
                      name="decision"
                      value="retry"
                      className="h-8 rounded-lg border border-rose-200 bg-rose-50 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      Mark Wrong / Retry
                    </SubmitButton>
                    <SubmitButton
                      name="decision"
                      value="approved"
                      className="h-8 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Approve & Share with Parent
                    </SubmitButton>
                  </div>
                </form>
              </article>
            ))}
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
