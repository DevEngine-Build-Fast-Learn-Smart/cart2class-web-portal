"use client";

import { useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Upload,
  Link2,
  X,
  Check,
  AlertCircle,
  Shield,
  Mail,
  Plus,
  School,
  UserPlus,
  Store,
  ClipboardPlus,
  QrCode,
  BookOpenCheck,
  ClipboardCheck,
  LibraryBig,
  type LucideIcon,
  Trophy,
} from "lucide-react";
import { roleAccents, roleLabels } from "@/lib/constants/roles";
import type { Profile, Role } from "@/types/domain";
import { Button } from "@/components/ui/button";
import { updateMyProfile } from "@/features/authentication/profile-actions";
import { compressImage } from "@/lib/utils/image-compression";

type QuickActionItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  primary?: boolean;
};

const quickActions: Record<Role, QuickActionItem[]> = {
  admin: [
    { label: "Add School", href: "/admin/schools", icon: School },
    { label: "Enroll Student", href: "/admin/students", icon: UserPlus },
    { label: "Add Store", href: "/admin/stores", icon: Store },
    {
      label: "Build Mission",
      href: "/admin/missions?tab=builder",
      icon: ClipboardPlus,
      primary: true,
    },
  ],
  teacher: [
    { label: "Add Student", href: "/teacher/students", icon: UserPlus },
    { label: "Classes", href: "/teacher/classes", icon: School },
    { label: "QR Cards", href: "/teacher/barcodes", icon: QrCode },
    {
      label: "Build Mission",
      href: "/teacher/missions",
      icon: ClipboardPlus,
      primary: true,
    },
  ],
  parent: [
    { label: "Link Child", href: "/parent/children", icon: UserPlus, primary: true },
    { label: "Progress", href: "/parent/progress", icon: ClipboardCheck },
    { label: "Recordings", href: "/parent/recordings", icon: BookOpenCheck },
  ],
  store: [
    { label: "Check-in QR", href: "/store/check-in", icon: QrCode, primary: true },
    { label: "Products", href: "/store/products", icon: LibraryBig },
    { label: "Rewards", href: "/store/rewards", icon: Trophy },
  ],
};

const sectionTitles: Record<string, string> = {
  schools: "Schools",
  users: "Users",
  stores: "Partner Stores",
  missions: "Missions",
  barcodes: "QR & Barcodes",
  library: "Mission Library",
  assets: "Library",
  reviews: "Review Queue",
  reports: "Reports",
  legal: "Legal & Policies",
  "deletion-requests": "Deletion Requests",
  "audit-logs": "Audit Logs",
  settings: "Settings",
  classes: "Classes",
  students: "Students & QR Cards",
  recordings: "Recordings",
  children: "My Children",
  progress: "Mission Progress",
  leaderboard: "Class Leaderboard",
  "check-in": "Check-in QR",
  products: "Products",
  participation: "Class Participation",
  rewards: "Rewards",
  profile: "Store Profile",
  notifications: "Notifications",
};

interface FeedItem {
  id: string;
  title: string;
  body: string;
  notification_type: string;
  target_label: string;
  sender_name: string | null;
  sender_role: string;
  created_at: string;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

export function PortalHeaderActions({
  role,
  profile,
}: {
  role: Role;
  profile: Profile;
}) {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [displayName, setDisplayName] = useState(profile.display_name);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url || "");
  const [previewAvatar, setPreviewAvatar] = useState(profile.avatar_url || "");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [feedLoading, setFeedLoading] = useState(true);
  const [lastSeen, setLastSeen] = useState<number>(0);

  const seenKey = `cart2class_notif_seen_${profile.id}`;

  const loadFeed = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications/feed", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { items?: FeedItem[] };
      setFeed(data.items ?? []);
    } catch {
      // offline-safe
    } finally {
      setFeedLoading(false);
    }
  }, []);

  useEffect(() => {
    setMounted(true);
    try {
      setLastSeen(Number(localStorage.getItem(seenKey)) || 0);
    } catch {
      // ignore
    }
  }, [seenKey]);

  useEffect(() => {
    loadFeed();
    const timer = setInterval(loadFeed, 60000);
    const onFocus = () => loadFeed();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [loadFeed]);

  const unreadCount = feed.filter(
    (n) => new Date(n.created_at).getTime() > lastSeen
  ).length;

  const markAllRead = () => {
    const now = Date.now();
    setLastSeen(now);
    try {
      localStorage.setItem(seenKey, String(now));
    } catch {
      // ignore
    }
  };

  const openNotifications = () => {
    setShowNotificationModal(true);
    loadFeed();
  };

  useEffect(() => {
    setDisplayName(profile.display_name);
    setAvatarUrl(profile.avatar_url || "");
    setPreviewAvatar(profile.avatar_url || "");
  }, [profile.display_name, profile.avatar_url]);

  const slug = pathname.split("/").filter(Boolean)[1];
  const currentTitle = slug
    ? role === "admin" && slug === "students"
      ? "Students"
      : (sectionTitles[slug] ?? slug)
    : "Overview";

  const initials = displayName
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError(null);
    const picked = e.target.files?.[0];
    if (!picked) return;
    const file = await compressImage(picked, { maxDimension: 512 });

    if (file.size > 5 * 1024 * 1024) {
      setFileError(
        "File exceeds the 5MB size limit. Please choose a smaller photo."
      );
      return;
    }

    setSelectedFile(file);
    const objectUrl = URL.createObjectURL(file);
    setPreviewAvatar(objectUrl);
  };

  const handleUrlChange = (url: string) => {
    setAvatarUrl(url);
    if (!selectedFile) {
      setPreviewAvatar(url);
    }
  };

  const actions = quickActions[role];

  return (
    <div className="flex flex-1 items-center justify-between gap-3 min-w-0">
      {/* Left: Clean Page Title */}
      <div className="hidden lg:flex items-center gap-2 min-w-0">
        <span className="text-sm font-bold text-[#0F1F38] truncate">
          {currentTitle}
        </span>
      </div>

      {/* Center / Right: Direct Separated Quick Action Buttons + Controls */}
      <div className="ml-auto flex items-center gap-2 min-w-0">
        <div className="hidden md:flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          {actions.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.href}
                href={action.href}
                className={
                  action.primary
                    ? "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-[#0F2440] px-3 text-xs font-semibold text-white shadow-2xs transition hover:bg-slate-800"
                    : "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200/90 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 hover:text-[#0F1F38]"
                }
              >
                <Icon
                  className={`h-3.5 w-3.5 ${
                    action.primary ? "text-slate-200" : "text-slate-500"
                  }`}
                />
                <span>{action.label}</span>
              </Link>
            );
          })}
        </div>

        <span
          aria-hidden="true"
          className="hidden md:block h-5 w-px bg-slate-200 mx-0.5 shrink-0"
        />

        {/* Notification Bell Button */}
        <button
          type="button"
          aria-label="Notifications"
          onClick={openNotifications}
          className="relative grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-slate-200/90 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-[#0F1F38] focus:outline-none"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute -right-1.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>

        {/* Clean Profile Chip */}
        <button
          type="button"
          onClick={() => {
            setPreviewAvatar(avatarUrl);
            setSelectedFile(null);
            setFileError(null);
            setShowProfileModal(true);
          }}
          className="flex h-9 shrink-0 items-center gap-2 rounded-lg border border-slate-200/90 bg-white pl-1.5 pr-2.5 transition hover:bg-slate-50 focus:outline-none"
          title={`Edit Profile (${displayName})`}
        >
          <span className="relative grid h-6 w-6 place-items-center rounded-md overflow-hidden bg-slate-100 shrink-0">
            {previewAvatar ? (
              <img
                src={previewAvatar}
                alt={displayName}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
                onError={() => setPreviewAvatar("")}
              />
            ) : (
              <span
                className="grid h-full w-full place-items-center text-[10px] font-bold text-white"
                style={{ backgroundColor: roleAccents[role] }}
              >
                {initials}
              </span>
            )}
          </span>
          <span className="hidden sm:inline max-w-[110px] truncate text-xs font-semibold text-[#0F1F38]">
            {displayName.split(" ")[0]}
          </span>
        </button>
      </div>

      {/* 1. NOTIFICATIONS MODAL */}
      {mounted &&
        showNotificationModal &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-start justify-end bg-slate-900/30 p-3 sm:p-4 sm:pt-[68px]"
            onClick={() => setShowNotificationModal(false)}
          >
            <div
              className="relative z-[10000] flex max-h-[80vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
                <div>
                  <h2 className="text-sm font-bold text-[#0F1F38]">Notifications</h2>
                  <p className="text-[11px] text-slate-500">
                    {unreadCount > 0 ? `${unreadCount} new` : "You're all caught up"}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-50"
                    >
                      Mark all read
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label="Close notifications"
                    onClick={() => setShowNotificationModal(false)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto">
                {feedLoading ? (
                  <p className="px-5 py-10 text-center text-xs text-slate-400">
                    Loading notifications...
                  </p>
                ) : feed.length === 0 ? (
                  <div className="px-5 py-12 text-center">
                    <div className="mx-auto grid h-11 w-11 place-items-center rounded-xl border border-amber-200/80 bg-amber-50 text-amber-600">
                      <Bell className="h-5 w-5" />
                    </div>
                    <p className="mt-3 text-sm font-semibold text-[#0F1F38]">
                      No notifications yet
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Announcements and lesson reminders will appear here.
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {feed.map((item) => {
                      const isNew = new Date(item.created_at).getTime() > lastSeen;
                      return (
                        <li
                          key={item.id}
                          className={`flex gap-3 px-5 py-3.5 ${isNew ? "bg-blue-50/40" : ""}`}
                        >
                          <span
                            className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg ${
                              item.notification_type === "lesson_reminder"
                                ? "bg-amber-50 text-amber-600"
                                : item.notification_type === "mission_assigned"
                                  ? "bg-emerald-50 text-emerald-600"
                                  : "bg-blue-50 text-blue-600"
                            }`}
                          >
                            <Bell className="h-4 w-4" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-[13px] font-bold leading-snug text-[#0F1F38]">
                                {item.title}
                              </p>
                              {isNew && (
                                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-blue-600" />
                              )}
                            </div>
                            <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                              {item.body}
                            </p>
                            <p className="mt-1 text-[11px] text-slate-400">
                              {item.sender_name || "Cart2Class"} · {timeAgo(item.created_at)}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {(role === "admin" || role === "teacher") && (
                <div className="border-t border-slate-100 bg-[#FAFBFD] p-3">
                  <Link
                    href={`/${role}/notifications`}
                    onClick={() => setShowNotificationModal(false)}
                    className="flex h-9 w-full items-center justify-center rounded-lg bg-[#0F2440] text-xs font-semibold text-white transition hover:bg-slate-800"
                  >
                    Send or manage notifications
                  </Link>
                </div>
              )}
            </div>
          </div>,
          document.body
        )}

      {/* 2. PROFILE SETTINGS MODAL */}
      {mounted &&
        showProfileModal &&
        createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 sm:p-6 overflow-y-auto">
            <div className="relative z-[10000] max-w-lg w-full max-h-[90vh] overflow-y-auto overflow-x-hidden my-auto bg-white rounded-2xl shadow-xl border border-slate-200 p-6 sm:p-7 space-y-5">
              <div className="flex items-start justify-between border-b border-slate-200 pb-4">
                <div>
                  <span className="text-[11px] font-bold tracking-wider text-blue-700 uppercase">
                    My Account
                  </span>
                  <h2 className="text-xl font-bold text-[#0F1F38] mt-0.5">
                    Profile Settings
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowProfileModal(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#0F1F38] transition"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {successToast && (
                <div className="flex items-center gap-2.5 rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs font-semibold text-emerald-800">
                  <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>{successToast}</span>
                </div>
              )}

              {fileError && (
                <div className="flex items-center gap-2.5 rounded-xl bg-rose-50 border border-rose-200 p-3.5 text-xs font-semibold text-rose-800">
                  <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
                  <span>{fileError}</span>
                </div>
              )}

              <form
                action={async (fd) => {
                  setFileError(null);
                  setIsSaving(true);
                  if (selectedFile) {
                    fd.set("avatarFile", selectedFile);
                  }
                  const res = await updateMyProfile(fd);
                  setIsSaving(false);
                  if (res?.error) {
                    setFileError(res.error);
                  } else {
                    setDisplayName(res.displayName || displayName);
                    if (res.avatarUrl) {
                      setAvatarUrl(res.avatarUrl);
                      setPreviewAvatar(res.avatarUrl);
                    }
                    setSuccessToast("Profile successfully updated!");
                    setTimeout(() => {
                      setSuccessToast(null);
                      setShowProfileModal(false);
                    }, 1200);
                  }
                }}
                className="space-y-4"
              >
                <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50/80 p-4">
                  <div className="relative h-16 w-16 shrink-0 rounded-xl overflow-hidden border border-slate-200 bg-white flex items-center justify-center">
                    {previewAvatar ? (
                      <img
                        src={previewAvatar}
                        alt={displayName}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                        onError={() => setPreviewAvatar("")}
                      />
                    ) : (
                      <span
                        className="grid h-full w-full place-items-center text-lg font-bold text-white"
                        style={{ backgroundColor: roleAccents[role] }}
                      >
                        {initials}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1 flex-1 min-w-0">
                    <p className="text-xs font-bold text-[#0F1F38]">Profile Photo</p>
                    <p className="text-[11px] text-slate-500">
                      Upload local image (Max 5MB) or enter URL
                    </p>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <label className="cursor-pointer inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F1F38] bg-white border border-slate-300 hover:bg-slate-50 px-3 py-1.5 rounded-lg transition">
                        <Upload className="h-3.5 w-3.5 text-blue-700" /> Upload Photo
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/svg+xml,image/webp"
                          className="hidden"
                          onChange={handleFileChange}
                        />
                      </label>

                      {previewAvatar && (
                        <button
                          type="button"
                          onClick={() => {
                            setAvatarUrl("");
                            setPreviewAvatar("");
                            setSelectedFile(null);
                          }}
                          className="text-xs font-semibold text-rose-600 hover:underline px-2 py-1.5"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <label className="block text-xs font-semibold text-slate-600">
                  Or Paste Image Link
                  <div className="relative mt-1">
                    <Link2 className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      name="avatarUrl"
                      value={avatarUrl}
                      onChange={(e) => handleUrlChange(e.target.value)}
                      placeholder="https://example.com/photo.png"
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-xs text-[#0F1F38] focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </label>

                <label className="block text-sm font-semibold text-[#0F1F38]">
                  Full Name / Display Name
                  <input
                    required
                    name="displayName"
                    defaultValue={displayName}
                    className="mt-1 block h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal text-[#0F1F38] focus:border-blue-600 focus:outline-none"
                  />
                </label>

                <label className="block text-sm font-semibold text-[#0F1F38]">
                  Email Address
                  <div className="relative mt-1">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <input
                      disabled
                      value={profile.email || "Managed by Admin"}
                      className="block h-10 w-full rounded-lg border border-slate-200 bg-slate-100 pl-9 pr-3 text-sm text-slate-500 cursor-not-allowed"
                    />
                  </div>
                  <span className="text-[11px] text-slate-500 mt-1 block">
                    Email address is managed by A.L.M.A. administration.
                  </span>
                </label>

                <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200/80 text-xs">
                  <span className="font-semibold text-slate-600">Portal Access Level</span>
                  <span className="font-bold text-blue-700 uppercase tracking-wider flex items-center gap-1">
                    <Shield className="h-3.5 w-3.5" /> {roleLabels[role]}
                  </span>
                </div>

                <div className="flex gap-3 pt-3 border-t border-slate-200">
                  <Button
                    type="submit"
                    loading={isSaving}
                    disabled={isSaving}
                    className="flex-1 bg-[#0F2440] hover:bg-slate-800 text-white font-semibold h-10 rounded-lg"
                  >
                    {isSaving ? "Saving..." : "Save Profile Changes"}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setShowProfileModal(false)}
                    className="h-10 px-4 rounded-lg"
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
