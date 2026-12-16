"use client";

import { useState, useEffect } from "react";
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
} from "lucide-react";
import { roleAccents, roleLabels } from "@/lib/constants/roles";
import type { Profile, Role } from "@/types/domain";
import { Button } from "@/components/ui/button";
import { updateMyProfile } from "@/features/authentication/profile-actions";

type QuickActionItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  primary?: boolean;
};

const quickActions: Record<Role, QuickActionItem[]> = {
  admin: [
    { label: "Add School", href: "/admin/schools", icon: School },
    { label: "Enroll Student", href: "/admin/users", icon: UserPlus },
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
    { label: "Store QR", href: "/store/barcodes", icon: Plus },
  ],
};

const sectionTitles: Record<string, string> = {
  schools: "Schools & Classes",
  users: "Users & Students",
  stores: "Partner Stores",
  missions: "Missions",
  barcodes: "QR & Barcodes",
  library: "Mission Library",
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

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setDisplayName(profile.display_name);
    setAvatarUrl(profile.avatar_url || "");
    setPreviewAvatar(profile.avatar_url || "");
  }, [profile.display_name, profile.avatar_url]);

  const slug = pathname.split("/").filter(Boolean)[1];
  const currentTitle = slug ? sectionTitles[slug] ?? slug : "Overview";

  const initials = displayName
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError(null);
    const file = e.target.files?.[0];
    if (!file) return;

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
          onClick={() => setShowNotificationModal(true)}
          className="relative grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-slate-200/90 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-[#0F1F38] focus:outline-none"
        >
          <Bell className="h-4 w-4" />
          <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-amber-500" />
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
          <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
            <div className="relative z-[10000] max-w-md w-full bg-white rounded-2xl shadow-xl border border-slate-200 p-6 sm:p-7 text-center space-y-4 my-auto">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-amber-50 text-amber-600 border border-amber-200/80">
                <Bell className="h-6 w-6" />
              </div>

              <div>
                <h2 className="text-lg font-bold text-[#0F1F38]">
                  Notifications Coming Soon
                </h2>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  You&apos;re all caught up! Real-time alerts for store check-ins,
                  mission submissions, and class star rewards will appear here.
                </p>
              </div>

              <div className="pt-1">
                <Button
                  onClick={() => setShowNotificationModal(false)}
                  className="w-full bg-[#0F2440] hover:bg-slate-800 text-white font-semibold py-2.5 rounded-xl"
                >
                  Got it
                </Button>
              </div>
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
