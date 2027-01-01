"use client";

import { LearningActivitiesReport } from "@/features/missions/activity-results";
import { EMPTY_ACTIVITY_RESULTS, type ActivityResults } from "@/lib/activity-results";

import { useState } from "react";
import {
  UsersRound,
  Plus,
  CheckCircle2,
  Trophy,
  BookOpen,
  Clock,
  AlertCircle,
  School,
  Sparkles,
  QrCode,
  ChevronRight,
  ArrowLeft,
  Check,
  X,
  Barcode,
  Calculator,
  Mic
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AudioPlayer } from "@/components/ui/audio-player";
import { TableToolbar, TablePagination } from "@/components/ui/table-controls";
import { EntityAvatar } from "@/components/shared/entity-avatar";
import { linkChildWithInviteCode } from "./parent-actions";

type Row = Record<string, any>;

function formatGrade(grade: number | string | null | undefined) {
  return Number(grade) === 0 ? "Grade K" : `Grade ${grade ?? "—"}`;
}

export function ParentPortalView({
  slug,
  students,
  assignments,
  attempts,
  recordings,
  rewardGoals,
  questionAttempts = [],
  activityResults = EMPTY_ACTIVITY_RESULTS
}: {
  slug: "children" | "progress" | "recordings" | "leaderboard";
  students: Row[];
  assignments: Row[];
  attempts: Row[];
  recordings: Row[];
  rewardGoals: Row[];
  questionAttempts?: Row[];
  activityResults?: ActivityResults;
}) {
  const [showLinkForm, setShowLinkForm] = useState(false);
  const [selectedChildId, setSelectedChildId] = useState<string | null>(null);
  const [notification, setNotification] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Mission progress filters & pagination
  const [progressSearch, setProgressSearch] = useState("");
  const [progressStatus, setProgressStatus] = useState<"all" | "completed" | "in_progress">("all");
  const [progressPage, setProgressPage] = useState(1);
  const [progressPageSize, setProgressPageSize] = useState(6);

  // Leaderboard search & pagination
  const [rosterSearch, setRosterSearch] = useState("");
  const [rosterPage, setRosterPage] = useState(1);
  const [rosterPageSize, setRosterPageSize] = useState(10);

  // Recordings search, filters & pagination
  const [recSearch, setRecSearch] = useState("");
  const [recChildFilter, setRecChildFilter] = useState("all");
  const [recStatusFilter, setRecStatusFilter] = useState("all");
  const [recPage, setRecPage] = useState(1);
  const [recPageSize, setRecPageSize] = useState(6);

  const selectedChild = students.find((s) => s.id === selectedChildId);

  const showToast = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 4500);
  };

  /* ========================================================================= */
  /* TAB: MY CHILDREN & CHILD PROFILE                                          */
  /* ========================================================================= */
  if (slug === "children") {
    if (selectedChild) {
      const childAttempts = attempts.filter((a) => a.student_id === selectedChild.id);
      const childRecordings = recordings.filter((r) => r.student_id === selectedChild.id);
      const childQuestionAttempts = questionAttempts.filter((q) => q.student_id === selectedChild.id);
      const totalStars = childAttempts.reduce((acc, a) => acc + (a.stars_earned || 0), 0);
      const completedCount = childAttempts.filter((a) => a.status === "completed").length;
      const classReward = rewardGoals.find((rg) => rg.class_id === selectedChild.class_id);
      const rewardPct = classReward
        ? Math.min(100, Math.round(((classReward.current_stars || 0) / Math.max(classReward.target_stars || 100, 1)) * 100))
        : 0;

      return (
        <main className="page-shell space-y-5">
          <button
            type="button"
            onClick={() => setSelectedChildId(null)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition hover:text-navy"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to My Children
          </button>

          {/* Compact Child Header Card */}
          <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <EntityAvatar
                  src={selectedChild.avatar_url}
                  alt={selectedChild.first_name}
                  kind="student"
                  size="lg"
                  shape="rounded"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-xl font-black text-[#0F1F38]">
                      {selectedChild.first_name} {selectedChild.last_initial ?? ""}
                    </h1>
                    <Badge tone="blue">{formatGrade(selectedChild.grade_level)}</Badge>
                  </div>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                    <School className="h-3.5 w-3.5 text-slate-400" />
                    <span>{selectedChild.school_name || "School"}</span>
                    <span>·</span>
                    <span>{selectedChild.class_name || "Class"}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 px-4 py-2 text-center">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700">Stars</p>
                  <p className="text-lg font-black text-amber-800">{totalStars} ★</p>
                </div>
                <div className="rounded-xl border border-slate-200/80 bg-[#FAFBFD] px-4 py-2 text-center">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Missions</p>
                  <p className="text-lg font-black text-[#0F1F38]">{completedCount}</p>
                </div>
              </div>
            </div>

            {(selectedChild.card_code || selectedChild.parent_invite_code) && (
              <div className="flex flex-wrap gap-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
                {selectedChild.card_code && (
                  <span className="inline-flex items-center gap-1.5">
                    <QrCode className="h-3.5 w-3.5 text-slate-400" />
                    Card: <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-semibold text-[#0F1F38]">{selectedChild.card_code}</code>
                  </span>
                )}
                {selectedChild.parent_invite_code && (
                  <span className="inline-flex items-center gap-1.5">
                    Invite Code: <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-semibold text-brand">{selectedChild.parent_invite_code}</code>
                  </span>
                )}
              </div>
            )}

            {classReward && (
              <div className="rounded-lg border border-slate-200/80 bg-[#FAFBFD] p-3 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-semibold text-[#0F1F38]">
                    <Trophy className="h-3.5 w-3.5 text-amber-500" /> {classReward.title}
                  </span>
                  <span className="font-bold text-brand">
                    {classReward.current_stars} / {classReward.target_stars} ★ ({rewardPct}%)
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div className="h-1.5 rounded-full bg-brand transition-all" style={{ width: `${rewardPct}%` }} />
                </div>
              </div>
            )}
          </div>

          {/* 4-Stage Summary Strip */}
          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { step: "Stage 1", title: "Sounds & Phonics", icon: Sparkles, color: "text-blue-600", badge: completedCount > 0 ? "Completed" : "Ready", tone: completedCount > 0 ? "green" as const : "slate" as const },
              { step: "Stage 2", title: "Products & Barcodes", icon: Barcode, color: "text-teal-600", badge: completedCount > 0 ? "Scanned" : "Ready", tone: completedCount > 0 ? "green" as const : "slate" as const },
              { step: "Stage 3", title: "Reading Fluency", icon: Mic, color: "text-rose-500", badge: childRecordings.length ? `${childRecordings.length} recorded` : "Pending", tone: childRecordings.length ? "green" as const : "amber" as const },
              { step: "Stage 4", title: "Grocery Math", icon: Calculator, color: "text-purple-600", badge: completedCount > 0 ? "Completed" : "Ready", tone: completedCount > 0 ? "green" as const : "slate" as const },
            ].map((stage) => {
              const Icon = stage.icon;
              return (
                <div key={stage.step} className="rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-2xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{stage.step}</span>
                    <Icon className={`h-4 w-4 ${stage.color}`} />
                  </div>
                  <p className="text-sm font-bold text-[#0F1F38]">{stage.title}</p>
                  <Badge tone={stage.tone}>{stage.badge}</Badge>
                </div>
              );
            })}
          </section>

          {/* Recordings */}
          <section className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h2 className="text-sm font-bold text-[#0F1F38]">Reading Recordings ({childRecordings.length})</h2>
            </div>

            {childRecordings.length > 0 ? (
              <div className="grid gap-3 lg:grid-cols-2">
                {childRecordings.map((rec) => (
                  <div key={rec.id} className="rounded-lg border border-slate-200/80 bg-[#FAFBFD] p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="flex items-center gap-1 font-semibold text-[#0F1F38]">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        {new Date(rec.recorded_at).toLocaleDateString()}
                      </span>
                      <Badge tone={rec.review_status === "reviewed" ? "green" : "amber"}>
                        {rec.review_status === "reviewed" ? "Reviewed" : "Pending"}
                      </Badge>
                    </div>
                    <AudioPlayer src={rec.playback_url || "/sample-reading-recording.wav"} title="Voice Recording" />
                    {rec.reviewer_feedback && (
                      <p className="border-l-2 border-teal-400 pl-2.5 text-xs text-slate-600">
                        {rec.reviewer_feedback}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-6 text-center text-xs text-slate-500">No voice recordings yet.</p>
            )}
          </section>

          {/* Money Matters & Sight Word Market results */}
          {(() => {
            const mine: ActivityResults = {
              budget: activityResults.budget.filter((r) => r.studentId === selectedChild.id),
              sight: activityResults.sight.filter((r) => r.studentId === selectedChild.id),
              words: [],
            };
            return mine.budget.length || mine.sight.length ? (
              <section className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
                <LearningActivitiesReport data={mine} showStudent={false} title="Money & sight word activities" />
              </section>
            ) : null;
          })()}

          {/* Question Activity Log */}
          {childQuestionAttempts.length > 0 && (
            <section className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
              <div className="border-b border-slate-100 px-4 py-3">
                <h2 className="text-sm font-bold text-[#0F1F38]">
                  Recent Question Activity ({childQuestionAttempts.length})
                </h2>
              </div>
              <div className="max-h-[320px] overflow-y-auto">
                <table className="w-full table-fixed text-left text-xs">
                  <thead className="sticky top-0 border-b bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                    <tr>
                      <th className="w-[45%] px-4 py-2.5">Prompt</th>
                      <th className="w-[23%] px-3 py-2.5">Answer</th>
                      <th className="w-[18%] px-3 py-2.5">Result</th>
                      <th className="w-[14%] px-4 py-2.5 text-right">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {childQuestionAttempts.map((q) => (
                      <tr key={q.id} className="hover:bg-slate-50/70">
                        <td className="truncate px-4 py-2.5 font-semibold text-[#0F1F38]">{q.prompt}</td>
                        <td className="truncate px-3 py-2.5 text-slate-600">{q.choice}</td>
                        <td className="px-3 py-2.5">
                          {q.is_correct ? (
                            <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                              <Check className="h-3 w-3" /> Correct
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                              <X className="h-3 w-3" /> Retry
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-right text-slate-400">
                          {new Date(q.created_at).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </main>
      );
    }

    // Default: Children List View
    return (
      <main className="page-shell space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4">
          <div>
            <p className="eyebrow">Parent portal</p>
            <h1 className="mt-0.5 text-2xl font-black tracking-tight text-navy">My Children</h1>
            <p className="mt-0.5 text-sm text-muted">
              Track linked learners, stars earned, and classroom rewards.
            </p>
          </div>
          <Button
            onClick={() => setShowLinkForm(!showLinkForm)}
            className="h-9 bg-[#0F2440] px-3.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" /> Link Child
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

        {errorMsg && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
            <span className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
              {errorMsg}
            </span>
            <button type="button" onClick={() => setErrorMsg(null)} className="text-slate-400 hover:text-slate-700">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Compact Inline Link Child Form */}
        {showLinkForm && (
          <form
            action={async (fd) => {
              setErrorMsg(null);
              setNotification(null);
              const res = await linkChildWithInviteCode(fd);
              if (res?.error) {
                setErrorMsg(res.error);
              } else {
                setShowLinkForm(false);
                showToast(`Linked ${res.studentName || "child"} to your account.`);
              }
            }}
            className="flex flex-wrap items-end gap-3 rounded-xl border border-blue-200 bg-blue-50/30 p-4"
          >
            <label className="min-w-[240px] flex-1 text-xs font-semibold text-slate-700">
              Parent Invite Code
              <input
                required
                name="inviteCode"
                placeholder="e.g. C2C-PAR-MAYA-8492"
                className="mt-1 block h-9 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs font-bold uppercase tracking-wider text-[#0F1F38] focus:border-blue-600 focus:outline-none"
              />
            </label>
            <div className="flex gap-2">
              <Button type="submit" className="h-9 bg-[#0F2440] px-4 text-xs font-semibold text-white hover:bg-slate-800">
                Link Child
              </Button>
              <Button type="button" variant="secondary" onClick={() => setShowLinkForm(false)} className="h-9 px-3 text-xs">
                Cancel
              </Button>
            </div>
          </form>
        )}

        {/* Children Grid */}
        <section className="grid gap-4 md:grid-cols-2">
          {students.length > 0 ? (
            students.map((st) => {
              const studentAttempts = attempts.filter((a) => a.student_id === st.id);
              const completedCount = studentAttempts.filter((a) => a.status === "completed").length;
              const totalStars = studentAttempts.reduce((acc, a) => acc + (a.stars_earned || 0), 0);
              const classReward = rewardGoals.find((rg) => rg.class_id === st.class_id);
              const pct = classReward
                ? Math.min(100, Math.round(((classReward.current_stars || 0) / Math.max(classReward.target_stars || 100, 1)) * 100))
                : 0;

              return (
                <article
                  key={st.id}
                  onClick={() => setSelectedChildId(st.id)}
                  className="flex cursor-pointer flex-col justify-between gap-3.5 rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs transition hover:border-slate-300 hover:shadow-xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <EntityAvatar
                        src={st.avatar_url}
                        alt={`${st.first_name} ${st.last_initial ?? ""}`}
                        kind="student"
                        size="md"
                        shape="rounded"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h2 className="truncate text-base font-bold text-[#0F1F38]">
                            {st.first_name} {st.last_initial ?? ""}
                          </h2>
                          <Badge tone="blue">{formatGrade(st.grade_level)}</Badge>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {st.class_name || "Class"} · {st.school_name || "School"}
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-800 ring-1 ring-amber-200/80">
                      <Trophy className="h-3.5 w-3.5 text-amber-500" /> {totalStars} ★
                    </span>
                  </div>

                  {classReward && (
                    <div className="rounded-lg border border-slate-200/80 bg-[#FAFBFD] p-2.5 space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="truncate font-semibold text-slate-700">{classReward.title}</span>
                        <span className="shrink-0 font-bold text-[#0F1F38]">
                          {classReward.current_stars}/{classReward.target_stars} ★
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                        <div className="h-1.5 rounded-full bg-brand" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                    <span className="text-slate-500">
                      {completedCount} completed {completedCount === 1 ? "mission" : "missions"}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-blue-700">
                      View Profile <ChevronRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </article>
              );
            })
          ) : (
            <div className="col-span-full rounded-xl border border-slate-200 bg-white p-10 text-center">
              <UsersRound className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-2 text-sm font-bold text-navy">No linked children yet</p>
              <p className="mt-1 text-xs text-muted">Click Link Child above and enter your teacher invite code.</p>
            </div>
          )}
        </section>
      </main>
    );
  }

  /* ========================================================================= */
  /* TAB: MISSION PROGRESS                                                     */
  /* ========================================================================= */
  if (slug === "progress") {
    const pq = progressSearch.trim().toLowerCase();
    const filteredAssignments = assignments.filter((asg) => {
      const relatedAttempts = attempts.filter((a) => a.assignment_id === asg.id);
      const completed = relatedAttempts.some((a) => a.status === "completed");
      if (progressStatus === "completed" && !completed) return false;
      if (progressStatus === "in_progress" && completed) return false;
      if (!pq) return true;
      return (
        String(asg.mission?.title ?? "").toLowerCase().includes(pq) ||
        String(asg.class?.name ?? "").toLowerCase().includes(pq)
      );
    });

    const totalPages = Math.max(1, Math.ceil(filteredAssignments.length / progressPageSize));
    const safePage = Math.min(progressPage, totalPages);
    const pagedAssignments = filteredAssignments.slice(
      (safePage - 1) * progressPageSize,
      safePage * progressPageSize
    );

    return (
      <main className="page-shell space-y-5">
        <div className="border-b border-slate-200/80 pb-4">
          <p className="eyebrow">Parent portal</p>
          <h1 className="mt-0.5 text-2xl font-black tracking-tight text-navy">Mission Progress</h1>
          <p className="mt-0.5 text-sm text-muted">
            Track assigned grocery missions across all four learning stages.
          </p>
        </div>

        <section className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <TableToolbar
            search={progressSearch}
            onSearchChange={(val) => {
              setProgressSearch(val);
              setProgressPage(1);
            }}
            searchPlaceholder="Search mission or class..."
            hasActiveFilters={Boolean(progressSearch || progressStatus !== "all")}
            onClearFilters={() => {
              setProgressSearch("");
              setProgressStatus("all");
              setProgressPage(1);
            }}
            resultCount={filteredAssignments.length}
            totalCount={assignments.length}
          >
            <select
              value={progressStatus}
              onChange={(e) => {
                setProgressStatus(e.target.value as "all" | "completed" | "in_progress");
                setProgressPage(1);
              }}
              className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 focus:border-blue-600 focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="completed">Completed</option>
              <option value="in_progress">In Progress</option>
            </select>
          </TableToolbar>

          {pagedAssignments.length > 0 ? (
            <div className="grid gap-3.5 p-4 lg:grid-cols-2">
              {pagedAssignments.map((asg) => {
                const mission = asg.mission;
                const relatedAttempts = attempts.filter((a) => a.assignment_id === asg.id);
                const completed = relatedAttempts.some((a) => a.status === "completed");

                return (
                  <article key={asg.id} className="rounded-xl border border-slate-200/90 bg-[#FAFBFD] p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="truncate text-sm font-bold text-[#0F1F38]">
                          {mission?.title || "Mission"}
                        </h2>
                        <p className="text-xs text-slate-500">
                          {asg.class?.name || "Class"}
                        </p>
                      </div>
                      <Badge tone={completed ? "green" : "blue"}>
                        {completed ? "Completed" : "In Progress"}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-4 gap-2">
                      {["Sounds", "Products", "Fluency", "Math"].map((stage, idx) => (
                        <div key={stage} className="rounded-lg border border-slate-200/80 bg-white px-2 py-2 text-center">
                          <p className="text-[10px] font-bold uppercase text-slate-400">S{idx + 1}</p>
                          <p className="text-xs font-semibold text-[#0F1F38]">{stage}</p>
                          <p className={`text-[10px] font-bold ${completed ? "text-emerald-600" : "text-slate-400"}`}>
                            {completed ? "Done" : "Active"}
                          </p>
                        </div>
                      ))}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="p-10 text-center">
              <BookOpen className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-2 text-xs font-semibold text-slate-500">
                {assignments.length === 0 ? "No mission activity yet." : "No missions match your filter."}
              </p>
            </div>
          )}

          <TablePagination
            page={safePage}
            pageSize={progressPageSize}
            totalItems={filteredAssignments.length}
            onPageChange={setProgressPage}
            onPageSizeChange={setProgressPageSize}
            pageSizeOptions={[6, 12, 24]}
            itemLabel="Per page"
          />
        </section>
      </main>
    );
  }

  /* ========================================================================= */
  /* TAB: CLASSROOM LEADERBOARD & STAR GOALS                                   */
  /* ========================================================================= */
  if (slug === "leaderboard") {
    const primaryChild = students[0];
    const primaryClassReward =
      rewardGoals.find((rg) => rg.class_id === primaryChild?.class_id) ||
      rewardGoals[0] || {
        title: "Class Celebration Reward",
        current_stars: 0,
        target_stars: 100,
        status: "in_progress"
      };

    const studentStarMap = new Map<string, { stars: number; completedMissions: number }>();
    for (const a of attempts) {
      if (a.student_id) {
        const cur = studentStarMap.get(a.student_id) || { stars: 0, completedMissions: 0 };
        cur.stars += a.stars_earned || 0;
        if (a.status === "completed") cur.completedMissions += 1;
        studentStarMap.set(a.student_id, cur);
      }
    }

    const rankedStudents: Row[] = [...students]
      .map((st) => {
        const stats = studentStarMap.get(st.id) || { stars: 0, completedMissions: 0 };
        return {
          ...st,
          total_stars: stats.stars,
          completed_missions: stats.completedMissions,
          is_my_child: true
        };
      })
      .sort((a, b) => (b.total_stars || 0) - (a.total_stars || 0));

    const rq = rosterSearch.trim().toLowerCase();
    const filteredRoster = rankedStudents.filter((st) => {
      if (!rq) return true;
      return (
        `${st.first_name ?? ""} ${st.last_initial ?? ""}`.toLowerCase().includes(rq) ||
        String(st.class_name ?? "").toLowerCase().includes(rq)
      );
    });
    const rosterTotalPages = Math.max(1, Math.ceil(filteredRoster.length / rosterPageSize));
    const safeRosterPage = Math.min(rosterPage, rosterTotalPages);
    const pagedRoster = filteredRoster.slice(
      (safeRosterPage - 1) * rosterPageSize,
      safeRosterPage * rosterPageSize
    );

    const targetStars = primaryClassReward.target_stars || 100;
    const currentStars = primaryClassReward.current_stars || 0;
    const progressPercent = Math.min(100, Math.round((currentStars / Math.max(targetStars, 1)) * 100));

    return (
      <main className="page-shell space-y-5">
        <div className="border-b border-slate-200/80 pb-4">
          <p className="eyebrow">Parent portal</p>
          <h1 className="mt-0.5 text-2xl font-black tracking-tight text-navy">Class Leaderboard</h1>
          <p className="mt-0.5 text-sm text-muted">
            Classroom star goal progress and top student contributors.
          </p>
        </div>

        {/* Compact Class Reward Goal */}
        <section className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-amber-50 text-amber-600">
                <Trophy className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Classroom Goal</p>
                <h2 className="text-base font-bold text-[#0F1F38]">{primaryClassReward.title}</h2>
              </div>
            </div>
            <div className="text-right">
              <span className="text-lg font-black text-amber-600">
                {currentStars} / {targetStars} ★
              </span>
              <p className="text-[11px] text-slate-500">
                {progressPercent}% · {Math.max(0, targetStars - currentStars)} stars to go
              </p>
            </div>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
            <div className="h-2 rounded-full bg-amber-500 transition-all" style={{ width: `${progressPercent}%` }} />
          </div>
        </section>

        {/* Top 3 Podium */}
        {rankedStudents.length > 0 && (
          <section className="grid gap-3.5 sm:grid-cols-3">
            {rankedStudents.slice(0, 3).map((st, rankIdx) => (
              <div
                key={st.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-amber-50 text-xs font-black text-amber-800 ring-1 ring-amber-200">
                    #{rankIdx + 1}
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-bold text-[#0F1F38]">
                      {st.first_name} {st.last_initial ?? ""}
                    </h3>
                    <p className="truncate text-xs text-slate-500">{st.class_name || "Class"}</p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                  {st.total_stars} ★
                </span>
              </div>
            ))}
          </section>
        )}

        {/* Roster Table */}
        <section className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <TableToolbar
            search={rosterSearch}
            onSearchChange={(val) => {
              setRosterSearch(val);
              setRosterPage(1);
            }}
            searchPlaceholder="Search student or class..."
            hasActiveFilters={Boolean(rosterSearch)}
            onClearFilters={() => {
              setRosterSearch("");
              setRosterPage(1);
            }}
            resultCount={filteredRoster.length}
            totalCount={rankedStudents.length}
          />

          <div className="w-full overflow-x-auto">
            <table className="w-full table-fixed text-left text-[13px]">
              <thead className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="w-[12%] px-4 py-3">Rank</th>
                  <th className="w-[34%] px-3 py-3">Student</th>
                  <th className="w-[24%] px-3 py-3">Class</th>
                  <th className="w-[16%] px-3 py-3">Missions</th>
                  <th className="w-[14%] px-4 py-3 text-right">Stars</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pagedRoster.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-xs text-slate-500">
                      No learners to display yet.
                    </td>
                  </tr>
                ) : (
                  pagedRoster.map((st, idx) => (
                    <tr key={st.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-bold text-[#0F1F38]">
                        #{(safeRosterPage - 1) * rosterPageSize + idx + 1}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <EntityAvatar
                            src={st.avatar_url}
                            alt={`${st.first_name} ${st.last_initial ?? ""}`}
                            kind="student"
                            size="sm"
                            shape="rounded"
                          />
                          <span className="truncate font-semibold text-[#0F1F38]">
                            {st.first_name} {st.last_initial ?? ""}
                          </span>
                        </div>
                      </td>
                      <td className="truncate px-3 py-3 text-xs text-slate-500">
                        {st.class_name || "Class"}
                      </td>
                      <td className="px-3 py-3 text-xs font-medium text-slate-700">
                        {st.completed_missions}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-amber-700">
                        {st.total_stars} ★
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <TablePagination
            page={safeRosterPage}
            pageSize={rosterPageSize}
            totalItems={filteredRoster.length}
            onPageChange={setRosterPage}
            onPageSizeChange={setRosterPageSize}
          />
        </section>
      </main>
    );
  }

  /* ========================================================================= */
  /* TAB: READING RECORDINGS                                                   */
  /* ========================================================================= */
  const studentNameById = new Map(
    students.map((s) => [s.id, `${s.first_name} ${s.last_initial ?? ""}`.trim()])
  );

  const req = recSearch.trim().toLowerCase();
  const filteredRecordings = recordings.filter((rec) => {
    if (recChildFilter !== "all" && rec.student_id !== recChildFilter) return false;
    if (recStatusFilter === "reviewed" && rec.review_status !== "reviewed") return false;
    if (recStatusFilter === "pending" && rec.review_status === "reviewed") return false;
    if (!req) return true;
    const name = (studentNameById.get(rec.student_id) ?? "").toLowerCase();
    return name.includes(req) || String(rec.reviewer_feedback ?? "").toLowerCase().includes(req);
  });

  const recTotalPages = Math.max(1, Math.ceil(filteredRecordings.length / recPageSize));
  const safeRecPage = Math.min(recPage, recTotalPages);
  const pagedRecordings = filteredRecordings.slice(
    (safeRecPage - 1) * recPageSize,
    safeRecPage * recPageSize
  );

  return (
    <main className="page-shell space-y-5">
      <div className="border-b border-slate-200/80 pb-4">
        <p className="eyebrow">Parent portal</p>
        <h1 className="mt-0.5 text-2xl font-black tracking-tight text-navy">Reading Recordings</h1>
        <p className="mt-0.5 text-sm text-muted">
          Listen to your child&apos;s reading clips and teacher feedback.
        </p>
      </div>

      <section className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
        <TableToolbar
          search={recSearch}
          onSearchChange={(val) => {
            setRecSearch(val);
            setRecPage(1);
          }}
          searchPlaceholder="Search child or feedback..."
          hasActiveFilters={Boolean(recSearch || recChildFilter !== "all" || recStatusFilter !== "all")}
          onClearFilters={() => {
            setRecSearch("");
            setRecChildFilter("all");
            setRecStatusFilter("all");
            setRecPage(1);
          }}
          resultCount={filteredRecordings.length}
          totalCount={recordings.length}
        >
          {students.length > 1 && (
            <select
              value={recChildFilter}
              onChange={(e) => {
                setRecChildFilter(e.target.value);
                setRecPage(1);
              }}
              className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 focus:border-blue-600 focus:outline-none"
            >
              <option value="all">All Children</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.first_name} {s.last_initial ?? ""}
                </option>
              ))}
            </select>
          )}
          <select
            value={recStatusFilter}
            onChange={(e) => {
              setRecStatusFilter(e.target.value);
              setRecPage(1);
            }}
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="reviewed">Reviewed</option>
            <option value="pending">Pending</option>
          </select>
        </TableToolbar>

        {pagedRecordings.length > 0 ? (
          <div className="grid gap-3.5 p-4 lg:grid-cols-2">
            {pagedRecordings.map((rec) => {
              const studentName = studentNameById.get(rec.student_id) ?? "Child";
              return (
                <article key={rec.id} className="rounded-xl border border-slate-200/90 bg-[#FAFBFD] p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="truncate text-sm font-bold text-[#0F1F38]">{studentName}</h2>
                      <p className="flex items-center gap-1 text-xs text-slate-500">
                        <Clock className="h-3 w-3" />
                        {new Date(rec.recorded_at).toLocaleDateString()}
                      </p>
                    </div>
                    <Badge tone={rec.review_status === "reviewed" ? "green" : "amber"}>
                      {rec.review_status === "reviewed" ? "Reviewed" : "Pending"}
                    </Badge>
                  </div>

                  <AudioPlayer
                    src={rec.playback_url || "/sample-reading-recording.wav"}
                    title="Reading Recording"
                  />

                  {rec.reviewer_feedback && (
                    <p className="border-l-2 border-teal-400 pl-2.5 text-xs text-slate-600">
                      {rec.reviewer_feedback}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="p-10 text-center">
            <Mic className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-xs font-semibold text-slate-500">
              {recordings.length === 0 ? "No voice recordings yet." : "No recordings match your filter."}
            </p>
          </div>
        )}

        <TablePagination
          page={safeRecPage}
          pageSize={recPageSize}
          totalItems={filteredRecordings.length}
          onPageChange={setRecPage}
          onPageSizeChange={setRecPageSize}
          pageSizeOptions={[6, 12, 24]}
          itemLabel="Per page"
        />
      </section>
    </main>
  );
}
