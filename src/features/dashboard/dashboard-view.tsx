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
    <main className="page-shell space-y-6">
      {/* Clean Minimal Greeting */}
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F1F38]">
          Welcome back, {firstName}
        </h1>
      </div>

      {/* Top 4 KPI Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((metric, idx) => {
          const tones = ["blue", "purple", "teal", "amber"] as const;
          const tone = metric.tone || tones[idx % 4];
          const cfg = metricStyle[tone] || metricStyle.blue;
          const IconComponent = cfg.icon;

          return (
            <article
              key={metric.label}
              className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {metric.label}
                </span>
                <span
                  className={`grid h-8 w-8 place-items-center rounded-lg ${cfg.box}`}
                >
                  <IconComponent className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-extrabold tracking-tight text-[#0F1F38]">
                {metric.value}
              </p>
              {metric.detail && (
                <p className="mt-1 text-xs font-medium text-slate-500">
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
      {role === "admin" && (
        <div className="grid gap-6 lg:grid-cols-2 items-start">
          {/* Curriculum Review Queue */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-bold text-[#0F1F38] text-[15px]">
                Review Queue
              </h2>
              <Link
                href="/admin/reviews"
                className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-0.5"
              >
                View all <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {extraData.reviewQueue?.length ? (
              <div className="space-y-2.5">
                {extraData.reviewQueue.map((m: any) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-[#FAFBFD] px-4 py-3"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-[#0F1F38] text-sm block truncate">
                        {m.title}
                      </span>
                      <span className="text-xs text-slate-500">
                        v{m.current_version} · {m.estimated_minutes} mins
                      </span>
                    </div>
                    <Link
                      href="/admin/reviews"
                      className="shrink-0 rounded-lg bg-[#0F2440] px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 transition"
                    >
                      Review
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-slate-200/70 bg-[#FAFBFD] p-6 text-center">
                <ClipboardCheck className="mx-auto h-6 w-6 text-emerald-600 mb-1.5" />
                <p className="text-xs font-semibold text-[#0F1F38]">
                  Queue is clear
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  No missions waiting for approval.
                </p>
              </div>
            )}
          </section>

          {/* Partner Schools */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-bold text-[#0F1F38] text-[15px]">
                Partner Schools
              </h2>
              <Link
                href="/admin/schools"
                className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-0.5"
              >
                Manage <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {extraData.schoolsList?.length ? (
              <div className="space-y-2.5">
                {extraData.schoolsList.map((sc: any) => (
                  <div
                    key={sc.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-[#FAFBFD] px-4 py-3"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-[#0F1F38] text-sm block truncate">
                        {sc.name}
                      </span>
                      <span className="text-xs text-slate-500 flex items-center gap-1 mt-0.5 truncate">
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
              <p className="text-xs text-slate-500 py-4 text-center">
                No schools added yet.
              </p>
            )}
          </section>

          {/* Partner Stores */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-bold text-[#0F1F38] text-[15px]">
                Partner Stores
              </h2>
              <Link
                href="/admin/stores"
                className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-0.5"
              >
                Manage <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {extraData.storesList?.length ? (
              <div className="space-y-2.5">
                {extraData.storesList.map((st: any) => (
                  <div
                    key={st.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-[#FAFBFD] px-4 py-3"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-[#0F1F38] text-sm block truncate">
                        {st.name}
                      </span>
                      <span className="text-xs text-slate-500 flex items-center gap-1 mt-0.5 truncate">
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
              <p className="text-xs text-slate-500 py-4 text-center">
                No partner stores yet.
              </p>
            )}
          </section>

          {/* Recent Audit Activity */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-bold text-[#0F1F38] text-[15px]">
                Recent Activity
              </h2>
              <Link
                href="/admin/audit-logs"
                className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-0.5"
              >
                Audit logs <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {extraData.recentAudits?.length ? (
              <div className="divide-y divide-slate-100">
                {extraData.recentAudits.map((log: any) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <ActivityIcon className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      <span className="font-semibold text-[#0F1F38] truncate">
                        {log.action}
                      </span>
                      <span className="text-slate-400 truncate">
                        ({log.entity_type})
                      </span>
                    </div>
                    <span className="text-slate-400 shrink-0">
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
      )}

      {/* ================================================================= */}
      {/* 2. TEACHER OVERVIEW                                               */}
      {/* ================================================================= */}
      {role === "teacher" && (
        <div className="grid gap-6 lg:grid-cols-2 items-start">
          {/* Pending Reading Reviews */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-bold text-[#0F1F38] text-[15px]">
                Pending Reading Reviews
              </h2>
              <Link
                href="/teacher/recordings"
                className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-0.5"
              >
                View all <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {extraData.pendingRecordings?.length ? (
              <div className="space-y-3">
                {extraData.pendingRecordings.map((rec: any) => (
                  <div
                    key={rec.id}
                    className="rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#0F1F38] text-sm">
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
              <div className="rounded-xl border border-slate-200/70 bg-[#FAFBFD] p-6 text-center">
                <CheckCircle2 className="mx-auto h-6 w-6 text-emerald-600 mb-1.5" />
                <p className="text-xs font-semibold text-[#0F1F38]">
                  All caught up
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  No pending voice recordings to review.
                </p>
              </div>
            )}
          </section>

          {/* Class Star Goals & Active Missions */}
          <div className="space-y-6">
            <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="font-bold text-[#0F1F38] text-[15px]">
                  Classroom Star Goals
                </h2>
                <Link
                  href="/teacher/classes"
                  className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-0.5"
                >
                  Classes <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {extraData.teacherRewards?.length ? (
                <div className="space-y-3">
                  {extraData.teacherRewards.map((rw: any) => {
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
                        className="rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-4 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="font-semibold text-[#0F1F38] text-sm">
                              {rw.title}
                            </p>
                            {rw.classes?.name && (
                              <p className="text-xs text-slate-500">
                                {rw.classes.name}
                              </p>
                            )}
                          </div>
                          <span className="font-bold text-amber-600 text-sm shrink-0">
                            {rw.current_stars} / {rw.target_stars} ★
                          </span>
                        </div>
                        <div className="w-full bg-slate-200/80 rounded-full h-2 overflow-hidden">
                          <div
                            className="bg-blue-600 h-2 rounded-full transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-slate-500 py-4 text-center">
                  No active class star goals yet.
                </p>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="font-bold text-[#0F1F38] text-[15px]">
                  Active Missions
                </h2>
                <Link
                  href="/teacher/missions"
                  className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-0.5"
                >
                  Manage <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {extraData.activeMissions?.length ? (
                <div className="space-y-2.5">
                  {extraData.activeMissions.map((item: any) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-[#FAFBFD] px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[#0F1F38] text-sm truncate">
                          {item.mission?.title || "Assigned Mission"}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {item.class?.name || "Classroom"} ·{" "}
                          {item.mission?.estimated_minutes || 12} mins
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
      )}

      {/* ================================================================= */}
      {/* 3. PARENT OVERVIEW                                                */}
      {/* ================================================================= */}
      {role === "parent" && (
        <div className="grid gap-6 lg:grid-cols-2 items-start">
          {/* Linked Children */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-bold text-[#0F1F38] text-[15px]">
                My Children
              </h2>
              <Link
                href="/parent/children"
                className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-0.5"
              >
                View all <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {extraData.children?.length ? (
              <div className="space-y-2.5">
                {extraData.children.map((child: any) => (
                  <Link
                    key={child.id}
                    href="/parent/children"
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-[#FAFBFD] px-4 py-3 hover:border-slate-300 hover:bg-white transition group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-blue-50 font-bold text-blue-700 text-xs">
                        {child.first_name?.[0]}
                        {child.last_initial ?? ""}
                      </span>
                      <div className="min-w-0">
                        <span className="font-semibold text-[#0F1F38] text-sm block truncate">
                          {child.first_name} {child.last_initial ?? ""}
                        </span>
                        <span className="text-xs text-slate-500 block truncate">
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
              <div className="rounded-xl border border-slate-200/70 bg-[#FAFBFD] p-6 text-center">
                <p className="text-xs font-semibold text-[#0F1F38]">
                  No linked children yet
                </p>
                <Link
                  href="/parent/children"
                  className="mt-2 inline-block text-xs font-semibold text-blue-700 hover:underline"
                >
                  Link with your family invite code →
                </Link>
              </div>
            )}
          </section>

          {/* Recent Reading Recordings */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-bold text-[#0F1F38] text-[15px]">
                Recent Reading Recordings
              </h2>
              <Link
                href="/parent/recordings"
                className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-0.5"
              >
                All recordings <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {extraData.recentRecordings?.length ? (
              <div className="space-y-3">
                {extraData.recentRecordings.map((rec: any) => (
                  <div
                    key={rec.id}
                    className="rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#0F1F38]">
                        {new Date(rec.recorded_at).toLocaleDateString([], {
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                      <Badge
                        tone={rec.review_status === "reviewed" ? "green" : "amber"}
                      >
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
              <div className="rounded-xl border border-slate-200/70 bg-[#FAFBFD] p-6 text-center">
                <Mic className="mx-auto h-6 w-6 text-slate-400 mb-1.5" />
                <p className="text-xs font-semibold text-[#0F1F38]">
                  No recordings yet
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Reading clips from grocery missions will appear here.
                </p>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ================================================================= */}
      {/* 4. STORE OVERVIEW                                                 */}
      {/* ================================================================= */}
      {role === "store" && (
        <div className="grid gap-6 lg:grid-cols-2 items-start">
          {/* Store Branch Profile */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-bold text-[#0F1F38] text-[15px]">
                Store Branch
              </h2>
              <Badge tone="green">Active Partner</Badge>
            </div>

            {extraData.storeInfo ? (
              <div className="space-y-2.5 text-xs text-slate-600">
                <p className="text-base font-bold text-[#0F1F38]">
                  {extraData.storeInfo.name}
                </p>
                <p className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span>{extraData.storeInfo.address || "—"}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span>
                    {extraData.storeInfo.business_hours || "Standard hours"}
                  </span>
                </p>
                <p className="flex items-center gap-2">
                  <UsersRound className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span>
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
              <div className="border-t border-slate-100 pt-3 space-y-2">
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
                    <span className="text-slate-400 shrink-0">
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
          <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-bold text-[#0F1F38] text-[15px]">
                Sponsored Classroom Goals
              </h2>
              <Link
                href="/store/rewards"
                className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-0.5"
              >
                Rewards <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {extraData.sponsoredGoals?.length ? (
              <div className="space-y-3">
                {extraData.sponsoredGoals.map((rw: any) => {
                  const pct = Math.round(
                    Math.min(
                      100,
                      ((rw.current_stars || 0) / (rw.target_stars || 100)) * 100
                    )
                  );
                  return (
                    <div
                      key={rw.id}
                      className="rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-[#0F1F38] text-sm">
                            {rw.title}
                          </p>
                          {rw.classes?.name && (
                            <p className="text-xs text-slate-500">
                              {rw.classes.name}
                            </p>
                          )}
                        </div>
                        <span className="font-bold text-blue-700 text-xs shrink-0">
                          {rw.current_stars} / {rw.target_stars} ★
                        </span>
                      </div>
                      <div className="w-full bg-slate-200/80 rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-blue-600 h-2 rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-500 py-4 text-center">
                No sponsored classroom goals yet.
              </p>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
