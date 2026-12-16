import Link from "next/link";
import { BrandLogo, BrandName, BrandOrganization } from "@/components/shared/brand-logo";
import {
  ArrowRight,
  Barcode,
  Calculator,
  Check,
  GraduationCap,
  HeartHandshake,
  Lock,
  Mic,
  ShieldCheck,
  Store,
  Volume2,
  WifiOff,
} from "lucide-react";

const publicLinks = [
  ["Privacy Policy", "/privacy-policy"],
  ["Terms of Service", "/terms-and-conditions"],
  ["Child Safety", "/child-safety"],
  ["Data Deletion", "/data-deletion"],
  ["About A.L.M.A.", "/about"],
  ["Contact", "/contact"],
] as const;

const portals = [
  {
    role: "teacher",
    name: "Teacher Portal",
    audience: "Classroom Educators",
    href: "/teacher",
    icon: GraduationCap,
    iconBox: "bg-violet-50 text-violet-700 ring-1 ring-violet-200/80",
    badge: "bg-violet-50 text-violet-700",
    cta: "bg-violet-700 text-white hover:bg-violet-800",
    summary:
      "Build standards-aligned grocery missions, print passwordless student QR cards, review oral reading recordings, and track class star goals.",
    features: [
      "Visual K–2 mission builder & scheduling",
      "Private student voice recording playback",
      "Printable classroom QR login cards",
      "Class star goals & progress tracking",
    ],
  },
  {
    role: "parent",
    name: "Parent & Family Portal",
    audience: "Parents & Guardians",
    href: "/parent",
    icon: HeartHandshake,
    iconBox: "bg-amber-50 text-amber-700 ring-1 ring-amber-200/80",
    badge: "bg-amber-50 text-amber-800",
    cta: "bg-amber-600 text-white hover:bg-amber-700",
    summary:
      "Follow your child’s grocery learning adventures, listen to saved reading clips, celebrate earned stars, and link children with an invite code.",
    features: [
      "Private audio playback of reading passages",
      "Completed missions & earned star history",
      "Simple family invite-code student linking",
      "Zero ads and full data deletion controls",
    ],
  },
  {
    role: "store",
    name: "Store Partner Portal",
    audience: "Partner Grocery Stores",
    href: "/store",
    icon: Store,
    iconBox: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80",
    badge: "bg-emerald-50 text-emerald-800",
    cta: "bg-emerald-700 text-white hover:bg-emerald-800",
    summary:
      "Manage store check-in QR signs, maintain produce barcodes for aisle discovery, and coordinate class reward pickups with local schools.",
    features: [
      "Storefront QR check-in code management",
      "Grocery & produce barcode mapping",
      "Aggregate class participation metrics",
      "Zero access to individual student identities",
    ],
  },
  {
    role: "admin",
    name: "Administrator Portal",
    audience: "District & A.L.M.A. Staff",
    href: "/admin",
    icon: ShieldCheck,
    iconBox: "bg-blue-50 text-blue-700 ring-1 ring-blue-200/80",
    badge: "bg-blue-50 text-blue-800",
    cta: "bg-[#0F2440] text-white hover:bg-slate-800",
    summary:
      "Oversee participating schools, manage rosters and store partnerships, review shared curriculum missions, and audit COPPA/FERPA compliance.",
    features: [
      "Multi-school & classroom governance",
      "Curriculum library review & approvals",
      "Store partnership & kiosk oversight",
      "Audit logs & compliance policy management",
    ],
  },
] as const;

const stages = [
  {
    step: "01",
    title: "Sounds",
    subtitle: "Phonemic Awareness",
    icon: Volume2,
    iconClass: "bg-violet-50 text-violet-700 ring-1 ring-violet-200/80",
    description:
      "Students listen to spoken beginning-sound prompts and match everyday grocery items with audio cues.",
  },
  {
    step: "02",
    title: "Letters & Barcodes",
    subtitle: "Phonics & Aisle Discovery",
    icon: Barcode,
    iconClass: "bg-blue-50 text-blue-700 ring-1 ring-blue-200/80",
    description:
      "Learners decode target words and scan real grocery product barcodes right in the produce aisle.",
  },
  {
    step: "03",
    title: "Read Aloud",
    subtitle: "Oral Reading Fluency",
    icon: Mic,
    iconClass: "bg-amber-50 text-amber-700 ring-1 ring-amber-200/80",
    description:
      "Children read short store signs aloud and record a private voice clip for their teacher and family.",
  },
  {
    step: "04",
    title: "Grocery Math",
    subtitle: "Real-World Number Sense",
    icon: Calculator,
    iconClass: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80",
    description:
      "Using the items scanned in Stage 2, learners compare prices and weights with interactive visual counters.",
  },
] as const;

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white text-[#0F1F38] selection:bg-blue-100 selection:text-blue-900">
      {/* HEADER */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center overflow-hidden rounded-xl border border-slate-200/80 bg-white p-1 shadow-xs">
              <BrandLogo width={36} height={36} priority />
            </span>
            <div className="leading-tight">
              <p className="text-lg font-extrabold tracking-tight text-[#0F1F38]">
                <BrandName />
              </p>
              <p className="text-[11px] font-semibold tracking-wide text-slate-500">
                <BrandOrganization /> Learning Portal
              </p>
            </div>
          </Link>

          <nav className="hidden items-center gap-8 text-sm font-semibold text-slate-600 md:flex">
            <a href="#portals" className="transition hover:text-[#0F1F38]">
              Portals
            </a>
            <a href="#how-it-works" className="transition hover:text-[#0F1F38]">
              How It Works
            </a>
            <a href="#privacy" className="transition hover:text-[#0F1F38]">
              Privacy &amp; Safety
            </a>
            <Link href="/about" className="transition hover:text-[#0F1F38]">
              About
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <a
              href="#portals"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2440] px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Sign In
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className="border-b border-slate-200/70 bg-gradient-to-b from-[#F8FAFC] to-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            {/* Left copy */}
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-blue-50/70 px-3.5 py-1 text-xs font-semibold text-blue-800">
                <ShieldCheck className="h-3.5 w-3.5 text-blue-700" />
                A.L.M.A. · K–2 Grocery Learning Program
              </div>

              <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-[#0F1F38] sm:text-5xl lg:text-[3.25rem] lg:leading-[1.1]">
                Turn everyday grocery trips into K–2 reading and math milestones.
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">
                Cart2Class connects classrooms, families, and neighborhood grocery stores
                through guided, offline-first learning missions built for early elementary
                learners.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a
                  href="#portals"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0F2440] px-6 py-3.5 text-sm font-semibold text-white shadow-xs transition hover:bg-slate-800"
                >
                  Choose Your Portal
                  <ArrowRight className="h-4 w-4" />
                </a>
                <Link
                  href="/child-safety"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3.5 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
                >
                  <Lock className="h-4 w-4 text-emerald-700" />
                  Child Safety &amp; COPPA
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-slate-200/80 pt-6 text-xs font-semibold text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-emerald-600" />
                  COPPA &amp; FERPA Aligned
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-emerald-600" />
                  Zero Ads or Trackers
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-emerald-600" />
                  100% Offline-Capable App
                </span>
              </div>
            </div>

            {/* Right Quick Portal Access Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[0_8px_30px_rgba(15,31,56,0.06)]">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Direct Sign-In
                    </p>
                    <h2 className="mt-0.5 text-lg font-bold text-[#0F1F38]">
                      Select your workspace
                    </h2>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200/80">
                    Live
                  </span>
                </div>

                <div className="mt-4 space-y-2.5">
                  {portals.map((portal) => {
                    const Icon = portal.icon;
                    return (
                      <Link
                        key={portal.role}
                        href={portal.href}
                        className="group flex items-center justify-between rounded-xl border border-slate-200/80 bg-[#FAFBFD] px-4 py-3 transition hover:border-slate-300 hover:bg-white hover:shadow-xs"
                      >
                        <div className="flex items-center gap-3.5">
                          <span
                            className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${portal.iconBox}`}
                          >
                            <Icon className="h-5 w-5" />
                          </span>
                          <div>
                            <p className="text-sm font-bold text-[#0F1F38]">
                              {portal.name}
                            </p>
                            <p className="text-xs text-slate-500">{portal.audience}</p>
                          </div>
                        </div>
                        <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#0F1F38]" />
                      </Link>
                    );
                  })}
                </div>

                <p className="mt-4 text-center text-xs text-slate-500">
                  Students sign in on the Cart2Class mobile/tablet app using their classroom
                  QR card.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ROLE PORTALS SECTION (CLEAN LIGHT PALETTE) */}
      <section id="portals" className="border-b border-slate-200/70 bg-[#F8FAFC] py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-blue-700">
              Role-Based Workspaces
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0F1F38] sm:text-4xl">
              Four dedicated portals, built with strict role separation.
            </h2>
            <p className="mt-3 text-base leading-7 text-slate-600">
              Every user sees only what belongs to their role—protecting student privacy
              while keeping teachers, parents, and partner stores in sync.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            {portals.map((portal) => {
              const Icon = portal.icon;
              return (
                <div
                  key={portal.role}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-7 shadow-xs transition hover:border-slate-300 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between gap-4">
                      <span
                        className={`grid h-11 w-11 place-items-center rounded-xl ${portal.iconBox}`}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${portal.badge}`}
                      >
                        {portal.audience}
                      </span>
                    </div>

                    <h3 className="mt-5 text-xl font-bold text-[#0F1F38]">
                      {portal.name}
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-slate-600">
                      {portal.summary}
                    </p>

                    <ul className="mt-5 space-y-2 border-t border-slate-100 pt-5 text-sm text-slate-700">
                      {portal.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2.5">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-7">
                    <Link
                      href={portal.href}
                      className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition ${portal.cta}`}
                    >
                      Open {portal.name}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4-STAGE LEARNING PATHWAY */}
      <section id="how-it-works" className="border-b border-slate-200/70 bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-blue-700">
              The 4-Stage Learning Adventure
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0F1F38] sm:text-4xl">
              From grocery aisles to classroom mastery.
            </h2>
            <p className="mt-3 text-base leading-7 text-slate-600">
              Each mission guides Kindergarten through 2nd Grade students through four
              research-backed literacy and math steps—working seamlessly even without
              store Wi-Fi.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {stages.map((stage) => {
              const Icon = stage.icon;
              return (
                <div
                  key={stage.step}
                  className="rounded-2xl border border-slate-200/80 bg-[#FAFBFD] p-6"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`grid h-11 w-11 place-items-center rounded-xl ${stage.iconClass}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="font-mono text-xs font-bold text-slate-400">
                      STAGE {stage.step}
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-bold text-[#0F1F38]">
                    {stage.title}
                  </h3>
                  <p className="mt-0.5 text-xs font-semibold text-slate-500">
                    {stage.subtitle}
                  </p>
                  <p className="mt-3 text-sm leading-6 text-slate-600">
                    {stage.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* PRIVACY & OFFLINE RELIABILITY */}
      <section id="privacy" className="bg-[#F4F7FB] py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-8 shadow-xs sm:p-12">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200/80">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
                  COPPA &amp; FERPA Privacy Standards
                </div>

                <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-[#0F1F38] sm:text-3xl">
                  Built from the ground up for child safety and offline reliability.
                </h2>

                <p className="mt-3 text-base leading-7 text-slate-600">
                  Student learning stays private and supervised. Mission assets are cached
                  and verified on-device before shopping, and voice recordings are accessible
                  only to the student’s assigned teacher and linked parent or guardian.
                </p>

                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    href="/privacy-policy"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    Read Privacy Policy
                  </Link>
                  <Link
                    href="/data-deletion"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                  >
                    Data Deletion Rights
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 lg:col-span-5">
                <div className="rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-5">
                  <Lock className="h-5 w-5 text-emerald-700" />
                  <p className="mt-3 text-base font-bold text-[#0F1F38]">No GPS Tracking</p>
                  <p className="mt-1 text-xs leading-5 text-slate-600">
                    Check-in uses an in-store QR sign—location permissions are never requested.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-5">
                  <WifiOff className="h-5 w-5 text-blue-700" />
                  <p className="mt-3 text-base font-bold text-[#0F1F38]">Offline-First</p>
                  <p className="mt-1 text-xs leading-5 text-slate-600">
                    All progress and recordings save locally and sync automatically when online.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-5">
                  <Mic className="h-5 w-5 text-amber-700" />
                  <p className="mt-3 text-base font-bold text-[#0F1F38]">Private Audio</p>
                  <p className="mt-1 text-xs leading-5 text-slate-600">
                    Reading clips are never auto-scored by AI or shared publicly.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-5">
                  <ShieldCheck className="h-5 w-5 text-violet-700" />
                  <p className="mt-3 text-base font-bold text-[#0F1F38]">Zero Ads</p>
                  <p className="mt-1 text-xs leading-5 text-slate-600">
                    No commercial trackers, social feeds, or in-app purchases.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-slate-200 bg-white py-10 text-slate-600">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <span className="grid h-8 w-8 place-items-center overflow-hidden">
                <BrandLogo width={32} height={32} className="h-8 w-8 object-contain" />
              </span>
              <div>
                <p className="text-sm font-bold text-[#0F1F38]"><BrandName /></p>
                <p className="text-xs text-slate-500"><BrandOrganization /> Educational Program</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-semibold text-slate-600">
              {publicLinks.map(([label, href]) => (
                <Link
                  key={href}
                  href={href}
                  className="transition hover:text-[#0F1F38] hover:underline"
                >
                  {label}
                </Link>
              ))}
            </div>
          </div>

          <div className="mt-8 border-t border-slate-100 pt-6 text-xs text-slate-500">
            © {new Date().getFullYear()} Cart2Class &amp; A.L.M.A. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
