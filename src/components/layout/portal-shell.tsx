"use client";

import { useState } from "react";
import Link from "next/link";
import { LogOut, Menu, X } from "lucide-react";
import { logout } from "@/features/authentication/actions";
import { roleAccents, roleLabels } from "@/lib/constants/roles";
import type { Profile, Role } from "@/types/domain";
import { SidebarNavigation } from "./sidebar-navigation";
import { BrandLogo, BrandName } from "@/components/shared/brand-logo";
import { PortalHeaderActions } from "./portal-header-actions";
import { SubmitButton } from "@/components/ui/button";

export function PortalShell({
  children,
  role,
  profile,
}: {
  children: React.ReactNode;
  role: Role;
  profile: Profile;
}) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const initials = profile.display_name
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2);

  return (
    <div className="min-h-screen bg-[#F8FAFC] lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
      {/* 1. CLEAN DOCKED LIGHT SIDEBAR (Desktop) */}
      <aside className="hidden lg:flex flex-col h-screen sticky top-0 bg-white border-r border-slate-200/90 text-slate-700 overflow-hidden">
        {/* Brand Header */}
        <div className="flex h-16 shrink-0 items-center border-b border-slate-200/80 px-5">
          <Link
            href={`/${role}`}
            className="flex items-center gap-2.5 min-w-0 group"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-xl border border-slate-200/90 bg-white p-1 shadow-2xs">
              <BrandLogo width={32} height={32} priority />
            </span>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-[15px] font-extrabold tracking-tight text-[#0F1F38]">
                <BrandName />
              </p>
              <p className="truncate text-[11px] font-semibold text-slate-500">
                {roleLabels[role]}
              </p>
            </div>
          </Link>
        </div>

        {/* Navigation Items */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden scrollbar-none px-3 py-4">
          <SidebarNavigation role={role} />
        </div>

        {/* Bottom User Profile & Sign Out */}
        <div className="shrink-0 border-t border-slate-200/80 bg-[#FAFBFD] p-3 space-y-2">
          <div className="flex items-center gap-2.5 rounded-xl px-2 py-1.5">
            <div className="relative h-8 w-8 shrink-0 rounded-lg overflow-hidden border border-slate-200 grid place-items-center bg-white">
              {profile.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={profile.display_name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <span
                  className="grid h-full w-full place-items-center text-xs font-bold text-white"
                  style={{ backgroundColor: roleAccents[role] }}
                >
                  {initials}
                </span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-[#0F1F38] truncate leading-tight">
                {profile.display_name}
              </p>
              <p className="text-[11px] text-slate-500 truncate mt-0.5">
                {profile.email || "Active Account"}
              </p>
            </div>
          </div>

          <form action={logout}>
            <input type="hidden" name="role" value={role} />
            <SubmitButton
              loadingText="Signing out…"
              className="flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-slate-200/90 bg-white text-xs font-semibold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </SubmitButton>
          </form>
        </div>
      </aside>

      {/* 2. MOBILE RESPONSIVE DRAWER */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-50 flex flex-col w-[272px] h-full bg-white border-r border-slate-200 shadow-2xl text-slate-700 overflow-hidden">
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200/80 px-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-xl border border-slate-200 bg-white p-1">
                  <BrandLogo width={32} height={32} />
                </span>
                <div className="min-w-0 leading-tight">
                  <p className="truncate text-[15px] font-extrabold text-[#0F1F38]">
                    <BrandName />
                  </p>
                  <p className="truncate text-[11px] font-semibold text-slate-500">
                    {roleLabels[role]}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#0F1F38]"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overflow-x-hidden scrollbar-none px-3 py-4">
              <SidebarNavigation
                role={role}
                onNavigate={() => setMobileNavOpen(false)}
              />
            </div>

            <div className="shrink-0 border-t border-slate-200/80 bg-[#FAFBFD] p-3">
              <form action={logout}>
                <input type="hidden" name="role" value={role} />
                <SubmitButton
                  loadingText="Signing out…"
                  className="flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </SubmitButton>
              </form>
            </div>
          </aside>
        </div>
      )}

      {/* 3. MAIN WORKSPACE AREA WITH CLEAN DOCKED TOP HEADER */}
      <div className="min-w-0 flex flex-col overflow-x-clip">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/95 backdrop-blur-md px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-[#0F1F38] focus:outline-none"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link href={`/${role}`} className="flex items-center gap-2 shrink-0">
              <span className="grid h-8 w-8 place-items-center overflow-hidden rounded-lg bg-white border border-slate-200 p-0.5">
                <BrandLogo width={26} height={26} />
              </span>
              <span className="font-extrabold text-[#0F1F38] text-sm hidden sm:inline">
                <BrandName />
              </span>
            </Link>
          </div>

          <PortalHeaderActions role={role} profile={profile} />
        </header>

        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
