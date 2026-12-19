import Link from "next/link";
import { BrandLogo, BrandName, BrandOrganization } from "@/components/shared/brand-logo";
import {
  ArrowLeft,
  ArrowUpRight,
  ShieldCheck,
  Sparkles,
  GraduationCap,
  HeartHandshake,
  Store,
  ShieldAlert
} from "lucide-react";
import { LoginForm } from "./login-form";
import type { Role } from "@/types/domain";

const publicLinks = [
  ["Privacy", "/privacy-policy"],
  ["Terms", "/terms-and-conditions"],
  ["Data deletion", "/data-deletion"],
  ["Child safety", "/child-safety"],
  ["About", "/about"],
  ["Contact", "/contact"]
] as const;

interface RoleTheme {
  name: string;
  badgeLabel: string;
  badgeIcon: any;
  leftBg: string;
  glowTop: string;
  glowBottom: string;
  tagColor: string;
  tagText: string;
  headline: string;
  subtitle: string;
  securityText: string;
  securityColor: string;
  badgePillClass: string;
  buttonClass: string;
  cardEyebrow: string;
  cardTitle: string;
  cardSubtitle: string;
  accentHex: string;
}

const roleThemes: Record<Role, RoleTheme> = {
  admin: {
    name: "Super Admin",
    badgeLabel: "Super Admin",
    badgeIcon: ShieldAlert,
    leftBg: "bg-gradient-to-br from-[#071329] via-[#0F2342] to-[#142B4A]",
    glowTop: "bg-blue-400/20",
    glowBottom: "bg-cyan-400/15",
    tagColor: "text-cyan-300",
    tagText: "A.L.M.A. DISTRICT GOVERNANCE & OVERSIGHT",
    headline: "Orchestrate district learning at community scale.",
    subtitle:
      "Manage curriculum standards, school enrollments, store partnerships, and enterprise COPPA compliance across your entire learning network.",
    securityText: "Certified FERPA & COPPA Enterprise Governance",
    securityColor: "text-cyan-300",
    badgePillClass: "bg-blue-50 text-blue-800 border-blue-200",
    buttonClass: "w-full h-11 text-base font-bold bg-[#142B4A] hover:bg-[#1C3B66] text-white shadow-lg shadow-blue-950/20",
    cardEyebrow: "SUPER ADMIN ACCESS",
    cardTitle: "Super Admin Sign In",
    cardSubtitle: "Sign in with your authorized district or system administrator credentials.",
    accentHex: "#142B4A"
  },
  parent: {
    name: "Parents & Guardians",
    badgeLabel: "Parent Portal",
    badgeIcon: HeartHandshake,
    leftBg: "bg-gradient-to-br from-[#78350F] via-[#92400E] to-[#B45309]",
    glowTop: "bg-amber-300/30",
    glowBottom: "bg-yellow-400/25",
    tagColor: "text-amber-200",
    tagText: "FAMILY DISCOVERY & HOME LEARNING",
    headline: "Turn every aisle into a joyful learning quest.",
    subtitle:
      "Track your child's phonics achievements, listen to in-store reading recordings, and celebrate real-world grocery store learning milestones together.",
    securityText: "100% Kid Safe & COPPA Privacy Protected",
    securityColor: "text-amber-200",
    badgePillClass: "bg-amber-50 text-amber-900 border-amber-300",
    buttonClass: "w-full h-11 text-base font-bold bg-[#D97706] hover:bg-[#B45309] text-white shadow-lg shadow-amber-900/20",
    cardEyebrow: "PARENT & GUARDIAN ACCESS",
    cardTitle: "Parent Portal Sign In",
    cardSubtitle: "Sign in with your family account or school-provided invitation code.",
    accentHex: "#D97706"
  },
  teacher: {
    name: "Teachers",
    badgeLabel: "Teacher Workspace",
    badgeIcon: GraduationCap,
    leftBg: "bg-gradient-to-br from-[#3B0764] via-[#581C87] to-[#4C1D95]",
    glowTop: "bg-purple-400/25",
    glowBottom: "bg-fuchsia-400/20",
    tagColor: "text-purple-200",
    tagText: "CLASSROOM EXTENSION & REAL-WORLD PRACTICE",
    headline: "Bring your classroom into the neighborhood.",
    subtitle:
      "Assign standards-aligned grocery missions, track phonemic mastery, review student voice recordings, and celebrate class reward goals in real time.",
    securityText: "Standards-Aligned K-2 Literacy & Math Tools",
    securityColor: "text-purple-200",
    badgePillClass: "bg-purple-50 text-purple-900 border-purple-200",
    buttonClass: "w-full h-11 text-base font-bold bg-[#7C3AED] hover:bg-[#6D28D9] text-white shadow-lg shadow-purple-950/20",
    cardEyebrow: "TEACHER WORKSPACE",
    cardTitle: "Teacher Sign In",
    cardSubtitle: "Sign in to manage your classes, student missions, and learning telemetry.",
    accentHex: "#7C3AED"
  },
  store: {
    name: "Store Partners",
    badgeLabel: "Store Kiosk",
    badgeIcon: Store,
    leftBg: "bg-gradient-to-br from-[#022C22] via-[#064E3B] to-[#065F46]",
    glowTop: "bg-emerald-400/25",
    glowBottom: "bg-teal-400/20",
    tagColor: "text-emerald-200",
    tagText: "COMMUNITY RETAIL PARTNER NETWORK",
    headline: "Transform your store into a community classroom.",
    subtitle:
      "Verify kid-friendly discovery carts, scan educational produce barcodes, celebrate learner milestones, and give back to local school families.",
    securityText: "Verified Community Store Partner Kiosk",
    securityColor: "text-emerald-200",
    badgePillClass: "bg-emerald-50 text-emerald-900 border-emerald-200",
    buttonClass: "w-full h-11 text-base font-bold bg-[#059669] hover:bg-[#047857] text-white shadow-lg shadow-emerald-950/20",
    cardEyebrow: "STORE PARTNER KIOSK",
    cardTitle: "Store Partner Sign In",
    cardSubtitle: "Sign in to access your store kiosk, barcode catalog, and school check-ins.",
    accentHex: "#059669"
  }
};

const allRoles: { role: Role; label: string; url: string }[] = [
  { role: "admin", label: "Admin", url: "/admin" },
  { role: "teacher", label: "Teacher", url: "/teacher" },
  { role: "parent", label: "Parent", url: "/parent" },
  { role: "store", label: "Store", url: "/store" }
];

export function RoleLoginView({ role }: { role: Role }) {
  const theme = roleThemes[role];
  const BadgeIcon = theme.badgeIcon;
  const otherRoles = allRoles.filter((r) => r.role !== role);

  return (
    <main className="grid min-h-screen bg-white lg:h-screen lg:overflow-hidden lg:grid-cols-[1.08fr_.92fr]">
      {/* 1. LEFT BRAND PANEL (Zero-scroll full-height split) */}
      <section
        className={`relative hidden overflow-hidden ${theme.leftBg} px-10 py-8 text-white lg:flex lg:flex-col lg:justify-between xl:px-14 xl:py-10 transition-colors duration-500`}
      >
        {/* Subtle Ambient Glows */}
        <div
          className={`pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full ${theme.glowTop} blur-3xl`}
        />
        <div
          className={`pointer-events-none absolute -bottom-40 -left-24 h-96 w-96 rounded-full ${theme.glowBottom} blur-3xl`}
        />

        {/* Top Header */}
        <div className="relative flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-white p-1 shadow-lg shadow-black/15">
              <BrandLogo width={44} height={44} priority />
            </div>
            <div className="leading-tight">
              <p className="text-xl font-extrabold tracking-tight"><BrandName /></p>
              <p className={`text-xs font-bold ${theme.tagColor}`}>
                <BrandOrganization /> Learning Portal
              </p>
            </div>
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-white/20"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Home
          </Link>
        </div>

        {/* Center Hero Copy (Single clean focal block, no duplicate logo) */}
        <div className="relative my-auto max-w-xl py-4">
          <p
            className={`inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[.16em] ${theme.tagColor}`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {theme.tagText}
          </p>

          <h1 className="mt-5 text-4xl font-extrabold leading-[1.1] tracking-tight xl:text-[46px]">
            {theme.headline}
          </h1>

          <p className="mt-4 max-w-lg text-sm leading-6 text-white/85 xl:text-base xl:leading-7">
            {theme.subtitle}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/12 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-md">
              <BadgeIcon className="h-4 w-4" />
              {theme.badgeLabel} Active
            </span>
          </div>
        </div>

        {/* Bottom Security / Privacy Pill */}
        <div className="relative flex items-center justify-between gap-4 border-t border-white/10 pt-5 text-xs font-semibold text-white/75">
          <span className="flex items-center gap-2">
            <ShieldCheck className={`h-4 w-4 ${theme.securityColor}`} />
            {theme.securityText}
          </span>
          <span className="text-white/50">© <BrandName /></span>
        </div>
      </section>

      {/* 2. RIGHT SIGN-IN PANEL (Zero-scroll centered card) */}
      <section className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-5 py-6 sm:px-8 lg:min-h-0 lg:h-screen lg:px-10">
        <div className="w-full max-w-[440px]">
          {/* Mobile Top Header */}
          <div className="mb-5 lg:hidden">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="grid h-10 w-10 place-items-center overflow-hidden rounded-xl border border-slate-200 bg-white p-1">
                  <BrandLogo width={36} height={36} />
                </div>
                <div className="leading-tight">
                  <p className="text-lg font-extrabold tracking-tight text-navy"><BrandName /></p>
                  <p className="text-[11px] font-bold text-muted">{theme.badgeLabel}</p>
                </div>
              </div>
              <Link
                href="/"
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-bold text-slate-700"
              >
                <ArrowLeft className="h-3 w-3" />
                Home
              </Link>
            </div>
          </div>

          {/* Main Login Card */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[0_18px_48px_rgba(15,31,56,.07)] sm:p-7">
            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${theme.badgePillClass}`}
              >
                <BadgeIcon className="h-3.5 w-3.5" />
                {theme.badgeLabel}
              </span>
              <span className="text-[11px] font-semibold text-slate-400">
                Single-Role Portal
              </span>
            </div>

            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#0F1F38]">
              {theme.cardTitle}
            </h2>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              {theme.cardSubtitle}
            </p>

            <div className="mt-5">
              <LoginForm
                expectedRole={role}
                buttonClassName={theme.buttonClass}
              />
            </div>

            {/* Portal Switcher */}
            <div className="mt-5 border-t border-slate-100 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-semibold text-slate-500">
                  Switch portal:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {otherRoles.map((r) => (
                    <Link
                      key={r.role}
                      href={r.url}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700 transition hover:border-slate-300 hover:bg-slate-100"
                    >
                      {r.label}
                      <ArrowUpRight className="h-3 w-3 text-slate-400" />
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Compact Single-Line Footer */}
          <footer className="mt-4 flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1 text-[11px] font-semibold text-slate-400">
            {publicLinks.map(([label, href]) => (
              <Link
                key={href}
                href={href}
                className="transition hover:text-brand hover:underline"
              >
                {label}
              </Link>
            ))}
          </footer>
        </div>
      </section>
    </main>
  );
}

