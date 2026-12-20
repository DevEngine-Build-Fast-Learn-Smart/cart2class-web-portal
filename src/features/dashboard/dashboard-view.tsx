"use client";

import Link from "next/link";
import {
  CheckCircle2,
  Trophy,
  School,
  Building2,
  UsersRound,
  GraduationCap,
  ClipboardCheck,
  Clock,
  ChevronRight,
  MapPin,
  Mic,
  Activity as ActivityIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { AudioPlayer } from "@/components/ui/audio-player";
import type { Activity, Metric, Role } from "@/types/domain";

const metricStyle = {
  blue: { icon: School, box: "bg-blue-50 text-blue-700" },
  purple: { icon: GraduationCap, box: "bg-violet-50 text-violet-700" },
  teal: { icon: UsersRound, box: "bg-emerald-50 text-emerald-700" },
  amber: { icon: Trophy, box: "bg-amber-50 text-amber-600" },
} as const;

function formatActionLabel(action: string) {
  return action
    .replace(/[._-]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function DashboardView({
  role,
  displayName,
  metrics,
  activities,
  extraData = {},
}: {
  role: Role;
  displayName: string;
  metrics: Metric[];
  progress: { name: string; completed: number; assigned: number }[];
  notices: { title: string; body: string; created_at: string }[];
  activities: Activity[];
  extraData?: Record<string, any>;
}) {
  const firstName = displayName.split(" ")[0];

  return (
    <main className="page-shell space-y-5">
      {/* Clean Compact Greeting */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4">
        <div>
          <p className="eyebrow capitalize">{role === "admin" ? "A.L.M.A. administrator" : `${role} portal`}</p>
          <h1 className="mt-0.5 text-2xl font-black tracking-tight text-[#0F1F38]">
            Welcome back, {firstName}
          </h1>
        </div>
      </div>

      {/* Top 4 KPI Cards */}
      <section className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((metric, idx) => {
          const tones = ["blue", "purple", "teal", "amber"] as const;
          const tone = metric.tone || tones[idx % 4];
          const cfg = metricStyle[tone] || metricStyle.blue;
          const IconComponent = cfg.icon;

          return (
            <article
              key={metric.label}
              className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {metric.label}
                </span>
                <span
                  className={`grid h-7 w-7 place-items-center rounded-lg ${cfg.box}`}
                >
                  <IconComponent className="h-3.5 w-3.5" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-black tracking-tight text-[#0F1F38]">
                {metric.value}
              </p>
              {metric.detail && (
                <p className="mt-0.5 text-xs text-slate-500">
                  {metric.detail}
                </p>
              )}
            </article>
          );
        })}
      </section>

      {/* ================================================================= */}
      {/* 1. ADMIN OVERVIEW                                                 */}
      {/* ================================================================= */}
      {role === "admin" && (() => {
        const reviewItems = (extraData.reviewQueue ?? []).slice(0, 5);
        const schoolsItems = (extraData.schoolsList ?? []).slice(0, 5);
        const storesItems = (extraData.storesList ?? []).slice(0, 5);
        const auditItems = (extraData.recentAudits ?? []).slice(0, 6);

        return (
        <div className="grid gap-4 lg:grid-cols-2 items-start">
          {/* Curriculum Review Queue */}
          <section className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-[#0F1F38] text-sm">Review Queue</h2>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                  {extraData.reviewQueue?.length ?? 0}
                </span>
              </div>
              <Link
                href="/admin/reviews"
                className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-0.5"
              >
                View all <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {reviewItems.length ? (
              <div className="space-y-2">
                {reviewItems.map((m: any) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-200/80 bg-[#FAFBFD] px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-[#0F1F38] text-xs block truncate">
                        {m.title}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        v{m.current_version} · {m.estimated_minutes} mins
                      </span>
                    </div>
                    <Link
                      href="/admin/reviews"
                      className="shrink-0 rounded-md bg-[#0F2440] px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-800 transition"
                    >
                      Review
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-lg border border-slate-200/70 bg-[#FAFBFD] p-5 text-center">
                <ClipboardCheck className="mx-auto h-5 w-5 text-emerald-600 mb-1" />
                <p className="text-xs font-semibold text-[#0F1F38]">Queue is clear</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  No missions waiting for approval.
                </p>
              </div>
            )}
          </section>

          {/* Partner Schools */}
          <section className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-[#0F1F38] text-sm">Partner Schools</h2>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                  {extraData.schoolsList?.length ?? 0}
                </span>
              </div>
              <Link
                href="/admin/schools"
                className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-0.5"
              >
                Manage <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {schoolsItems.length ? (
              <div className="space-y-2">
                {schoolsItems.map((sc: any) => (
                  <div
                    key={sc.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-200/80 bg-[#FAFBFD] px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-[#0F1F38] text-xs block truncate">
                        {sc.name}
                      </span>
                      <span className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5 truncate">
                        <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
                        <span className="truncate">{sc.address || "—"}</span>
                      </span>
                    </div>
                    <Badge tone={sc.is_active !== false ? "green" : "slate"}>
                      {sc.is_active !== false ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 py-4 text-center">No schools added yet.</p>
            )}
          </section>

          {/* Partner Stores */}
          <section className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-[#0F1F38] text-sm">Partner Stores</h2>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                  {extraData.storesList?.length ?? 0}
                </span>
              </div>
              <Link
                href="/admin/stores"
                className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-0.5"
              >
                Manage <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {storesItems.length ? (
              <div className="space-y-2">
                {storesItems.map((st: any) => (
                  <div
                    key={st.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-200/80 bg-[#FAFBFD] px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-[#0F1F38] text-xs block truncate">
                        {st.name}
                      </span>
                      <span className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5 truncate">
                        <Building2 className="h-3 w-3 shrink-0 text-slate-400" />
                        <span className="truncate">
                          {st.address || st.representative_name || "—"}
                        </span>
                      </span>
                    </div>
                    <Badge tone={st.is_active !== false ? "green" : "slate"}>
                      {st.is_active !== false ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 py-4 text-center">No partner stores yet.</p>
            )}
          </section>

          {/* Recent Audit Activity */}
          <section className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h2 className="font-bold text-[#0F1F38] text-sm">Recent Activity</h2>
              <Link
                href="/admin/audit-logs"
                className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-0.5"
              >
                Audit logs <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {auditItems.length ? (
              <div className="divide-y divide-slate-100">
                {auditItems.map((log: any) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <ActivityIcon className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      <span className="font-semibold text-[#0F1F38] truncate">
                        {formatActionLabel(String(log.action ?? "Activity"))}
                      </span>
                      {log.entity_type && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold capitalize text-slate-500 shrink-0">
                          {String(log.entity_type).replace(/_/g, " ")}
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-400 shrink-0">
                      {new Date(log.created_at).toLocaleDateString([], {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 py-4 text-center">
                No recent activity recorded.
              </p>
            )}
          </section>
        </div>
        );
      })()}

      {/* ================================================================= */}
      {/* 2. TEACHER OVERVIEW                                               */}
      {/* ================================================================= */}
      {role === "teacher" && (() => {
        const pendingItems = (extraData.pendingRecordings ?? []).slice(0, 4);
        const rewardItems = (extraData.teacherRewards ?? []).slice(0, 4);
        const missionItems = (extraData.activeMissions ?? []).slice(0, 5);

        return (
        <div className="grid gap-4 lg:grid-cols-2 items-start">
          {/* Pending Reading Reviews */}
          <section className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-[#0F1F38] text-sm">
                  Pending Reading Reviews
                </h2>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                  {extraData.pendingRecordings?.length ?? 0}
                </span>
              </div>
              <Link
                href="/teacher/recordings"
                className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-0.5"
              >
                View all <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {pendingItems.length ? (
              <div className="space-y-2.5">
                {pendingItems.map((rec: any) => (
                  <div
                    key={rec.id}
                    className="rounded-lg border border-slate-200/80 bg-[#FAFBFD] p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#0F1F38] text-xs">
                        {rec.students?.first_name || "Student"}{" "}
                        {rec.students?.last_initial || ""}
                      </span>
                      <Badge tone="amber">Pending</Badge>
                    </div>
                    <AudioPlayer
                      src={rec.playback_url || "/sample-reading-recording.wav"}
                      title="Reading Recording"
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-lg border border-slate-200/70 bg-[#FAFBFD] p-5 text-center">
                <CheckCircle2 className="mx-auto h-5 w-5 text-emerald-600 mb-1" />
                <p className="text-xs font-semibold text-[#0F1F38]">All caught up</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  No pending recordings.
                </p>
              </div>
            )}
          </section>

          {/* Class Star Goals & Active Missions */}
          <div className="space-y-4">
            <section className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <div className="flex items-center gap-2">
                  <h2 className="font-bold text-[#0F1F38] text-sm">
                    Classroom Star Goals
                  </h2>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                    {extraData.teacherRewards?.length ?? 0}
                  </span>
                </div>
                <Link
                  href="/teacher/classes"
                  className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-0.5"
                >
                  Classes <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {rewardItems.length ? (
                <div className="space-y-2.5">
                  {rewardItems.map((rw: any) => {
                    const pct = Math.round(
                      Math.min(
                        100,
                        ((rw.current_stars || 0) / (rw.target_stars || 100)) *
                          100
                      )
                    );
                    return (
                      <div
                        key={rw.id}
                        className="rounded-lg border border-slate-200/80 bg-[#FAFBFD] p-3 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-semibold text-[#0F1F38] text-xs truncate">
                              {rw.title}
                            </p>
                            {rw.classes?.name && (
                              <p className="text-[11px] text-slate-500 truncate">
                                {rw.classes.name}
                              </p>
                            )}
                          </div>
                          <span className="font-bold text-amber-600 text-xs shrink-0">
                            {rw.current_stars} / {rw.target_stars} ★
                          </span>
                        </div>
                        <div className="w-full bg-slate-200/80 rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-blue-600 h-1.5 rounded-full transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-slate-500 py-4 text-center">
                  No active class star goals.
                </p>
              )}
            </section>

            <section className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <div className="flex items-center gap-2">
                  <h2 className="font-bold text-[#0F1F38] text-sm">
                    Active Missions
                  </h2>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                    {extraData.activeMissions?.length ?? 0}
                  </span>
                </div>
                <Link
                  href="/teacher/missions"
                  className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-0.5"
                >
                  Manage <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {missionItems.length ? (
                <div className="space-y-2">
                  {missionItems.map((item: any) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-slate-200/80 bg-[#FAFBFD] px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[#0F1F38] text-xs truncate">
                          {item.mission?.title || "Assigned Mission"}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {item.class?.name || "Classroom"} ·{" "}
                          {item.mission?.estimated_minutes || 12} min
                        </p>
                      </div>
                      <Badge
                        tone={item.status === "completed" ? "green" : "blue"}
                      >
                        {item.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 py-4 text-center">
                  No missions assigned yet.
                </p>
              )}
            </section>
          </div>
        </div>
        );
      })()}

      {/* ================================================================= */}
      {/* 3. PARENT OVERVIEW                                                */}
      {/* ================================================================= */}
      {role === "parent" && (() => {
        const childItems = (extraData.children ?? []).slice(0, 5);
        const recItems = (extraData.recentRecordings ?? []).slice(0, 4);

        return (
        <div className="grid gap-4 lg:grid-cols-2 items-start">
          {/* Linked Children */}
          <section className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-[#0F1F38] text-sm">My Children</h2>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                  {extraData.children?.length ?? 0}
                </span>
              </div>
              <Link
                href="/parent/children"
                className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-0.5"
              >
                View all <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {childItems.length ? (
              <div className="space-y-2">
                {childItems.map((child: any) => (
                  <Link
                    key={child.id}
                    href="/parent/children"
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-200/80 bg-[#FAFBFD] px-3.5 py-2.5 hover:border-slate-300 hover:bg-white transition group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-blue-50 font-bold text-blue-700 text-xs">
                        {child.first_name?.[0]}
                        {child.last_initial ?? ""}
                      </span>
                      <div className="min-w-0">
                        <span className="font-semibold text-[#0F1F38] text-xs block truncate">
                          {child.first_name} {child.last_initial ?? ""}
                        </span>
                        <span className="text-[11px] text-slate-500 block truncate">
                          {child.classes?.name || "Classroom"} · Grade{" "}
                          {child.grade_level === 0 ? "K" : child.grade_level}
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-[#0F1F38] shrink-0" />
                  </Link>
                ))}
              </div>
            ) : (
              <div className="rounded-lg border border-slate-200/70 bg-[#FAFBFD] p-5 text-center">
                <p className="text-xs font-semibold text-[#0F1F38]">No linked children yet</p>
                <Link
                  href="/parent/children"
                  className="mt-1.5 inline-block text-xs font-semibold text-blue-700 hover:underline"
                >
                  Link with invite code →
                </Link>
              </div>
            )}
          </section>

          {/* Recent Reading Recordings */}
          <section className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-[#0F1F38] text-sm">Recent Recordings</h2>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                  {extraData.recentRecordings?.length ?? 0}
                </span>
              </div>
              <Link
                href="/parent/recordings"
                className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-0.5"
              >
                View all <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {recItems.length ? (
              <div className="space-y-2.5">
                {recItems.map((rec: any) => (
                  <div
                    key={rec.id}
                    className="rounded-lg border border-slate-200/80 bg-[#FAFBFD] p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#0F1F38]">
                        {new Date(rec.recorded_at).toLocaleDateString([], {
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                      <Badge tone={rec.review_status === "reviewed" ? "green" : "amber"}>
                        {rec.review_status}
                      </Badge>
                    </div>
                    <AudioPlayer
                      src={rec.playback_url || "/sample-reading-recording.wav"}
                      title="Voice Recording"
                    />
                    {rec.reviewer_feedback && (
                      <p className="text-xs text-slate-600 border-l-2 border-blue-200 pl-2.5">
                        {rec.reviewer_feedback}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-lg border border-slate-200/70 bg-[#FAFBFD] p-5 text-center">
                <Mic className="mx-auto h-5 w-5 text-slate-400 mb-1" />
                <p className="text-xs font-semibold text-[#0F1F38]">No recordings yet</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Reading clips will appear here.
                </p>
              </div>
            )}
          </section>
        </div>
        );
      })()}

      {/* ================================================================= */}
      {/* 4. STORE OVERVIEW                                                 */}
      {/* ================================================================= */}
      {role === "store" && (() => {
        const goalItems = (extraData.sponsoredGoals ?? []).slice(0, 4);

        return (
        <div className="grid gap-4 lg:grid-cols-2 items-start">
          {/* Store Branch Profile */}
          <section className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h2 className="font-bold text-[#0F1F38] text-sm">Store Branch</h2>
              <Badge tone="green">Active Partner</Badge>
            </div>

            {extraData.storeInfo ? (
              <div className="space-y-2 text-xs text-slate-600">
                <p className="text-sm font-bold text-[#0F1F38]">
                  {extraData.storeInfo.name}
                </p>
                <p className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{extraData.storeInfo.address || "—"}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">
                    {extraData.storeInfo.business_hours || "Standard hours"}
                  </span>
                </p>
                <p className="flex items-center gap-2">
                  <UsersRound className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">
                    Manager: {extraData.storeInfo.representative_name || "—"}
                  </span>
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-500 py-4 text-center">
                No store profile linked yet.
              </p>
            )}

            {activities.length > 0 && (
              <div className="border-t border-slate-100 pt-2.5 space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Recent Check-ins
                </p>
                {activities.slice(0, 4).map((act, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="font-medium text-[#0F1F38] truncate">
                      {act.title}
                    </span>
                    <span className="text-[11px] text-slate-400 shrink-0">
                      {new Date(act.occurred_at).toLocaleDateString([], {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Sponsored Classroom Goals */}
          <section className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-[#0F1F38] text-sm">
                  Sponsored Classroom Goals
                </h2>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                  {extraData.sponsoredGoals?.length ?? 0}
                </span>
              </div>
              <Link
                href="/store/rewards"
                className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-0.5"
              >
                Rewards <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {goalItems.length ? (
              <div className="space-y-2.5">
                {goalItems.map((rw: any) => {
                  const pct = Math.round(
                    Math.min(
                      100,
                      ((rw.current_stars || 0) / (rw.target_stars || 100)) * 100
                    )
                  );
                  return (
                    <div
                      key={rw.id}
                      className="rounded-lg border border-slate-200/80 bg-[#FAFBFD] p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-[#0F1F38] text-xs truncate">
                            {rw.title}
                          </p>
                          {rw.classes?.name && (
                            <p className="text-[11px] text-slate-500 truncate">
                              {rw.classes.name}
                            </p>
                          )}
                        </div>
                        <span className="font-bold text-blue-700 text-xs shrink-0">
                          {rw.current_stars} / {rw.target_stars} ★
                        </span>
                      </div>
                      <div className="w-full bg-slate-200/80 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="bg-blue-600 h-1.5 rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-500 py-5 text-center">
                No sponsored classroom goals yet.
              </p>
            )}
          </section>
        </div>
        );
      })()}
    </main>
  );
}
