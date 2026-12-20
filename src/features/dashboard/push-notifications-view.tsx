"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Bell,
  Send,
  Clock,
  CheckCircle2,
  AlertCircle,
  Smartphone,
  Trash2,
  Loader2,
  RefreshCw,
  Users,
  School,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { TableToolbar, TablePagination } from "@/components/ui/table-controls";

interface ClassOption {
  id: string;
  name: string;
  grade_level?: number;
  school_id?: string;
  schools?: { name?: string } | Array<{ name?: string }> | null;
}

interface SchoolOption {
  id: string;
  name: string;
}

interface NotificationRecord {
  id: string;
  sender_name: string | null;
  sender_role: string;
  target_type: string;
  target_id: string | null;
  target_label: string;
  title: string;
  body: string;
  notification_type: string;
  scheduled_for: string | null;
  status: "scheduled" | "sent" | "partial" | "failed";
  sent_count: number;
  failed_count: number;
  error_message: string | null;
  sent_at: string | null;
  created_at: string;
}

export function PushNotificationsView({ role }: { role: "admin" | "teacher" }) {
  const isAdmin = role === "admin";

  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [fcmConfigured, setFcmConfigured] = useState(true);
  const [stats, setStats] = useState({
    totalDevices: 0,
    iosDevices: 0,
    androidDevices: 0,
  });
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [schools, setSchools] = useState<SchoolOption[]>([]);
  const [history, setHistory] = useState<NotificationRecord[]>([]);

  // Composer state
  const [targetType, setTargetType] = useState<"all" | "school" | "class" | "role">(
    isAdmin ? "all" : "class"
  );
  const [targetId, setTargetId] = useState("");
  const [notificationType, setNotificationType] = useState<
    "announcement" | "lesson_reminder" | "mission_assigned"
  >("lesson_reminder");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [scheduleEnabled, setScheduleEnabled] = useState(false);
  const [scheduledFor, setScheduledFor] = useState("");

  const [feedback, setFeedback] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  // History search, filter & pagination
  const [historySearch, setHistorySearch] = useState("");
  const [historyStatusFilter, setHistoryStatusFilter] = useState("all");
  const [historyPage, setHistoryPage] = useState(1);
  const [historyPageSize, setHistoryPageSize] = useState(5);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/push-notifications", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load notifications");
      const data = (await res.json()) as {
        fcmConfigured: boolean;
        stats: { totalDevices: number; iosDevices: number; androidDevices: number };
        classes: ClassOption[];
        schools: SchoolOption[];
        history: NotificationRecord[];
      };
      setFcmConfigured(data.fcmConfigured);
      setStats(data.stats);
      setClasses(data.classes);
      setSchools(data.schools);
      setHistory(data.history);
      if (!isAdmin && data.classes.length > 0 && !targetId) {
        setTargetId(data.classes[0].id);
      }
    } catch (err) {
      setFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Could not load push notifications.",
      });
    } finally {
      setLoading(false);
    }
  }, [isAdmin, targetId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const resolveTargetLabel = (): string => {
    if (targetType === "all") return "All App Users";
    if (targetType === "school") {
      return schools.find((s) => s.id === targetId)?.name || "Selected School";
    }
    if (targetType === "class") {
      return classes.find((c) => c.id === targetId)?.name || "Selected Class";
    }
    if (targetType === "role") {
      if (targetId === "student") return "All Students";
      if (targetId === "parent") return "All Parents";
      if (targetId === "teacher") return "All Teachers";
    }
    return "Selected Group";
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!title.trim() || !body.trim()) {
      setFeedback({ kind: "error", text: "Please enter a title and message." });
      return;
    }
    if (targetType !== "all" && !targetId) {
      setFeedback({ kind: "error", text: "Please select a target group." });
      return;
    }

    setSending(true);
    try {
      const res = await fetch("/api/push-notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          body: body.trim(),
          targetType,
          targetId: targetType === "all" ? null : targetId,
          targetLabel: resolveTargetLabel(),
          notificationType,
          scheduledFor: scheduleEnabled && scheduledFor ? new Date(scheduledFor).toISOString() : null,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        notification?: NotificationRecord;
        dispatch?: { sent: number; failed: number; errorMessage?: string };
      };
      if (!res.ok) {
        throw new Error(data.error || "Failed to send push notification.");
      }

      if (data.notification?.status === "scheduled") {
        setFeedback({
          kind: "success",
          text: `Push notification scheduled for ${new Date(
            data.notification.scheduled_for!
          ).toLocaleString()}.`,
        });
      } else if (data.dispatch && data.dispatch.sent > 0) {
        setFeedback({
          kind: "success",
          text: `Delivered to ${data.dispatch.sent} device(s) with sound & vibration.`,
        });
      } else {
        setFeedback({
          kind: "error",
          text:
            data.dispatch?.errorMessage ||
            "Saved to history, but 0 active devices matched right now.",
        });
      }

      setTitle("");
      setBody("");
      setScheduleEnabled(false);
      setScheduledFor("");
      await loadData();
    } catch (err) {
      setFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Failed to send notification.",
      });
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/push-notifications?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setHistory((prev) => prev.filter((item) => item.id !== id));
      }
    } catch {
      // ignore
    }
  };

  const applyTemplate = (preset: { title: string; body: string; type: "lesson_reminder" | "mission_assigned" | "announcement" }) => {
    setTitle(preset.title);
    setBody(preset.body);
    setNotificationType(preset.type);
  };

  const hq = historySearch.trim().toLowerCase();
  const filteredHistory = history.filter((item) => {
    if (historyStatusFilter !== "all" && item.status !== historyStatusFilter) return false;
    if (!hq) return true;
    return (
      item.title.toLowerCase().includes(hq) ||
      item.body.toLowerCase().includes(hq) ||
      item.target_label.toLowerCase().includes(hq)
    );
  });
  const historyTotalPages = Math.max(1, Math.ceil(filteredHistory.length / historyPageSize));
  const safeHistoryPage = Math.min(historyPage, historyTotalPages);
  const pagedHistory = filteredHistory.slice(
    (safeHistoryPage - 1) * historyPageSize,
    safeHistoryPage * historyPageSize
  );

  return (
    <main className="page-shell space-y-5">
      {/* Compact Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4">
        <div>
          <p className="eyebrow">{isAdmin ? "A.L.M.A. administrator" : "Teacher portal"}</p>
          <h1 className="mt-0.5 text-2xl font-black tracking-tight text-[#0F1F38]">
            Push Notifications
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Send instant or scheduled push alerts to classes, schools, and families.
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          onClick={loadData}
          disabled={loading}
          className="h-9 rounded-lg border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {/* FCM status warning if service account env not yet set */}
      {!loading && !fcmConfigured && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <p className="font-bold">Firebase Server Key Required for Remote Push</p>
            <p className="mt-0.5 text-amber-900">
              Add <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">FIREBASE_SERVICE_ACCOUNT_JSON</code> in Vercel Environment Variables to deliver remote FCM pushes. On-device upcoming lesson reminders already work natively offline.
            </p>
          </div>
        </div>
      )}

      {/* Compact Metrics Strip */}
      <div className="grid gap-3.5 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Registered Devices</span>
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-blue-50 text-blue-600">
              <Smartphone className="h-3.5 w-3.5" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-black text-[#0F1F38]">
            {stats.totalDevices}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {stats.iosDevices} iOS · {stats.androidDevices} Android
          </p>
        </div>

        <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Targetable Classes</span>
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-emerald-50 text-emerald-600">
              <School className="h-3.5 w-3.5" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-black text-[#0F1F38]">
            {classes.length}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {isAdmin ? `${schools.length} active ${schools.length === 1 ? "school" : "schools"}` : "Your assigned classes"}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Notifications Logged</span>
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-violet-50 text-violet-600">
              <Bell className="h-3.5 w-3.5" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-black text-[#0F1F38]">
            {history.length}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {history.filter((h) => h.status === "scheduled").length} scheduled upcoming
          </p>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-semibold ${
            feedback.kind === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-rose-200 bg-rose-50 text-rose-900"
          }`}
        >
          {feedback.kind === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        {/* Compose Card */}
        <form
          onSubmit={handleSend}
          className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#0F1F38]">
                Compose Push Notification
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Delivered natively with sound & vibration—even when the app is closed or locked.
              </p>
            </div>
          </div>

          {/* Quick Templates */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                applyTemplate({
                  title: "Upcoming Lesson Starting Soon!",
                  body: "Time to explore the aisles! Your Cart2Class learning mission starts in 15 minutes.",
                  type: "lesson_reminder",
                })
              }
              className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50/70 px-3 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-100"
            >
              <Sparkles className="h-3 w-3" />
              Lesson Reminder
            </button>
            <button
              type="button"
              onClick={() =>
                applyTemplate({
                  title: "New Grocery Mission Ready!",
                  body: "A brand-new reading & math adventure has been assigned to your class. Open Cart2Class to begin!",
                  type: "mission_assigned",
                })
              }
              className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50/70 px-3 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
            >
              <Sparkles className="h-3 w-3" />
              New Mission
            </button>
          </div>

          {/* Target Audience */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-600">
                Send To
              </label>
              <select
                value={targetType}
                onChange={(e) => {
                  const next = e.target.value as typeof targetType;
                  setTargetType(next);
                  setTargetId("");
                }}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-[#0F1F38]"
              >
                {isAdmin && <option value="all">All App Users</option>}
                <option value="class">Specific Class Group</option>
                {isAdmin && <option value="school">Specific School</option>}
                {isAdmin && <option value="role">Specific Role</option>}
              </select>
            </div>

            {targetType === "class" && (
              <div>
                <label className="text-xs font-semibold text-slate-600">
                  Select Class
                </label>
                <select
                  value={targetId}
                  onChange={(e) => setTargetId(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-[#0F1F38]"
                >
                  <option value="">Choose a class...</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {targetType === "school" && (
              <div>
                <label className="text-xs font-semibold text-slate-600">
                  Select School
                </label>
                <select
                  value={targetId}
                  onChange={(e) => setTargetId(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-[#0F1F38]"
                >
                  <option value="">Choose a school...</option>
                  {schools.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {targetType === "role" && (
              <div>
                <label className="text-xs font-semibold text-slate-600">
                  Select Role
                </label>
                <select
                  value={targetId}
                  onChange={(e) => setTargetId(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-[#0F1F38]"
                >
                  <option value="">Choose a role...</option>
                  <option value="student">Students</option>
                  <option value="parent">Parents & Guardians</option>
                  <option value="teacher">Teachers</option>
                </select>
              </div>
            )}
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600">
              Notification Title
            </label>
            <input
              type="text"
              maxLength={100}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Upcoming Lesson Starts in 15 Minutes!"
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-[#0F1F38] focus:border-blue-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600">
              Message
            </label>
            <textarea
              rows={3}
              maxLength={280}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write a short, friendly message for students and families..."
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-800 focus:border-blue-500 focus:outline-hidden"
            />
          </div>

          {/* Schedule Toggle */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <label className="flex cursor-pointer items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-slate-500" />
                <span className="text-xs font-bold text-[#0F1F38]">
                  Schedule for later (optional)
                </span>
              </div>
              <input
                type="checkbox"
                checked={scheduleEnabled}
                onChange={(e) => setScheduleEnabled(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
            </label>

            {scheduleEnabled && (
              <input
                type="datetime-local"
                value={scheduledFor}
                onChange={(e) => setScheduledFor(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-[#0F1F38]"
              />
            )}
          </div>

          <Button
            type="submit"
            loading={false}
            disabled={sending}
            className="h-10 w-full rounded-lg bg-[#0F1F38] text-xs font-semibold text-white hover:bg-[#162C4E]"
          >
            {sending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : scheduleEnabled ? (
              <Clock className="mr-2 h-4 w-4" />
            ) : (
              <Send className="mr-2 h-4 w-4" />
            )}
            {sending
              ? "Sending..."
              : scheduleEnabled
                ? "Schedule Push Notification"
                : "Send Push Notification Now"}
          </Button>
        </form>

        {/* History Card */}
        <section className="flex flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
            <div>
              <h2 className="text-sm font-bold text-[#0F1F38]">
                Notification History
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Recent broadcasts, scheduled alerts, and delivery status.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
              <Users className="h-3 w-3" />
              {history.length}
            </span>
          </div>

          <TableToolbar
            search={historySearch}
            onSearchChange={(val) => {
              setHistorySearch(val);
              setHistoryPage(1);
            }}
            searchPlaceholder="Search title, message, target..."
            hasActiveFilters={Boolean(historySearch || historyStatusFilter !== "all")}
            onClearFilters={() => {
              setHistorySearch("");
              setHistoryStatusFilter("all");
              setHistoryPage(1);
            }}
          >
            <select
              value={historyStatusFilter}
              onChange={(e) => {
                setHistoryStatusFilter(e.target.value);
                setHistoryPage(1);
              }}
              className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 focus:border-blue-600 focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="sent">Sent</option>
              <option value="scheduled">Scheduled</option>
              <option value="partial">Partial</option>
              <option value="failed">Not Delivered</option>
            </select>
          </TableToolbar>

          <div className="flex-1 space-y-2.5 p-4">
            {loading ? (
              <div className="py-10 text-center text-xs text-slate-400">
                Loading notifications...
              </div>
            ) : pagedHistory.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 py-10 text-center">
                <Bell className="mx-auto h-6 w-6 text-slate-300" />
                <p className="mt-2 text-xs font-semibold text-slate-500">
                  {history.length === 0
                    ? "No push notifications sent yet"
                    : "No notifications match your search or filter"}
                </p>
              </div>
            ) : (
              pagedHistory.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200/90 bg-[#FAFBFD] p-3.5 space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#0F1F38] truncate">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600 line-clamp-2">
                        {item.body}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Delete record"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 font-bold ${
                        item.status === "sent"
                          ? "bg-emerald-100 text-emerald-800"
                          : item.status === "scheduled"
                            ? "bg-blue-100 text-blue-800"
                            : item.status === "partial"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      {item.status === "sent"
                        ? `Sent (${item.sent_count})`
                        : item.status === "scheduled"
                          ? "Scheduled"
                          : item.status === "partial"
                            ? `Partial (${item.sent_count}/${item.sent_count + item.failed_count})`
                            : "Not delivered"}
                    </span>
                    <span className="rounded-full bg-slate-200/70 px-2 py-0.5 font-semibold text-slate-700">
                      {item.target_label}
                    </span>
                    <span className="text-slate-400">
                      {item.scheduled_for && item.status === "scheduled"
                        ? `For ${new Date(item.scheduled_for).toLocaleString()}`
                        : new Date(item.created_at).toLocaleString()}
                    </span>
                  </div>

                  {item.error_message && (
                    <p className="text-[11px] font-medium text-rose-600">
                      {item.error_message}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>

          <TablePagination
            page={safeHistoryPage}
            pageSize={historyPageSize}
            totalItems={filteredHistory.length}
            onPageChange={setHistoryPage}
            onPageSizeChange={setHistoryPageSize}
            pageSizeOptions={[5, 10, 25]}
            itemLabel="Per page"
          />
        </section>
      </div>
    </main>
  );
}
