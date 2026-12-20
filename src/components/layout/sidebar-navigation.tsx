"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Barcode,
  Bell,
  BookOpenCheck,
  Building2,
  ClipboardCheck,
  FileText,
  GraduationCap,
  Images,
  LibraryBig,
  LineChart,
  Presentation,
  QrCode,
  School,
  Settings,
  ShieldCheck,
  Trash2,
  Trophy,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/types/domain";

type NavigationItem = { name: string; href: string; icon: LucideIcon };
type NavigationGroup = { label?: string; items: NavigationItem[] };

const navGroups: Record<Role, NavigationGroup[]> = {
  parent: [
    {
      label: "Family",
      items: [
        { name: "Overview", href: "/parent", icon: LineChart },
        { name: "My children", href: "/parent/children", icon: UsersRound },
        { name: "Mission progress", href: "/parent/progress", icon: ClipboardCheck },
        { name: "Class leaderboard", href: "/parent/leaderboard", icon: Trophy },
        { name: "Recordings", href: "/parent/recordings", icon: BookOpenCheck },
      ],
    },
  ],
  teacher: [
    {
      label: "Classroom",
      items: [
        { name: "Overview", href: "/teacher", icon: LineChart },
        { name: "Classes", href: "/teacher/classes", icon: School },
        { name: "Students & QR cards", href: "/teacher/students", icon: QrCode },
        { name: "Leaderboard", href: "/teacher/leaderboard", icon: Trophy },
        { name: "Reading reviews", href: "/teacher/recordings", icon: BookOpenCheck },
        { name: "Push notifications", href: "/teacher/notifications", icon: Bell },
      ],
    },
    {
      label: "Curriculum",
      items: [
        { name: "Missions", href: "/teacher/missions", icon: ClipboardCheck },
        { name: "Mission library", href: "/teacher/library", icon: LibraryBig },
        { name: "Library", href: "/teacher/assets", icon: Images },
        { name: "QR & Barcodes", href: "/teacher/barcodes", icon: Barcode },
      ],
    },
  ],
  store: [
    {
      label: "Store Operations",
      items: [
        { name: "Overview", href: "/store", icon: LineChart },
        { name: "Check-in QR", href: "/store/check-in", icon: QrCode },
        { name: "QR & Barcodes", href: "/store/barcodes", icon: Barcode },
        { name: "Products", href: "/store/products", icon: LibraryBig },
        { name: "Library", href: "/store/assets", icon: Images },
        { name: "Class participation", href: "/store/participation", icon: UsersRound },
        { name: "Rewards", href: "/store/rewards", icon: Trophy },
      ],
    },
    {
      label: "Account",
      items: [
        { name: "Store profile", href: "/store/profile", icon: Building2 },
        { name: "Notifications", href: "/store/notifications", icon: Bell },
        { name: "Account settings", href: "/store/settings", icon: Settings },
      ],
    },
  ],
  admin: [
    {
      label: "Workspace",
      items: [
        { name: "Overview", href: "/admin", icon: LineChart },
        { name: "Schools", href: "/admin/schools", icon: School },
        { name: "Classes", href: "/admin/classes", icon: Presentation },
        { name: "Users", href: "/admin/users", icon: UsersRound },
        { name: "Students", href: "/admin/students", icon: GraduationCap },
        { name: "Leaderboard", href: "/admin/leaderboard", icon: Trophy },
        { name: "Partner stores", href: "/admin/stores", icon: Building2 },
      ],
    },
    {
      label: "Curriculum",
      items: [
        { name: "Missions", href: "/admin/missions", icon: ClipboardCheck },
        { name: "Mission library", href: "/admin/library", icon: LibraryBig },
        { name: "Library", href: "/admin/assets", icon: Images },
        { name: "Review queue", href: "/admin/reviews", icon: BookOpenCheck },
        { name: "QR & Barcodes", href: "/admin/barcodes", icon: Barcode },
      ],
    },
    {
      label: "Governance",
      items: [
        { name: "Reports", href: "/admin/reports", icon: FileText },
        { name: "Legal & policies", href: "/admin/legal", icon: ShieldCheck },
        { name: "Deletion requests", href: "/admin/deletion-requests", icon: Trash2 },
        { name: "Audit logs", href: "/admin/audit-logs", icon: LineChart },
        { name: "Push notifications", href: "/admin/notifications", icon: Bell },
        { name: "Settings", href: "/admin/settings", icon: Settings },
      ],
    },
  ],
};

export function SidebarNavigation({
  role,
  onNavigate,
}: {
  role: Role;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const groups = navGroups[role] || [];

  return (
    <nav className="space-y-5" aria-label="Portal navigation">
      {groups.map((group, idx) => (
        <div key={group.label ?? idx}>
          {group.label && (
            <p className="mb-1.5 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              {group.label}
            </p>
          )}
          <div className="space-y-0.5">
            {group.items.map(({ name, href, icon: Icon }) => {
              const active =
                href.split("/").length === 2
                  ? pathname === href
                  : pathname === href || pathname.startsWith(`${href}/`);

              return (
                <Link
                  key={href}
                  href={href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={`group flex h-9 items-center gap-2.5 rounded-lg px-3 text-[13.5px] transition-colors ${
                    active
                      ? "bg-[#EFF6FF] font-semibold text-[#1D4ED8]"
                      : "font-medium text-slate-600 hover:bg-slate-100/80 hover:text-[#0F1F38]"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 transition-colors ${
                      active
                        ? "text-[#1D4ED8]"
                        : "text-slate-400 group-hover:text-slate-600"
                    }`}
                  />
                  <span className="truncate">{name}</span>
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}
