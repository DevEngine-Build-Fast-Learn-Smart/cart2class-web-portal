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
  ArrowUpRight,
  QrCode,
  Gift,
  Star,
  CalendarDays,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { AudioPlayer } from "@/components/ui/audio-player";
import { VoiceCreditsCard } from "./voice-credits-card";
import type { Activity, Metric, Role } from "@/types/domain";

const metricStyle = {
  blue: { icon: School, box: "bg-blue-50 text-blue-700" },
  purple: { icon: GraduationCap, box: "bg-violet-50 text-violet-700" },
  teal: { icon: UsersRound, box: "bg-emerald-50 text-emerald-700" },
  amber: { icon: Trophy, box: "bg-amber-50 text-amber-600" },
} as const;

const metricIcons: Record<string, LucideIcon> = {
  "Partner Schools": School,
  "Active Classes": GraduationCap,
  "Enrolled Students": UsersRound,
  "Review Queue": ClipboardCheck,
  "My Students": UsersRound,
  "Missions Assigned": ClipboardCheck,
  "Reading Reviews": Mic,
  "Attempts Synced": CheckCircle2,
  "Linked Children": UsersRound,
  "Missions Completed": CheckCircle2,
  "Stars Earned": Star,
  "Active Missions": ClipboardCheck,
  "Learner Scans": QrCode,
  "Partner Classes": GraduationCap,
  "Active Goals": Star,
  "Rewards Ready": Gift,
};

const metricLinks: Partial<Record<Role, Record<string, string>>> = {
  admin: {
    "Partner Schools": "/admin/schools",
    "Active Classes": "/admin/classes",
    "Enrolled Students": "/admin/students",
    "Review Queue": "/admin/reviews",
  },
  teacher: {
    "My Students": "/teacher/students",
    "Missions Assigned": "/teacher/missions",
    "Reading Reviews": "/teacher/recordings",
  },
  parent: {
    "Linked Children": "/parent/children",
    "Missions Completed": "/parent/progress",
    "Stars Earned": "/parent/leaderboard",
    "Active Missions": "/parent/progress",
  },
  store: {
    "Learner Scans": "/store/participation",
    "Partner Classes": "/store/participation",
    "Active Goals": "/store/rewards",
    "Rewards Ready": "/store/rewards",
  },
};

function Panel({
  title,
  count,
  href,
  linkLabel,
  children,
}: {
  title: string;
  count?: number;
  href: string;
  linkLabel: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col rounded-2xl border border-slate-200/80 bg-white shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-bold tracking-tight text-[#0F1F38]">{title}</h2>
          {count !== undefined && (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
              {count}
            </span>
          )}
        </div>
        <Link
          href={href}
          className="inline-flex items-center gap-0.5 rounded-lg px-2 py-1 text-sm font-semibold text-blue-700 transition hover:bg-blue-50"
        >
          {linkLabel} <ChevronRight className="h-4 w-4" />
        </Link>
      </div>
      <div className="flex-1 px-5 py-4">{children}</div>
    </section>
  );
}

function EmptyPanel({ icon: Icon, title, body }: { icon: LucideIcon; title: string; body: string }) {
  return (
    <div className="flex h-full min-h-[9rem] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-4 py-6 text-center">
      <span className="grid h-10 w-10 place-items-center rounded-full bg-emerald-50 text-emerald-600">
        <Icon className="h-5 w-5" />
      </span>
      <p className="mt-3 text-sm font-semibold text-[#0F1F38]">{title}</p>
      <p className="mt-0.5 text-xs text-slate-500">{body}</p>
    </div>
  );
}

function EntityRow({
  name,
  meta,
  metaIcon: MetaIcon,
  tile,
  active,
}: {
  name: string;
  meta: string;
  metaIcon: LucideIcon;
  tile: string;
  active: boolean;
}) {
  const initials = String(name ?? "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  return (
    <li className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
      <div className="flex min-w-0 items-center gap-3">
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg text-xs font-bold ${tile}`}>
          {initials}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-[#0F1F38]">{name}</p>
          <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-slate-500">
            <MetaIcon className="h-3 w-3 shrink-0 text-slate-400" />
            <span className="truncate">{meta}</span>
          </p>
        </div>
      </div>
      <span
        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
          active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
        }`}
      >
        <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-emerald-500" : "bg-slate-400"}`} />
        {active ? "Active" : "Inactive"}
      </span>
    </li>
  );
}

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
  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  const roleLabel: Record<string, string> = {
    admin: "Administrator",
    teacher: "Teacher portal",
    parent: "Family portal",
    store: "Store partner portal",
  };

  return (
    <main className="page-shell space-y-6">
      {/* Greeting */}
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
            {roleLabel[role] ?? role}
          </p>
          <h1 className="mt-1 text-[1.75rem] font-bold tracking-tight text-[#0F1F38]">
            Welcome back, {firstName}
          </h1>
          {role === "admin" && (
            <p className="mt-1 text-sm text-slate-500">
              Here’s what’s happening across your learning program.
            </p>
          )}
        </div>
        <p suppressHydrationWarning className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-sm">
          <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
          {today}
        </p>
      </header>

      {/* KPI Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((metric, idx) => {
          const tones = ["blue", "purple", "teal", "amber"] as const;
          const tone = metric.tone || tones[idx % 4];
          const cfg = metricStyle[tone] || metricStyle.blue;
          const IconComponent = metricIcons[metric.label] ?? cfg.icon;
          const href = metricLinks[role]?.[metric.label];

          const body = (
            <>
              <div className="flex items-start justify-between gap-3">
                <span className={`grid h-10 w-10 place-items-center rounded-xl ${cfg.box}`}>
                  <IconComponent className="h-5 w-5" />
                </span>
                {href && (
                  <ArrowUpRight className="h-4 w-4 text-slate-300 transition group-hover:text-[#0F1F38]" />
                )}
              </div>
              <p className="mt-4 text-3xl font-bold tracking-tight text-[#0F1F38]">
                {metric.value}
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-700">{metric.label}</p>
              {metric.detail && (
                <p className="mt-0.5 text-xs text-slate-500">{metric.detail}</p>
              )}
            </>
          );

          const cardClass =
            "group block rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition";

          return href ? (
            <Link
              key={metric.label}
              href={href}
              className={`${cardClass} hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md`}
            >
              {body}
            </Link>
          ) : (
            <article key={metric.label} className={cardClass}>
              {body}
            </article>
          );
        })}
      </section>

      {role === "admin" && <VoiceCreditsCard />}

      {/* ================================================================= */}
      {/* 1. ADMIN OVERVIEW                                                 */}
      {/* ================================================================= */}
      {role === "admin" && (() => {
        const reviewItems = (extraData.reviewQueue ?? []).slice(0, 5);
        const schoolsItems = (extraData.schoolsList ?? []).slice(0, 5);
        const storesItems = (extraData.storesList ?? []).slice(0, 5);
        const auditItems = (extraData.recentAudits ?? []).slice(0, 6);

        return (
        <div className="grid gap-4 lg:grid-cols-2">
          {/* Curriculum Review Queue */}
          <Panel
            title="Review Queue"
            count={extraData.reviewQueue?.length ?? 0}
            href="/admin/reviews"
            linkLabel="View all"
          >
            {reviewItems.length ? (
              <ul className="divide-y divide-slate-100">
                {reviewItems.map((m: any) => (
                  <li key={m.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-amber-50 text-amber-700">
                        <ClipboardCheck className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#0F1F38]">{m.title}</p>
                        <p className="text-xs text-slate-500">
                          Version {m.current_version} · {m.estimated_minutes} min
                        </p>
                      </div>
                    </div>
                    <Link
                      href="/admin/reviews"
                      className="shrink-0 rounded-lg bg-[#0F2440] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
                    >
                      Review
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyPanel
                icon={CheckCircle2}
                title="You’re all caught up"
                body="No missions are waiting for approval."
              />
            )}
          </Panel>

          {/* Recent Audit Activity */}
          <Panel title="Recent Activity" href="/admin/audit-logs" linkLabel="Audit logs">
            {auditItems.length ? (
              <ol className="relative space-y-4 before:absolute before:bottom-2 before:left-[15px] before:top-2 before:w-px before:bg-slate-200">
                {auditItems.map((log: any) => (
                  <li key={log.id} className="relative flex items-center gap-3">
                    <span className="relative grid h-8 w-8 shrink-0 place-items-center rounded-full border border-slate-200 bg-white text-slate-500">
                      <ActivityIcon className="h-3.5 w-3.5" />
                    </span>
                    <div className="flex min-w-0 flex-1 items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="truncate text-sm font-semibold text-[#0F1F38]">
                          {formatActionLabel(String(log.action ?? "Activity"))}
                        </span>
                        {log.entity_type && (
                          <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium capitalize text-slate-500">
                            {String(log.entity_type).replace(/_/g, " ")}
                          </span>
                        )}
                      </div>
                      <time className="shrink-0 text-xs text-slate-400">
                        {new Date(log.created_at).toLocaleDateString([], {
                          month: "short",
                          day: "numeric",
                        })}
                      </time>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <EmptyPanel icon={ActivityIcon} title="No activity yet" body="Actions across the portal will appear here." />
            )}
          </Panel>

          {/* Partner Schools */}
          <Panel
            title="Partner Schools"
            count={extraData.schoolsList?.length ?? 0}
            href="/admin/schools"
            linkLabel="Manage"
          >
            {schoolsItems.length ? (
              <ul className="divide-y divide-slate-100">
                {schoolsItems.map((sc: any) => (
                  <EntityRow
                    key={sc.id}
                    name={sc.name}
                    meta={sc.address || "No address on file"}
                    metaIcon={MapPin}
                    tile="bg-blue-50 text-blue-700"
                    active={sc.is_active !== false}
                  />
                ))}
              </ul>
            ) : (
              <EmptyPanel icon={School} title="No schools yet" body="Add a partner school to get started." />
            )}
          </Panel>

          {/* Partner Stores */}
          <Panel
            title="Partner Stores"
            count={extraData.storesList?.length ?? 0}
            href="/admin/stores"
            linkLabel="Manage"
          >
            {storesItems.length ? (
              <ul className="divide-y divide-slate-100">
                {storesItems.map((st: any) => (
                  <EntityRow
                    key={st.id}
                    name={st.name}
                    meta={st.address || st.representative_name || "No address on file"}
                    metaIcon={Building2}
                    tile="bg-emerald-50 text-emerald-700"
                    active={st.is_active !== false}
                  />
                ))}
              </ul>
            ) : (
              <EmptyPanel icon={Building2} title="No partner stores yet" body="Add a grocery partner to enable store check-ins." />
            )}
          </Panel>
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
        <div className="grid items-start gap-4 lg:grid-cols-2">
          {/* Pending Reading Reviews */}
          <Panel
            title="Pending Reading Reviews"
            count={extraData.pendingRecordings?.length ?? 0}
            href="/teacher/recordings"
            linkLabel="View all"
          >
            {pendingItems.length ? (
              <ul className="divide-y divide-slate-100">
                {pendingItems.map((rec: any) => {
                  const first = rec.students?.first_name || "Student";
                  const last = rec.students?.last_initial || "";
                  return (
                    <li key={rec.id} className="space-y-3 py-4 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-violet-50 text-xs font-bold text-violet-700">
                            {`${first[0] ?? ""}${last[0] ?? ""}`.toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#0F1F38]">
                              {first} {last}
                            </p>
                            <p className="flex items-center gap-1 text-xs text-slate-500">
                              <Mic className="h-3 w-3 text-slate-400" />
                              {rec.recorded_at
                                ? `Recorded ${new Date(rec.recorded_at).toLocaleDateString([], { month: "short", day: "numeric" })}`
                                : "Reading recording"}
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                            Pending
                          </span>
                          <Link
                            href="/teacher/recordings"
                            className="rounded-lg bg-[#0F2440] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
                          >
                            Review
                          </Link>
                        </div>
                      </div>
                      <AudioPlayer
                        compact
                        src={rec.playback_url || "/sample-reading-recording.wav"}
                        title="Reading Recording"
                      />
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyPanel
                icon={CheckCircle2}
                title="You’re all caught up"
                body="No reading recordings are waiting for review."
              />
            )}
          </Panel>

          {/* Class Star Goals & Active Missions */}
          <div className="grid gap-4">
            <Panel
              title="Classroom Star Goals"
              count={extraData.teacherRewards?.length ?? 0}
              href="/teacher/classes"
              linkLabel="Classes"
            >
              {rewardItems.length ? (
                <ul className="space-y-5">
                  {rewardItems.map((rw: any) => {
                    const target = rw.target_stars || 100;
                    const current = rw.current_stars || 0;
                    const pct = Math.round(Math.min(100, (current / target) * 100));
                    return (
                      <li key={rw.id}>
                        <div className="flex items-end justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#0F1F38]">{rw.title}</p>
                            {rw.classes?.name && (
                              <p className="truncate text-xs text-slate-500">{rw.classes.name}</p>
                            )}
                          </div>
                          <p className="flex shrink-0 items-center gap-1 text-sm font-bold text-[#0F1F38]">
                            <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                            {current}
                            <span className="font-medium text-slate-400">/ {target}</span>
                          </p>
                        </div>
                        <div className="mt-2.5 flex items-center gap-3">
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-500 transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="w-9 text-right text-xs font-semibold text-slate-500">{pct}%</span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <EmptyPanel icon={Star} title="No star goals yet" body="Set a class reward goal from Classes." />
              )}
            </Panel>

            <Panel
              title="Active Missions"
              count={extraData.activeMissions?.length ?? 0}
              href="/teacher/missions"
              linkLabel="Manage"
            >
              {missionItems.length ? (
                <ul className="divide-y divide-slate-100">
                  {missionItems.map((item: any) => {
                    const done = item.status === "completed";
                    return (
                      <li key={item.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-violet-50 text-violet-700">
                            <ClipboardCheck className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#0F1F38]">
                              {item.mission?.title || "Assigned Mission"}
                            </p>
                            <p className="flex items-center gap-1 truncate text-xs text-slate-500">
                              {item.class?.name || "Classroom"}
                              <span className="text-slate-300">·</span>
                              <Clock className="h-3 w-3 text-slate-400" />
                              {item.mission?.estimated_minutes || 12} min
                            </p>
                          </div>
                        </div>
                        <span
                          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
                            done ? "bg-emerald-50 text-emerald-700" : "bg-blue-50 text-blue-700"
                          }`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${done ? "bg-emerald-500" : "bg-blue-500"}`} />
                          {String(item.status ?? "active").replace(/_/g, " ")}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <EmptyPanel icon={ClipboardCheck} title="No missions assigned yet" body="Build or assign a mission to your class." />
              )}
            </Panel>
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
        const linkedTotal =
          Number(metrics.find((m) => m.label === "Linked Children")?.value) ||
          (extraData.children?.length ?? 0);
        const childTiles = [
          "bg-blue-50 text-blue-700",
          "bg-violet-50 text-violet-700",
          "bg-emerald-50 text-emerald-700",
          "bg-amber-50 text-amber-700",
          "bg-rose-50 text-rose-700",
        ];
        const statusMeta = (status: string) =>
          status === "reviewed"
            ? { label: "Approved", pill: "bg-emerald-50 text-emerald-700", dot: "bg-emerald-500" }
            : status === "retry_requested"
              ? { label: "Try again", pill: "bg-rose-50 text-rose-700", dot: "bg-rose-500" }
              : { label: "Awaiting teacher", pill: "bg-amber-50 text-amber-700", dot: "bg-amber-500" };

        return (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          {/* Linked Children */}
          <Panel title="My Children" count={linkedTotal} href="/parent/children" linkLabel="View all">
            {childItems.length ? (
              <ul className="-mx-2 space-y-1">
                {childItems.map((child: any, i: number) => (
                  <li key={child.id}>
                    <Link
                      href="/parent/children"
                      className="group flex items-center justify-between gap-3 rounded-xl px-2 py-2.5 transition hover:bg-slate-50"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold ${childTiles[i % childTiles.length]}`}
                        >
                          {child.first_name?.[0]}
                          {child.last_initial ?? ""}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#0F1F38]">
                            {child.first_name} {child.last_initial ?? ""}
                          </p>
                          <p className="truncate text-xs text-slate-500">
                            {child.classes?.name || "Classroom"}
                            <span className="mx-1 text-slate-300">·</span>
                            Grade {child.grade_level === 0 ? "K" : child.grade_level}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-[#0F1F38]" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="flex min-h-[9rem] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-4 py-6 text-center">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-blue-50 text-blue-600">
                  <UsersRound className="h-5 w-5" />
                </span>
                <p className="mt-3 text-sm font-semibold text-[#0F1F38]">No linked children yet</p>
                <p className="mt-0.5 text-xs text-slate-500">Use the invite code from your child’s teacher.</p>
                <Link
                  href="/parent/children"
                  className="mt-3 rounded-lg bg-[#0F2440] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                >
                  Link a child
                </Link>
              </div>
            )}
          </Panel>

          {/* Recent Reading Recordings */}
          <Panel title="Recent Recordings" href="/parent/recordings" linkLabel="View all">
            {recItems.length ? (
              <ul className="divide-y divide-slate-100">
                {recItems.map((rec: any) => {
                  const st = statusMeta(String(rec.review_status ?? "pending"));
                  return (
                    <li key={rec.id} className="space-y-3 py-4 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-amber-50 text-amber-700">
                            <Mic className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#0F1F38]">Reading recording</p>
                            <p className="text-xs text-slate-500">
                              {new Date(rec.recorded_at).toLocaleDateString([], {
                                weekday: "short",
                                month: "short",
                                day: "numeric",
                              })}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${st.pill}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
                          {st.label}
                        </span>
                      </div>
                      <AudioPlayer
                        compact
                        src={rec.playback_url || "/sample-reading-recording.wav"}
                        title="Voice Recording"
                      />
                      {rec.reviewer_feedback && (
                        <div className="rounded-xl bg-blue-50/60 px-3.5 py-2.5">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-700">
                            Teacher feedback
                          </p>
                          <p className="mt-0.5 text-sm leading-6 text-slate-700">{rec.reviewer_feedback}</p>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyPanel icon={Mic} title="No recordings yet" body="Your child’s reading clips will appear here." />
            )}
          </Panel>
        </div>
        );
      })()}

      {/* ================================================================= */}
      {/* 4. STORE OVERVIEW                                                 */}
      {/* ================================================================= */}
      {role === "store" && (() => {
        const goalItems = (extraData.sponsoredGoals ?? []).slice(0, 4);
        const info = extraData.storeInfo;
        const branches: any[] = extraData.myStores ?? (info ? [info] : []);
        const multiBranch = branches.length > 1;
        const checkIns = activities.slice(0, 5);
        const storeInitials = String(info?.name ?? "Store")
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((w: string) => w[0]?.toUpperCase())
          .join("");

        return (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          {/* Store Branch Profile */}
          <Panel
            title={multiBranch ? "Your Branches" : "Store Profile"}
            count={multiBranch ? branches.length : undefined}
            href="/store/profile"
            linkLabel={multiBranch ? "Manage" : "Edit"}
          >
            {info ? (
              <div>
                {multiBranch ? (
                  <ul className="divide-y divide-slate-100">
                    {branches.map((b: any) => (
                      <EntityRow
                        key={b.id}
                        name={b.name}
                        meta={b.address || "No address on file"}
                        metaIcon={MapPin}
                        tile="bg-emerald-50 text-emerald-700"
                        active
                      />
                    ))}
                  </ul>
                ) : (
                <>
                <div className="flex items-center gap-4">
                  <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-lg font-bold text-emerald-700 ring-1 ring-emerald-100">
                    {storeInitials}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-lg font-bold tracking-tight text-[#0F1F38]">{info.name}</p>
                    <span className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      Active partner
                    </span>
                  </div>
                </div>

                <dl className="mt-5 grid gap-3 rounded-xl bg-slate-50/70 p-4 text-sm">
                  {[
                    { icon: MapPin, label: "Address", value: info.address || "Not set" },
                    { icon: Clock, label: "Hours", value: info.business_hours || "Not set" },
                    { icon: UsersRound, label: "Manager", value: info.representative_name || "Not set" },
                  ].map(({ icon: RowIcon, label, value }) => (
                    <div key={label} className="flex items-start gap-3">
                      <RowIcon className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                      <dt className="w-20 shrink-0 text-slate-500">{label}</dt>
                      <dd className="min-w-0 font-medium text-[#0F1F38]">{value}</dd>
                    </div>
                  ))}
                </dl>
                </>
                )}

                <div className="mt-5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Recent check-ins
                    </p>
                    <Link
                      href="/store/check-in"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
                    >
                      <QrCode className="h-3.5 w-3.5" />
                      Check-in QR
                    </Link>
                  </div>
                  {checkIns.length ? (
                    <ol className="relative mt-3 space-y-3 before:absolute before:bottom-2 before:left-[13px] before:top-2 before:w-px before:bg-slate-200">
                      {checkIns.map((act, idx) => (
                        <li key={idx} className="relative flex items-center gap-3">
                          <span className="relative grid h-7 w-7 shrink-0 place-items-center rounded-full border border-emerald-200 bg-white text-emerald-600">
                            <QrCode className="h-3.5 w-3.5" />
                          </span>
                          <span className="flex-1 truncate text-sm font-medium text-[#0F1F38]">{act.title}</span>
                          <time className="shrink-0 text-xs text-slate-400">
                            {new Date(act.occurred_at).toLocaleDateString([], {
                              month: "short",
                              day: "numeric",
                            })}
                          </time>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p className="mt-3 rounded-xl border border-dashed border-slate-200 px-4 py-4 text-center text-xs text-slate-500">
                      No learner check-ins yet. Display your check-in QR at the entrance.
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <EmptyPanel icon={Building2} title="No store profile linked" body="Ask your program administrator to link your store." />
            )}
          </Panel>

          {/* Sponsored Classroom Goals */}
          <Panel
            title="Sponsored Classroom Goals"
            count={extraData.sponsoredGoals?.length ?? 0}
            href="/store/rewards"
            linkLabel="Rewards"
          >
            {goalItems.length ? (
              <ul className="space-y-5">
                {goalItems.map((rw: any) => {
                  const target = rw.target_stars || 100;
                  const current = rw.current_stars || 0;
                  const pct = Math.round(Math.min(100, (current / target) * 100));
                  return (
                    <li key={rw.id}>
                      <div className="flex items-end justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#0F1F38]">{rw.title}</p>
                          {rw.classes?.name && (
                            <p className="truncate text-xs text-slate-500">{rw.classes.name}</p>
                          )}
                        </div>
                        <p className="flex shrink-0 items-center gap-1 text-sm font-bold text-[#0F1F38]">
                          <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                          {current}
                          <span className="font-medium text-slate-400">/ {target}</span>
                        </p>
                      </div>
                      <div className="mt-2.5 flex items-center gap-3">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600 transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-9 text-right text-xs font-semibold text-slate-500">{pct}%</span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyPanel
                icon={Trophy}
                title="No sponsored goals yet"
                body="Sponsor a class reward to celebrate learners who visit your store."
              />
            )}
          </Panel>
        </div>
        );
      })()}
    </main>
  );
}
