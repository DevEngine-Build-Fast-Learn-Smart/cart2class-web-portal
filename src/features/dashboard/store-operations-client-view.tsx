"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, KeyRound, Trophy, UsersRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SubmitButton } from "@/components/ui/button";
import { TableToolbar, TablePagination } from "@/components/ui/table-controls";
import { ImageUploadField } from "@/components/shared/image-upload-field";
import { EntityAvatar } from "@/components/shared/entity-avatar";
import {
  markStoreNotificationRead,
  saveRewardPreparation,
  transitionReward,
  updateStoreProfile,
} from "./workflow-actions";

type Row = Record<string, any>;

const formatDate = (value: string | null) =>
  value
    ? new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value))
    : "—";

const formatGrade = (grade: number) => (grade === 0 ? "Grade K" : `Grade ${grade}`);

export function StoreOperationsClientView({
  slug,
  profileName,
  participation = [],
  rewards = [],
  preparations = [],
  notifications = [],
  stores = [],
  hasError = false,
}: {
  slug: "participation" | "rewards" | "profile" | "notifications" | "settings";
  profileName: string;
  participation?: Row[];
  rewards?: Row[];
  preparations?: Row[];
  notifications?: Row[];
  stores?: Row[];
  hasError?: boolean;
}) {
  const [search, setSearch] = useState("");
  const [filterVal, setFilterVal] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const q = search.trim().toLowerCase();

  /* ========================================================================= */
  /* CLASS PARTICIPATION                                                       */
  /* ========================================================================= */
  if (slug === "participation") {
    const filtered = participation.filter((row) => {
      if (filterVal !== "all" && String(row.grade_level) !== filterVal) return false;
      if (!q) return true;
      return String(row.class_name ?? "").toLowerCase().includes(q);
    });
    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    const safePage = Math.min(page, totalPages);
    const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

    return (
      <main className="page-shell space-y-5">
        <div className="border-b border-slate-200/80 pb-4">
          <p className="eyebrow">Store partner portal</p>
          <h1 className="mt-0.5 text-2xl font-black tracking-tight text-navy">Class Participation</h1>
          <p className="mt-0.5 text-sm text-muted">
            Aggregate class-level store check-in counts.
          </p>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <TableToolbar
            search={search}
            onSearchChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            searchPlaceholder="Search class..."
            hasActiveFilters={Boolean(search || filterVal !== "all")}
            onClearFilters={() => {
              setSearch("");
              setFilterVal("all");
              setPage(1);
            }}
            resultCount={filtered.length}
            totalCount={participation.length}
          >
            <select
              value={filterVal}
              onChange={(e) => {
                setFilterVal(e.target.value);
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

          <div className="w-full overflow-x-auto">
            <table className="w-full table-fixed text-left text-[13px]">
              <thead className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="w-[38%] px-4 py-3">Classroom</th>
                  <th className="w-[18%] px-3 py-3">Grade</th>
                  <th className="w-[28%] px-3 py-3">Latest Check-in</th>
                  <th className="w-[16%] px-4 py-3 text-right">Check-ins</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {hasError ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-10 text-center text-xs text-slate-500">
                      Participation data is temporarily unavailable.
                    </td>
                  </tr>
                ) : paged.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-10 text-center text-xs text-slate-500">
                      {participation.length === 0 ? "No check-ins recorded yet." : "No classes match your filter."}
                    </td>
                  </tr>
                ) : (
                  paged.map((row) => (
                    <tr key={row.class_id} className="hover:bg-slate-50/70">
                      <td className="truncate px-4 py-3 font-bold text-[#0F1F38]">{row.class_name}</td>
                      <td className="px-3 py-3 text-xs font-semibold text-slate-600">
                        {formatGrade(row.grade_level)}
                      </td>
                      <td className="px-3 py-3 text-xs text-slate-500">
                        {formatDate(row.last_checkin_at)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className="inline-flex rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-bold text-teal-800">
                          {row.checkin_count}
                        </span>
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
            totalItems={filtered.length}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </div>
      </main>
    );
  }

  /* ========================================================================= */
  /* REWARDS                                                                   */
  /* ========================================================================= */
  if (slug === "rewards") {
    const preparedMap = new Map(preparations.map((item) => [item.reward_goal_id, item]));
    const filtered = rewards.filter((rw) => {
      if (filterVal !== "all" && rw.status !== filterVal) return false;
      if (!q) return true;
      return (
        String(rw.title ?? "").toLowerCase().includes(q) ||
        String(rw.description ?? "").toLowerCase().includes(q)
      );
    });
    const rewardPageSize = pageSize === 10 ? 6 : pageSize;
    const totalPages = Math.max(1, Math.ceil(filtered.length / rewardPageSize));
    const safePage = Math.min(page, totalPages);
    const paged = filtered.slice((safePage - 1) * rewardPageSize, safePage * rewardPageSize);

    return (
      <main className="page-shell space-y-5">
        <div className="border-b border-slate-200/80 pb-4">
          <p className="eyebrow">Store partner portal</p>
          <h1 className="mt-0.5 text-2xl font-black tracking-tight text-navy">Rewards</h1>
          <p className="mt-0.5 text-sm text-muted">
            Manage class reward commitments and pickup readiness.
          </p>
        </div>

        <section className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <TableToolbar
            search={search}
            onSearchChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            searchPlaceholder="Search rewards..."
            hasActiveFilters={Boolean(search || filterVal !== "all")}
            onClearFilters={() => {
              setSearch("");
              setFilterVal("all");
              setPage(1);
            }}
            resultCount={filtered.length}
            totalCount={rewards.length}
          >
            <select
              value={filterVal}
              onChange={(e) => {
                setFilterVal(e.target.value);
                setPage(1);
              }}
              className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 focus:border-blue-600 focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="ready">Ready</option>
              <option value="picked_up">Picked Up</option>
            </select>
          </TableToolbar>

          {paged.length > 0 ? (
            <div className="grid gap-3.5 p-4 lg:grid-cols-2">
              {paged.map((reward) => {
                const prep = preparedMap.get(reward.id);
                const pct = Math.min(
                  100,
                  Math.round(((reward.current_stars || 0) / Math.max(reward.target_stars || 100, 1)) * 100)
                );

                return (
                  <article
                    key={reward.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/90 bg-[#FAFBFD] p-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h2 className="truncate text-sm font-bold text-[#0F1F38]">{reward.title}</h2>
                          <p className="text-xs font-semibold text-amber-700">
                            {reward.current_stars} / {reward.target_stars} ★ ({pct}%)
                          </p>
                        </div>
                        <Badge tone={reward.status === "ready" || reward.status === "picked_up" ? "green" : "blue"}>
                          {String(reward.status).replace("_", " ")}
                        </Badge>
                      </div>

                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                        <div className="h-1.5 rounded-full bg-brand" style={{ width: `${pct}%` }} />
                      </div>
                    </div>

                    <form action={saveRewardPreparation} className="space-y-2">
                      <input type="hidden" name="rewardId" value={reward.id} />
                      <textarea
                        name="preparationNote"
                        defaultValue={prep?.preparation_note ?? ""}
                        rows={2}
                        placeholder="Optional preparation or pickup note..."
                        className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs text-[#0F1F38] focus:border-blue-600 focus:outline-none"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <SubmitButton className="h-7 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-navy hover:bg-slate-50">
                          Save Note
                        </SubmitButton>
                        {reward.status === "active" && reward.current_stars >= reward.target_stars && (
                          <span className="text-[11px] font-semibold text-emerald-700">Goal reached</span>
                        )}
                        {reward.status === "picked_up" && (
                          <span className="text-[11px] text-teal-700">Picked up {formatDate(reward.picked_up_at)}</span>
                        )}
                      </div>
                    </form>

                    {reward.status === "active" && reward.current_stars >= reward.target_stars && (
                      <form action={transitionReward}>
                        <input type="hidden" name="rewardId" value={reward.id} />
                        <input type="hidden" name="action" value="ready" />
                        <SubmitButton className="h-8 w-full rounded-lg bg-[#0F2440] text-xs font-semibold text-white hover:bg-slate-800">
                          Mark Ready for Pickup
                        </SubmitButton>
                      </form>
                    )}
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="p-10 text-center">
              <Trophy className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-2 text-xs font-semibold text-slate-500">
                {rewards.length === 0 ? "No reward commitments assigned yet." : "No rewards match your filter."}
              </p>
            </div>
          )}

          <TablePagination
            page={safePage}
            pageSize={rewardPageSize}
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

  /* ========================================================================= */
  /* NOTIFICATIONS                                                             */
  /* ========================================================================= */
  if (slug === "notifications") {
    const filtered = notifications.filter((notice) => {
      if (filterVal === "unread" && notice.read_at) return false;
      if (filterVal === "read" && !notice.read_at) return false;
      if (!q) return true;
      return (
        String(notice.title ?? "").toLowerCase().includes(q) ||
        String(notice.body ?? "").toLowerCase().includes(q)
      );
    });
    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    const safePage = Math.min(page, totalPages);
    const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

    return (
      <main className="page-shell space-y-5">
        <div className="border-b border-slate-200/80 pb-4">
          <p className="eyebrow">Store partner portal</p>
          <h1 className="mt-0.5 text-2xl font-black tracking-tight text-navy">Notifications</h1>
          <p className="mt-0.5 text-sm text-muted">
            Reward alerts and program updates for your store.
          </p>
        </div>

        <section className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <TableToolbar
            search={search}
            onSearchChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            searchPlaceholder="Search notifications..."
            hasActiveFilters={Boolean(search || filterVal !== "all")}
            onClearFilters={() => {
              setSearch("");
              setFilterVal("all");
              setPage(1);
            }}
            resultCount={filtered.length}
            totalCount={notifications.length}
          >
            <select
              value={filterVal}
              onChange={(e) => {
                setFilterVal(e.target.value);
                setPage(1);
              }}
              className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 focus:border-blue-600 focus:outline-none"
            >
              <option value="all">All</option>
              <option value="unread">Unread</option>
              <option value="read">Read</option>
            </select>
          </TableToolbar>

          {paged.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {paged.map((notice) => (
                <article
                  key={notice.id}
                  className={`flex flex-wrap items-start justify-between gap-3 px-4 py-3.5 ${
                    !notice.read_at ? "bg-blue-50/30" : ""
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h2 className="truncate text-sm font-bold text-[#0F1F38]">{notice.title}</h2>
                      {!notice.read_at && <Badge tone="blue">New</Badge>}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600">{notice.body}</p>
                    <p className="mt-1 text-[11px] text-slate-400">{formatDate(notice.created_at)}</p>
                  </div>
                  {!notice.read_at && (
                    <form action={markStoreNotificationRead}>
                      <input type="hidden" name="notificationId" value={notice.id} />
                      <SubmitButton className="h-7 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-blue-700 hover:bg-blue-50">
                        Mark Read
                      </SubmitButton>
                    </form>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <div className="p-10 text-center">
              <Bell className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-2 text-xs font-semibold text-slate-500">
                {notifications.length === 0 ? "No notifications yet." : "No notifications match your filter."}
              </p>
            </div>
          )}

          <TablePagination
            page={safePage}
            pageSize={pageSize}
            totalItems={filtered.length}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </section>
      </main>
    );
  }

  /* ========================================================================= */
  /* ACCOUNT SETTINGS                                                          */
  /* ========================================================================= */
  if (slug === "settings") {
    return (
      <main className="page-shell space-y-5">
        <div className="border-b border-slate-200/80 pb-4">
          <p className="eyebrow">Store partner portal</p>
          <h1 className="mt-0.5 text-2xl font-black tracking-tight text-navy">Account Settings</h1>
          <p className="mt-0.5 text-sm text-muted">Manage your Store Partner login and password.</p>
        </div>

        <section className="max-w-lg rounded-xl border border-slate-200/90 bg-white p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#0F1F38]">{profileName}</h2>
              <p className="text-xs text-slate-500">Store Partner account</p>
            </div>
            <Badge tone="green">Active</Badge>
          </div>
          <div className="border-t border-slate-100 pt-3">
            <Link
              href="/forgot-password"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-navy transition hover:bg-slate-50"
            >
              <KeyRound className="h-3.5 w-3.5 text-slate-500" /> Change Password
            </Link>
          </div>
        </section>
      </main>
    );
  }

  /* ========================================================================= */
  /* STORE PROFILE                                                             */
  /* ========================================================================= */
  return (
    <main className="page-shell space-y-5">
      <div className="border-b border-slate-200/80 pb-4">
        <p className="eyebrow">Store partner portal</p>
        <h1 className="mt-0.5 text-2xl font-black tracking-tight text-navy">Store Profile</h1>
        <p className="mt-0.5 text-sm text-muted">Update your branch contact details, hours, and logo.</p>
      </div>

      {stores.length > 0 ? (
        <div className="space-y-4">
          {stores.map((store) => (
            <form
              key={store.id}
              action={updateStoreProfile}
              className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-2xs space-y-4"
            >
              <input type="hidden" name="storeId" value={store.id} />
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-3">
                  <EntityAvatar src={store.logo_url} alt={store.name} kind="store" size="md" shape="square" />
                  <div>
                    <h2 className="text-sm font-bold text-[#0F1F38]">{store.name}</h2>
                    <p className="text-xs text-slate-500">Branch contact &amp; hours</p>
                  </div>
                </div>
                <SubmitButton className="h-8 rounded-lg bg-[#0F2440] px-3.5 text-xs font-semibold text-white hover:bg-slate-800">
                  Save Profile
                </SubmitButton>
              </div>

              <div className="grid gap-3 md:grid-cols-3">
                <label className="text-xs font-semibold text-slate-700">
                  Representative
                  <input
                    name="representativeName"
                    defaultValue={store.representative_name ?? ""}
                    placeholder="e.g. Store Manager"
                    className="mt-1 block h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-normal"
                  />
                </label>
                <label className="text-xs font-semibold text-slate-700">
                  Contact Email
                  <input
                    name="contactEmail"
                    type="email"
                    defaultValue={store.contact_email ?? ""}
                    placeholder="partner@store.com"
                    className="mt-1 block h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-normal"
                  />
                </label>
                <label className="text-xs font-semibold text-slate-700">
                  Business Hours
                  <input
                    name="businessHours"
                    defaultValue={store.business_hours ?? ""}
                    placeholder="e.g. 8:00 AM - 9:00 PM"
                    className="mt-1 block h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-normal"
                  />
                </label>
                <label className="text-xs font-semibold text-slate-700 md:col-span-3">
                  Branch Address
                  <input
                    name="address"
                    defaultValue={store.address ?? ""}
                    placeholder="Street address, city, state"
                    className="mt-1 block h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-normal"
                  />
                </label>
                <div className="md:col-span-3">
                  <ImageUploadField
                    label="Store Logo (optional)"
                    fileInputName="logoFile"
                    urlInputName="logoUrl"
                    initialUrl={store.logo_url || null}
                    shape="square"
                    helpText="Max 5MB"
                  />
                </div>
              </div>
            </form>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <UsersRound className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-2 text-sm font-bold text-navy">No store linked</p>
          <p className="mt-1 text-xs text-muted">Ask an administrator to link your account to a partner store.</p>
        </div>
      )}
    </main>
  );
}
