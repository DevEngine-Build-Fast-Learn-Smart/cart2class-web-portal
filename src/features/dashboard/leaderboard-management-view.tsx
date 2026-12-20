"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw, Search, Star, Trophy, Users, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EntityAvatar } from "@/components/shared/entity-avatar";
import { ToastAlert, ConfirmDeleteModal } from "@/components/ui/dialog-alert";

type Row = Record<string, any>;

export function LeaderboardManagementView({
  role,
  classes,
  students,
  missions,
  assignments,
  attempts,
  rewardGoals,
}: {
  role: "admin" | "teacher";
  classes: Row[];
  students: Row[];
  missions: Row[];
  assignments: Row[];
  attempts: Row[];
  rewardGoals: Row[];
}) {
  const router = useRouter();
  const [selectedClassId, setSelectedClassId] = useState<string>("all");
  const [selectedMissionId, setSelectedMissionId] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [confirmReset, setConfirmReset] = useState<{ mode: "class" | "all"; classId?: string; label: string } | null>(null);
  const [toast, setToast] = useState<{ type: "success" | "error"; title: string; message: string } | null>(null);

  const showToast = (message: string, type: "success" | "error" = "success", title?: string) => {
    setToast({ type, title: title || (type === "success" ? "Success" : "Error"), message });
    setTimeout(() => setToast(null), 3500);
  };

  const classById = useMemo(() => new Map(classes.map((c) => [c.id, c])), [classes]);
  const assignmentMissionById = useMemo(
    () => new Map(assignments.map((a) => [a.id, a.mission_id])),
    [assignments]
  );

  const filteredAttempts = useMemo(() => {
    return attempts.filter((att) => {
      if (selectedMissionId !== "all") {
        const mid = att.mission_id || assignmentMissionById.get(att.assignment_id);
        if (mid !== selectedMissionId) return false;
      }
      return true;
    });
  }, [attempts, selectedMissionId, assignmentMissionById]);

  const ranked = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = students
      .filter((st) => {
        if (selectedClassId !== "all" && st.class_id !== selectedClassId) return false;
        const clsName = classById.get(st.class_id)?.name || "";
        const fullName = `${st.first_name} ${st.last_initial ?? ""}`.trim();
        if (q && !fullName.toLowerCase().includes(q) && !clsName.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .map((st) => {
        const stuAttempts = filteredAttempts.filter((a) => a.student_id === st.id);
        const completed = stuAttempts.filter((a) => a.status === "completed");
        const stars = completed.reduce((sum, a) => sum + Number(a.stars_earned || 0), 0);
        const latestAt = stuAttempts
          .map((a) => a.completed_at || a.started_at)
          .filter(Boolean)
          .sort()
          .pop() || null;

        return {
          id: st.id,
          name: `${st.first_name} ${st.last_initial ?? ""}`.trim(),
          avatarUrl: st.avatar_url || null,
          classId: st.class_id,
          className: classById.get(st.class_id)?.name || "Unassigned",
          completedCount: completed.length,
          stars,
          latestAt,
        };
      })
      .sort((a, b) => b.stars - a.stars || b.completedCount - a.completedCount || a.name.localeCompare(b.name));

    return list;
  }, [students, selectedClassId, search, classById, filteredAttempts]);

  const totalStars = ranked.reduce((sum, r) => sum + r.stars, 0);
  const totalCompletions = ranked.reduce((sum, r) => sum + r.completedCount, 0);
  const activeGoal = useMemo(() => {
    if (selectedClassId !== "all") {
      return rewardGoals.find((g) => g.class_id === selectedClassId) || null;
    }
    return rewardGoals[0] || null;
  }, [rewardGoals, selectedClassId]);

  const handleConfirmReset = async () => {
    if (!confirmReset) return;
    const res = await fetch("/api/leaderboard/reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        confirmReset.mode === "all"
          ? { resetAll: true }
          : { classId: confirmReset.classId }
      ),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data?.error || "Could not reset leaderboard.", "error");
    } else {
      showToast(`Leaderboard reset for ${confirmReset.label}.`, "success", "Leaderboard Reset");
      router.refresh();
    }
    setConfirmReset(null);
  };

  return (
    <main className="page-shell space-y-5">
      {toast && (
        <ToastAlert
          type={toast.type}
          title={toast.title}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-[#0F1F38]">
            {role === "admin" ? "Leaderboard Management" : "Class & Mission Leaderboard"}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {role === "admin"
              ? "View rankings across all schools, classes, and missions, or reset leaderboard progress."
              : "Track star rankings and mission completions for your assigned classrooms."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedClassId !== "all" && (
            <Button
              type="button"
              variant="secondary"
              onClick={() =>
                setConfirmReset({
                  mode: "class",
                  classId: selectedClassId,
                  label: classById.get(selectedClassId)?.name || "Selected Class",
                })
              }
              className="h-8 px-3 text-xs font-semibold border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
            >
              <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Reset Class
            </Button>
          )}
          {role === "admin" && (
            <Button
              type="button"
              variant="danger"
              onClick={() =>
                setConfirmReset({
                  mode: "all",
                  label: "All Classes & Students",
                })
              }
              className="h-8 px-3 text-xs font-semibold"
            >
              <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Reset All
            </Button>
          )}
        </div>
      </div>

      {/* Compact Stats */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Stars</p>
            <p className="mt-1 text-2xl font-extrabold text-[#0F1F38]">{totalStars}</p>
          </div>
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-amber-50 text-amber-600">
            <Star className="h-4 w-4" />
          </span>
        </div>
        <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Completions</p>
            <p className="mt-1 text-2xl font-extrabold text-[#0F1F38]">{totalCompletions}</p>
          </div>
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-4 w-4" />
          </span>
        </div>
        <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Ranked Learners</p>
            <p className="mt-1 text-2xl font-extrabold text-[#0F1F38]">{ranked.length}</p>
          </div>
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-50 text-blue-600">
            <Users className="h-4 w-4" />
          </span>
        </div>
      </div>

      {/* Classroom Goal Bar (if selected or present) */}
      {activeGoal && (
        <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-bold text-[#0F1F38]">
              <Trophy className="h-4 w-4 text-amber-500" />
              <span>{activeGoal.title || "Classroom Star Goal"}</span>
            </div>
            <span className="font-bold text-amber-700">
              {activeGoal.current_stars ?? 0} / {activeGoal.target_stars ?? 100} ★
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-amber-500 transition-all"
              style={{
                width: `${Math.min(
                  100,
                  Math.round(((activeGoal.current_stars ?? 0) / Math.max(1, activeGoal.target_stars ?? 100)) * 100)
                )}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student or class..."
            className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs text-[#0F1F38] focus:border-brand focus:outline-none"
          />
        </div>

        <select
          value={selectedClassId}
          onChange={(e) => setSelectedClassId(e.target.value)}
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-[#0F1F38]"
        >
          <option value="all">All Classes ({classes.length})</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={selectedMissionId}
          onChange={(e) => setSelectedMissionId(e.target.value)}
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-[#0F1F38]"
        >
          <option value="all">All Missions ({missions.length})</option>
          {missions.map((m) => (
            <option key={m.id} value={m.id}>
              {m.title}
            </option>
          ))}
        </select>
      </div>

      {/* Top 3 Podium */}
      {ranked.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-3">
          {ranked.slice(0, 3).map((item, idx) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-2xs"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-extrabold ${
                    idx === 0
                      ? "bg-amber-100 text-amber-800"
                      : idx === 1
                        ? "bg-slate-200 text-slate-700"
                        : "bg-orange-100 text-orange-800"
                  }`}
                >
                  #{idx + 1}
                </span>
                <EntityAvatar src={item.avatarUrl} alt={item.name} kind="student" size="sm" shape="circle" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[#0F1F38]">{item.name}</p>
                  <p className="truncate text-[11px] text-slate-500">{item.className}</p>
                </div>
              </div>
              <span className="shrink-0 rounded-lg bg-amber-50 px-2 py-1 text-xs font-extrabold text-amber-700">
                {item.stars} ★
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Ranked Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200/80 bg-[#FAFBFD] text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3 w-16">Rank</th>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Class</th>
                <th className="px-4 py-3 text-center">Missions</th>
                <th className="px-4 py-3 text-right">Stars</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ranked.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                    No students found for this filter.
                  </td>
                </tr>
              ) : (
                ranked.map((row, idx) => (
                  <tr key={row.id} className="hover:bg-slate-50/70 transition">
                    <td className="px-4 py-3 font-extrabold text-slate-600">#{idx + 1}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <EntityAvatar src={row.avatarUrl} alt={row.name} kind="student" size="sm" shape="circle" />
                        <span className="font-bold text-[#0F1F38]">{row.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{row.className}</td>
                    <td className="px-4 py-3 text-center font-semibold text-[#0F1F38]">{row.completedCount}</td>
                    <td className="px-4 py-3 text-right font-extrabold text-amber-600">{row.stars} ★</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDeleteModal
        isOpen={!!confirmReset}
        title="Reset Leaderboard"
        targetLabel={confirmReset?.label}
        message="This will reset mission completions, runs, and earned classroom stars to 0 for the selected scope. Student accounts and missions will not be deleted."
        confirmButtonText="Yes, Reset Leaderboard"
        onConfirm={handleConfirmReset}
        onCancel={() => setConfirmReset(null)}
      />
    </main>
  );
}
