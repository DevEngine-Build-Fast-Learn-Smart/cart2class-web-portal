import Link from "next/link";
import { BrandLogo, BrandName, BrandOrganization } from "@/components/shared/brand-logo";
import {
  ArrowRight,
  ArrowUpRight,
  ShieldCheck,
  Sparkles,
  GraduationCap,
  HeartHandshake,
  Store,
  ShieldAlert
} from "lucide-react";
import { LoginForm } from "@/features/authentication/login-form";

const publicLinks = [
  ["Privacy", "/privacy-policy"],
  ["Terms", "/terms-and-conditions"],
  ["Data deletion", "/data-deletion"],
  ["Child safety", "/child-safety"],
  ["About", "/about"],
  ["Contact", "/contact"]
] as const;

const rolePortals = [
  {
    role: "teacher",
    name: "Teacher Portal",
    url: "/teacher",
    color: "border-purple-200 bg-purple-50/70 hover:bg-purple-100/80 text-purple-900",
    icon: GraduationCap,
    desc: "Classroom missions & students"
  },
  {
    role: "parent",
    name: "Parent Portal",
    url: "/parent",
    color: "border-amber-200 bg-amber-50/70 hover:bg-amber-100/80 text-amber-900",
    icon: HeartHandshake,
    desc: "Child audio & grocery stars"
  },
  {
    role: "store",
    name: "Store Partner",
    url: "/store",
    color: "border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100/80 text-emerald-900",
    icon: Store,
    desc: "Store kiosks & produce barcodes"
  },
  {
    role: "admin",
    name: "Super Admin",
    url: "/admin",
    color: "border-blue-200 bg-blue-50/70 hover:bg-blue-100/80 text-blue-900",
    icon: ShieldAlert,
    desc: "A.L.M.A. district governance"
  }
];

export default function LoginPage() {
  return (
    <main className="grid min-h-screen bg-white lg:h-screen lg:overflow-hidden lg:grid-cols-[1.08fr_.92fr]">
      {/* LEFT BRAND SECTION */}
      <section className="relative hidden overflow-hidden bg-navy px-10 py-8 text-white lg:flex lg:flex-col lg:justify-between xl:px-14 xl:py-10">
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-teal-400/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-blue-400/10 blur-3xl" />

        <div className="relative flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-white p-1 shadow-lg shadow-black/15">
              <BrandLogo width={44} height={44} priority />
            </div>
            <div className="leading-tight">
              <p className="text-xl font-extrabold tracking-tight"><BrandName /></p>
              <p className="text-xs font-bold text-teal-200">
                <BrandOrganization /> Learning Portal
              </p>
            </div>
          </div>

          <Link
            href="/"
            className="rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-white/20"
          >
            ← Home
          </Link>
        </div>

        <div className="relative my-auto max-w-xl py-4">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[.16em] text-teal-200">
            <Sparkles className="h-3.5 w-3.5" />
            Everyday learning, thoughtfully connected
          </p>

          <h1 className="mt-5 text-4xl font-extrabold leading-[1.1] tracking-tight xl:text-[46px]">
            A grocery trip can grow a lifelong learner.
          </h1>

          <p className="mt-4 max-w-lg text-sm leading-6 text-slate-200 xl:text-base xl:leading-7">
            Turn everyday shopping into meaningful reading and mathematics experiences
            for young learners, families, teachers, store partners, and administrators.
          </p>
        </div>

        <div className="relative flex items-center justify-between gap-4 border-t border-white/10 pt-5 text-xs font-semibold text-slate-300">
          <span className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-teal-200" />
            Privacy-centered educational technology
          </span>
          <span className="text-slate-400">© <BrandName /></span>
        </div>
      </section>

      {/* RIGHT SIGN IN SECTION */}
      <section className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-5 py-6 sm:px-8 lg:min-h-0 lg:h-screen lg:px-10">
        <div className="w-full max-w-[460px]">
          <div className="mb-5 lg:hidden">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="grid h-10 w-10 place-items-center overflow-hidden rounded-xl border border-slate-200 bg-white p-1">
                  <BrandLogo width={36} height={36} />
                </div>
                <div className="leading-tight">
                  <p className="text-lg font-extrabold tracking-tight text-navy"><BrandName /></p>
                  <p className="text-[11px] font-bold text-muted"><BrandOrganization /> Learning Portal</p>
                </div>
              </div>
              <Link
                href="/"
                className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-bold text-slate-700"
              >
                ← Home
              </Link>
            </div>
          </div>

          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[0_18px_48px_rgba(15,31,56,.07)] sm:p-7">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-brand">Portal Gateway</p>
              <span className="text-[11px] font-semibold text-slate-400">Choose role or sign in</span>
            </div>

            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#0F1F38]">
              Sign in to your portal
            </h2>

            {/* Compact Role Portal Gateway Cards */}
            <div className="mt-4 grid grid-cols-2 gap-2">
              {rolePortals.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.role}
                    href={item.url}
                    className={`group flex items-center justify-between rounded-xl border px-3 py-2 transition hover:shadow-xs ${item.color}`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate text-xs font-bold">{item.name}</span>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-60 transition group-hover:translate-x-0.5 group-hover:opacity-100" />
                  </Link>
                );
              })}
            </div>

            <div className="relative my-4 flex items-center">
              <div className="flex-grow border-t border-slate-200" />
              <span className="mx-3 shrink-0 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Or sign in directly
              </span>
              <div className="flex-grow border-t border-slate-200" />
            </div>

            <LoginForm />
          </section>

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
