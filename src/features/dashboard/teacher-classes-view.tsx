"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { Plus, Trophy, CheckCircle2, RotateCcw, AlertTriangle, Loader2, X, School } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TableToolbar, TablePagination } from "@/components/ui/table-controls";
import { BulkQrSheetButton } from "@/components/shared/code-export";
import { assignMissionToClass, resetClassroomLeaderboard } from "./mission-builder-actions";

type Row = Record<string, any>;

function formatGrade(grade: number | string | null | undefined) {
  return Number(grade) === 0 ? "Grade K" : `Grade ${grade ?? "—"}`;
}

export function TeacherClassesView({
  classes,
  students,
  missions,
  stores,
  assignments,
  rewardGoals
}: {
  classes: Row[];
  students: Row[];
  missions: Row[];
  stores: Row[];
  assignments: Row[];
  rewardGoals: Row[];
}) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [classList, setClassList] = useState<Row[]>(classes);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedClass, setSelectedClass] = useState<string>(classes[0]?.id || "");
  const [notification, setNotification] = useState<string | null>(null);
  const [confirmResetClass, setConfirmResetClass] = useState<{ id: string; name: string } | null>(null);
  const [isResetting, setIsResetting] = useState(false);

  const [search, setSearch] = useState("");
  const [gradeFilter, setGradeFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(6);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setClassList(classes);
  }, [classes]);

  const q = search.trim().toLowerCase();
  const filteredClasses = classList.filter((c) => {
    if (gradeFilter !== "all" && String(c.grade_level) !== gradeFilter) return false;
    if (!q) return true;
    const classMission = assignments.find((a) => a.class_id === c.id)?.mission?.title ?? "";
    const rewardTitle = rewardGoals.find((rg) => rg.class_id === c.id)?.title ?? c.reward_title ?? "";
    return (
      String(c.name ?? "").toLowerCase().includes(q) ||
      String(c.school_year ?? "").toLowerCase().includes(q) ||
      String(classMission).toLowerCase().includes(q) ||
      String(rewardTitle).toLowerCase().includes(q)
    );
  });

  const totalPages = Math.max(1, Math.ceil(filteredClasses.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedClasses = filteredClasses.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <main className="page-shell space-y-5">
      {/* Compact Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4">
        <div>
          <p className="eyebrow">Teacher portal</p>
          <h1 className="mt-0.5 text-2xl font-black tracking-tight text-navy">Classes</h1>
          <p className="mt-0.5 text-sm text-muted">
            Manage classroom rosters, mission assignments, and star goals.
          </p>
        </div>
        <Button
          onClick={() => setShowAssignModal(!showAssignModal)}
          className="h-9 bg-[#0F2440] px-3.5 text-xs font-semibold text-white hover:bg-slate-800"
        >
          <Plus className="mr-1.5 h-3.5 w-3.5" /> Assign Mission
        </Button>
      </div>

      {notification && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-xs font-semibold text-teal-800">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-600" />
            {notification}
          </span>
          <button type="button" onClick={() => setNotification(null)} className="text-slate-400 hover:text-slate-700">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Assign Mission Form */}
      {showAssignModal && (
        <form
          action={async (fd) => {
            const res = await assignMissionToClass(fd);
            if (res?.error) alert(res.error);
            else {
              setShowAssignModal(false);
              setNotification("Mission assigned to classroom.");
            }
          }}
          className="rounded-xl border border-blue-200 bg-blue-50/30 p-5 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-200/80 pb-3">
            <h2 className="text-sm font-bold text-navy">Assign Mission to Class</h2>
            <button
              type="button"
              onClick={() => setShowAssignModal(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-white hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-xs font-semibold text-slate-700">
              Mission
              <select required name="missionId" className="mt-1 block h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-normal">
                <option value="">Select published mission...</option>
                {missions.filter((m) => m.status === "published" || m.sharing_status === "approved").map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title} ({formatGrade(m.grade_min)}–{m.grade_max})
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Classroom
              <select
                required
                name="classId"
                defaultValue={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="mt-1 block h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-normal"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({formatGrade(c.grade_level)})
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Partner Store
              <select name="storeId" className="mt-1 block h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-normal">
                <option value="">Select store...</option>
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Opens At
              <input
                type="datetime-local"
                name="opensAt"
                defaultValue={new Date().toISOString().slice(0, 16)}
                className="mt-1 block h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-normal"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Expires At
              <input
                type="datetime-local"
                name="expiresAt"
                defaultValue={new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 16)}
                className="mt-1 block h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-normal"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-200/80 pt-3">
            <Button type="button" variant="secondary" onClick={() => setShowAssignModal(false)} className="h-8 px-3 text-xs">
              Cancel
            </Button>
            <Button type="submit" className="h-8 bg-navy px-3.5 text-xs font-semibold text-white">
              Assign Mission
            </Button>
          </div>
        </form>
      )}

      {/* Searchable, Paginated Classroom Cards Container */}
      <section className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
        <TableToolbar
          search={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          searchPlaceholder="Search class, mission, reward..."
          hasActiveFilters={Boolean(search || gradeFilter !== "all")}
          onClearFilters={() => {
            setSearch("");
            setGradeFilter("all");
            setPage(1);
          }}
          resultCount={filteredClasses.length}
          totalCount={classList.length}
        >
          <select
            value={gradeFilter}
            onChange={(e) => {
              setGradeFilter(e.target.value);
              setPage(1);
            }}
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            <option value="all">All Grades</option>
            <option value="0">Grade K</option>
            <option value="1">Grade 1</option>
            <option value="2">Grade 2</option>
          </select>
        </TableToolbar>

        {pagedClasses.length > 0 ? (
          <div className="grid gap-4 p-4 md:grid-cols-2 xl:grid-cols-3">
            {pagedClasses.map((c) => {
              const classStudents = students.filter((s) => s.class_id === c.id);
              const activeAssignment = assignments.find((a) => a.class_id === c.id);
              const classReward = rewardGoals.find((rg) => rg.class_id === c.id);
              const currentStars = Math.max(Number(classReward?.current_stars ?? 0), Number(c.confirmed_stars ?? 0));
              const targetStars = Number(classReward?.target_stars ?? c.target_stars ?? 100);
              const pct = Math.min(100, Math.round((currentStars / Math.max(targetStars, 1)) * 100));

              return (
                <article
                  key={c.id}
                  className="flex flex-col justify-between gap-3.5 rounded-xl border border-slate-200/90 bg-[#FAFBFD] p-4 transition hover:border-slate-300"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Badge tone="purple">{formatGrade(c.grade_level)}</Badge>
                        <h2 className="mt-1.5 truncate text-base font-bold text-[#0F1F38]">{c.name}</h2>
                        <p className="text-xs text-slate-500">
                          {c.school_year} · {classStudents.length} {classStudents.length === 1 ? "student" : "students"}
                        </p>
                      </div>
                      <BulkQrSheetButton
                        type="student"
                        label="QR Sheet"
                        targets={classStudents.map((st) => ({
                          id: st.id,
                          label: `${st.first_name} ${st.last_initial ?? ""}`.trim(),
                          subtitle: `${c.name} · ${formatGrade(st.grade_level)}`
                        }))}
                      />
                    </div>

                    {/* Reward Progress */}
                    <div className="rounded-lg border border-slate-200/80 bg-white p-3 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="flex items-center gap-1.5 truncate font-semibold text-slate-700">
                          <Trophy className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                          <span className="truncate">{classReward?.title || c.reward_title || "Class Reward"}</span>
                        </span>
                        <span className="shrink-0 font-bold text-[#0F1F38]">
                          {currentStars}/{targetStars} ★
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                        <div className="h-1.5 rounded-full bg-brand transition-all" style={{ width: `${pct}%` }} />
                      </div>
                    </div>

                    {/* Active Mission */}
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-500">Mission:</span>
                      {activeAssignment ? (
                        <span className="truncate font-semibold text-brand">
                          {activeAssignment.mission?.title || "Active Mission"}
                        </span>
                      ) : (
                        <span className="text-slate-400">None assigned</span>
                      )}
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="flex items-center justify-between border-t border-slate-200/80 pt-2.5">
                    <span className="text-[11px] font-medium text-slate-500">Leaderboard</span>
                    <button
                      type="button"
                      onClick={() => setConfirmResetClass({ id: c.id, name: c.name })}
                      className="inline-flex h-7 items-center gap-1 rounded-md border border-rose-200 bg-white px-2 text-[11px] font-semibold text-rose-700 transition hover:bg-rose-50"
                    >
                      <RotateCcw className="h-3 w-3" /> Reset
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="p-10 text-center">
            <School className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-xs font-semibold text-slate-500">
              {classList.length === 0 ? "No assigned classes yet." : "No classes match your filter."}
            </p>
          </div>
        )}

        <TablePagination
          page={safePage}
          pageSize={pageSize}
          totalItems={filteredClasses.length}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          pageSizeOptions={[6, 12, 24]}
          itemLabel="Per page"
        />
      </section>

      {/* Confirmation Modal */}
      {mounted && confirmResetClass && createPortal(
        <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-rose-100 text-rose-600">
                <AlertTriangle className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-base font-bold text-navy">Reset Leaderboard?</h3>
                <p className="text-xs text-muted">{confirmResetClass.name}</p>
              </div>
            </div>

            <p className="text-xs leading-5 text-slate-600">
              Resets mission attempts, star counts, and reward progress for{" "}
              <strong className="text-navy">{confirmResetClass.name}</strong> to 0. Student accounts and QR cards remain unchanged.
            </p>

            <div className="flex justify-end gap-2 border-t pt-3">
              <Button type="button" variant="secondary" disabled={isResetting} onClick={() => setConfirmResetClass(null)} className="h-8 px-3 text-xs">
                Cancel
              </Button>
              <Button
                type="button"
                disabled={isResetting}
                onClick={async () => {
                  setIsResetting(true);
                  try {
                    const res = await resetClassroomLeaderboard(confirmResetClass.id);
                    if (res?.error) {
                      alert(res.error);
                    } else {
                      setClassList((prev) =>
                        prev.map((item) =>
                          item.id === confirmResetClass.id ? { ...item, confirmed_stars: 0 } : item
                        )
                      );
                      setNotification(`Leaderboard reset for ${confirmResetClass.name}.`);
                      setConfirmResetClass(null);
                      router.refresh();
                    }
                  } catch (err: any) {
                    alert(err.message || "Failed to reset leaderboard.");
                  } finally {
                    setIsResetting(false);
                  }
                }}
                className="h-8 bg-rose-600 px-3.5 text-xs font-semibold text-white hover:bg-rose-700"
              >
                {isResetting ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
                Reset
              </Button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </main>
  );
}
