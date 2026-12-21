import Link from "next/link";
import type { CSSProperties } from "react";
import {
  ArrowLeft,
  Check,
  GraduationCap,
  HeartHandshake,
  ShieldCheck,
  Store,
  type LucideIcon,
} from "lucide-react";
import { BrandLogo, BrandName, BrandOrganization } from "@/components/shared/brand-logo";
import { LoginForm } from "./login-form";
import type { Role } from "@/types/domain";

const publicLinks = [
  ["Privacy", "/privacy-policy"],
  ["Terms", "/terms-and-conditions"],
  ["Child safety", "/child-safety"],
  ["Data deletion", "/data-deletion"],
  ["Contact", "/contact"],
] as const;

interface RoleTheme {
  portalName: string;
  icon: LucideIcon;
  panel: string;
  aisle: string;
  eyebrow: string;
  headline: string;
  points: readonly string[];
  footnote: string;
  title: string;
  subtitle: string;
  accent: string;
  accentHover: string;
  accentSoft: string;
  accentText?: string;
}

const roleThemes: Record<Role, RoleTheme> = {
  teacher: {
    portalName: "Teacher Portal",
    icon: GraduationCap,
    panel: "bg-gradient-to-br from-[#2E1065] via-[#4C1D95] to-[#5B21B6]",
    aisle: "01",
    eyebrow: "For classroom educators",
    headline: "Bring your classroom into the neighborhood.",
    points: [
      "Build and schedule K–2 grocery missions",
      "Print passwordless student QR login cards",
      "Review reading recordings and class stars",
    ],
    footnote: "Standards-aligned K–2 literacy & math",
    title: "Sign in to the Teacher Portal",
    subtitle: "Manage your classes, missions and student progress.",
    accent: "#6D28D9",
    accentHover: "#5B21B6",
    accentSoft: "rgba(109,40,217,0.15)",
  },
  parent: {
    portalName: "Parent & Family Portal",
    icon: HeartHandshake,
    panel: "bg-gradient-to-br from-[#5A2A0C] via-[#7C3A0E] to-[#9A4A0B]",
    aisle: "02",
    eyebrow: "For parents & guardians",
    headline: "Turn every aisle into a joyful learning quest.",
    points: [
      "Follow your child’s missions and earned stars",
      "Listen to saved reading clips, privately",
      "Link children with a school invite code",
    ],
    footnote: "Child-safe, ad-free & COPPA-aligned",
    title: "Sign in to the Parent Portal",
    subtitle: "Use your family account email and password.",
    accent: "#D97706",
    accentHover: "#B45309",
    accentSoft: "rgba(217,119,6,0.18)",
  },
  store: {
    portalName: "Store Partner Portal",
    icon: Store,
    panel: "bg-gradient-to-br from-[#022C22] via-[#064E3B] to-[#065F46]",
    aisle: "03",
    eyebrow: "For partner grocery stores",
    headline: "Turn your store into a community classroom.",
    points: [
      "Manage storefront check-in QR signs",
      "Map produce and grocery barcodes",
      "Coordinate class reward pickups",
    ],
    footnote: "Aggregate data only, never student identities",
    title: "Sign in to the Store Portal",
    subtitle: "Access your check-in codes, barcode catalog and rewards.",
    accent: "#047857",
    accentHover: "#065F46",
    accentSoft: "rgba(4,120,87,0.16)",
  },
  admin: {
    portalName: "Administrator Portal",
    icon: ShieldCheck,
    panel: "bg-gradient-to-br from-[#071329] via-[#0F2342] to-[#16335A]",
    aisle: "04",
    eyebrow: "For district & program staff",
    headline: "Run the whole learning network from one place.",
    points: [
      "Govern schools, classes and rosters",
      "Review and approve shared curriculum",
      "Manage partnerships, policies and audit logs",
    ],
    footnote: "COPPA & FERPA-aligned governance",
    title: "Sign in to the Admin Portal",
    subtitle: "Authorized district and program administrators only.",
    accent: "#0F2440",
    accentHover: "#1C3B66",
    accentSoft: "rgba(37,99,235,0.16)",
    accentText: "#1D4ED8",
  },
};

const roleTabs: { role: Role; label: string; url: string }[] = [
  { role: "teacher", label: "Teacher", url: "/teacher" },
  { role: "parent", label: "Parent", url: "/parent" },
  { role: "store", label: "Store", url: "/store" },
  { role: "admin", label: "Admin", url: "/admin" },
];

/* Compact spacing kicks in on short viewports so the page never needs to scroll. */
const short = "[@media(max-height:760px)]";

export function RoleLoginView({ role }: { role: Role }) {
  const theme = roleThemes[role];
  const Icon = theme.icon;
  const accentVars = {
    "--accent": theme.accent,
    "--accent-hover": theme.accentHover,
    "--accent-soft": theme.accentSoft,
    "--accent-text": theme.accentText ?? theme.accent,
  } as CSSProperties;

  return (
    <main style={accentVars} className="flex h-dvh overflow-hidden bg-[#FAF8F3] text-[#0F1F38]">
      {/* LEFT: role panel (desktop) */}
      <aside
        className={`relative hidden w-[46%] max-w-[760px] shrink-0 flex-col justify-between overflow-hidden px-12 py-10 text-white lg:flex xl:px-16 ${short}:py-7 ${theme.panel}`}
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:44px_44px] [mask-image:radial-gradient(ellipse_at_top_right,black_20%,transparent_70%)]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-white/10 blur-3xl"
        />

        <Link href="/" className="relative flex items-center gap-3 self-start">
          <span className="grid h-11 w-11 place-items-center overflow-hidden rounded-xl bg-white p-1 shadow-lg shadow-black/20">
            <BrandLogo width={40} height={40} priority />
          </span>
          <span className="leading-tight">
            <span className="block text-lg font-bold tracking-tight">
              <BrandName />
            </span>
            <span className="block text-xs font-medium text-white/65">
              <BrandOrganization /> Learning Portal
            </span>
          </span>
        </Link>

        <div className="relative max-w-lg">
          {/* aisle sign */}
          <div className="inline-flex items-stretch overflow-hidden rounded-xl bg-white/10 ring-1 ring-white/20 backdrop-blur-sm">
            <span className="flex flex-col justify-center bg-white px-3.5 text-center text-[color:var(--accent)]">
              <span className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] opacity-70">
                Aisle
              </span>
              <span className="text-xl font-bold leading-none">{theme.aisle}</span>
            </span>
            <span className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold">
              <Icon className="h-4 w-4" />
              {theme.portalName}
            </span>
          </div>

          <p className={`mt-8 font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-white/60 ${short}:mt-5`}>
            {theme.eyebrow}
          </p>
          <h1 className={`mt-3 text-4xl font-bold leading-[1.1] tracking-tight xl:text-[2.75rem] ${short}:text-[2rem]`}>
            {theme.headline}
          </h1>

          <ul className={`mt-8 space-y-3 ${short}:mt-5 ${short}:space-y-2`}>
            {theme.points.map((point) => (
              <li key={point} className="flex items-center gap-3 text-[15px] text-white/85">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-white/15">
                  <Check className="h-3 w-3" />
                </span>
                {point}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative flex items-center justify-between gap-4 border-t border-white/15 pt-5 text-xs font-medium text-white/65">
          <span className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-white/80" />
            {theme.footnote}
          </span>
          <span>
            © {new Date().getFullYear()} <BrandName />
          </span>
        </div>
      </aside>

      {/* RIGHT: sign-in */}
      <section className="flex min-w-0 flex-1 flex-col overflow-y-auto">
        <header className={`flex items-center justify-between px-5 py-5 sm:px-8 ${short}:py-3`}>
          <Link href="/" className="flex items-center gap-2.5 lg:invisible">
            <span className="grid h-9 w-9 place-items-center overflow-hidden rounded-lg border border-slate-200 bg-white p-1">
              <BrandLogo width={32} height={32} />
            </span>
            <span className="text-base font-bold tracking-tight">
              <BrandName />
            </span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:text-[#0F1F38]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Home
          </Link>
        </header>

        <div className="flex flex-1 items-center justify-center px-5 sm:px-8">
          <div className="w-full max-w-[400px]">
            {/* role switcher */}
            <nav
              aria-label="Choose portal"
              className="grid grid-cols-4 gap-1 rounded-full border border-slate-200 bg-white p-1 shadow-sm"
            >
              {roleTabs.map((tab) => {
                const active = tab.role === role;
                return (
                  <Link
                    key={tab.role}
                    href={tab.url}
                    aria-current={active ? "page" : undefined}
                    className={`rounded-full py-2 text-center text-[13px] font-semibold transition ${
                      active
                        ? "bg-[color:var(--accent)] text-white shadow-sm"
                        : "text-slate-500 hover:bg-slate-50 hover:text-[#0F1F38]"
                    }`}
                  >
                    {tab.label}
                  </Link>
                );
              })}
            </nav>

            <div className={`mt-9 ${short}:mt-6`}>
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-[color:var(--accent-soft)] text-[color:var(--accent)] lg:hidden">
                <Icon className="h-5 w-5" />
              </span>
              <h2 className="mt-4 text-[1.65rem] font-bold leading-tight tracking-tight lg:mt-0">
                {theme.title}
              </h2>
              <p className="mt-1.5 text-sm leading-6 text-slate-500">{theme.subtitle}</p>
            </div>

            <div className={`mt-7 ${short}:mt-5`}>
              <LoginForm expectedRole={role} />
            </div>

            {(role === "teacher" || role === "parent") && (
              <p className="mt-6 rounded-xl border border-dashed border-slate-300 px-4 py-3 text-center text-xs leading-5 text-slate-500">
                Students don’t sign in here. They use the mobile app with their classroom QR card.
              </p>
            )}
          </div>
        </div>

        <footer className={`flex flex-wrap items-center justify-center gap-x-4 gap-y-1 px-5 py-5 text-xs text-slate-400 ${short}:py-3`}>
          {publicLinks.map(([label, href]) => (
            <Link key={href} href={href} className="transition hover:text-[#0F1F38]">
              {label}
            </Link>
          ))}
        </footer>
      </section>
    </main>
  );
}
