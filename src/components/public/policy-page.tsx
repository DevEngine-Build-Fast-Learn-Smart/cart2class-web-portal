import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  Ban,
  CalendarDays,
  ChevronRight,
  FileText,
  Info,
  Mail,
  ScrollText,
  ShieldCheck,
  Trash2,
  Users,
  type LucideIcon,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getServerPortalSettings } from "@/lib/portal-settings-server";
import { DeletionRequestForm } from "@/features/legal/deletion-request-form";
import { SiteHeader } from "./site-header";
import { SiteFooter } from "./site-footer";
import { PolicyMarkdown, getPolicyHeadings, parsePolicyMarkdown } from "./policy-markdown";

type NavItem = { slug: string; label: string; icon: LucideIcon; description: string };

const legalNav: NavItem[] = [
  { slug: "privacy-policy", label: "Privacy Policy", icon: ShieldCheck, description: "How we collect, use, and protect information." },
  { slug: "terms-and-conditions", label: "Terms & Conditions", icon: ScrollText, description: "The rules for using the platform." },
  { slug: "child-safety", label: "Child Safety", icon: Users, description: "How we keep young learners safe." },
  { slug: "data-deletion", label: "Data Deletion", icon: Trash2, description: "Request review or removal of your data." },
  { slug: "acceptable-use", label: "Acceptable Use", icon: Ban, description: "What is and isn’t allowed." },
];

const companyNav: NavItem[] = [
  { slug: "about", label: "About", icon: Info, description: "Our program and mission." },
  { slug: "contact", label: "Contact", icon: Mail, description: "Get help or reach the team." },
];

const allNav = [...legalNav, ...companyNav];

export async function policyMetadata(slug: string): Promise<Metadata> {
  const settings = await getServerPortalSettings();
  const brand = settings.platformName?.trim() || "Cart2Class";
  const item = allNav.find((n) => n.slug === slug);
  return {
    title: `${item?.label ?? "Policy"} · ${brand}`,
    description: item?.description,
  };
}

function SideNav({ title, items, active }: { title: string; items: NavItem[]; active: string }) {
  return (
    <div>
      <p className="px-3 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">{title}</p>
      <ul className="mt-2 space-y-0.5">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = item.slug === active;
          return (
            <li key={item.slug}>
              <Link
                href={`/${item.slug}`}
                aria-current={isActive ? "page" : undefined}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                  isActive
                    ? "bg-blue-50 text-blue-800"
                    : "text-slate-600 hover:bg-slate-100/80 hover:text-[#0F1F38]"
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${isActive ? "text-blue-700" : "text-slate-400"}`} />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export async function PolicyPage({ slug }: { slug: string }) {
  const configured = await createClient();
  if (!configured) notFound();
  const { data: document } = await configured
    .from("policy_documents")
    .select("id,title,slug")
    .eq("slug", slug)
    .maybeSingle();
  if (!document) notFound();
  const { data: version } = await configured
    .from("policy_versions")
    .select("title,content_markdown,effective_at,published_at")
    .eq("document_id", document.id)
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const date = (value: string | null) =>
    value ? new Intl.DateTimeFormat("en-US", { dateStyle: "long" }).format(new Date(value)) : null;

  const navItem = allNav.find((n) => n.slug === slug);
  const isLegal = legalNav.some((n) => n.slug === slug);
  const title = version?.title ?? document.title;
  const blocks = version ? parsePolicyMarkdown(version.content_markdown) : [];
  const headings = getPolicyHeadings(blocks);
  const published = version ? date(version.published_at) : null;
  const effective = version ? date(version.effective_at) : null;
  const HeroIcon = navItem?.icon ?? FileText;

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#0F1F38] selection:bg-blue-100 selection:text-blue-900">
      <SiteHeader />

      {/* Title band */}
      <section className="relative overflow-hidden border-b border-slate-200/70 bg-gradient-to-b from-[#F4F7FB] to-white">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(15,36,64,0.07)_1px,transparent_0)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent)]"
        />
        <div className="relative mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <Link href="/" className="transition hover:text-[#0F1F38]">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
            <span>{isLegal ? "Legal" : "Company"}</span>
            <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
            <span className="text-slate-700">{navItem?.label ?? title}</span>
          </nav>

          <div className="mt-6 flex items-start gap-4">
            <span className="hidden h-12 w-12 shrink-0 place-items-center rounded-xl bg-white text-blue-700 shadow-sm ring-1 ring-slate-200 sm:grid">
              <HeroIcon className="h-6 w-6" />
            </span>
            <div className="min-w-0">
              <h1 className="text-3xl font-bold tracking-tight text-[#0F1F38] sm:text-4xl lg:text-[2.75rem] lg:leading-tight">
                {title}
              </h1>
              {navItem?.description && (
                <p className="mt-3 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">
                  {navItem.description}
                </p>
              )}
            </div>
          </div>

          {version && (published || effective) && (
            <dl className="mt-7 flex flex-wrap gap-2.5 text-xs font-semibold">
              {published && (
                <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-slate-600">
                  <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                  <dt>Last updated</dt>
                  <dd className="text-[#0F1F38]">{published}</dd>
                </div>
              )}
              {effective && (
                <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-emerald-800">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <dt>Effective</dt>
                  <dd>{effective}</dd>
                </div>
              )}
            </dl>
          )}
        </div>
      </section>

      {/* Body */}
      <div className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-14 lg:px-8 lg:py-14 xl:grid-cols-[14rem_minmax(0,1fr)_12rem]">
        {/* Left: document navigation */}
        <aside className="min-w-0 lg:sticky lg:top-24 lg:h-fit">
          {/* Mobile: horizontal pills */}
          <nav aria-label="Policies" className="-mx-4 overflow-x-auto px-4 lg:hidden">
            <ul className="flex gap-2 pb-1">
              {allNav.map((item) => (
                <li key={item.slug}>
                  <Link
                    href={`/${item.slug}`}
                    aria-current={item.slug === slug ? "page" : undefined}
                    className={`inline-block whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-semibold transition ${
                      item.slug === slug
                        ? "border-blue-200 bg-blue-50 text-blue-800"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          {/* Desktop: grouped list */}
          <nav aria-label="Policies" className="hidden space-y-7 lg:block">
            <SideNav title="Legal" items={legalNav} active={slug} />
            <SideNav title="Company" items={companyNav} active={slug} />
          </nav>
        </aside>

        {/* Center: document */}
        <main className="min-w-0">
          {headings.length > 1 && (
            <details className="mb-8 rounded-xl border border-slate-200 bg-slate-50/60 p-4 xl:hidden">
              <summary className="cursor-pointer text-sm font-bold text-[#0F1F38]">On this page</summary>
              <ol className="mt-3 space-y-1.5 text-sm">
                {headings.map((h) => (
                  <li key={h.id}>
                    <a href={`#${h.id}`} className="text-slate-600 transition hover:text-blue-700">
                      {h.text}
                    </a>
                  </li>
                ))}
              </ol>
            </details>
          )}

          <article className="max-w-3xl">
            {version ? (
              <>
                <PolicyMarkdown blocks={blocks} />
                {slug === "data-deletion" && (
                  <div className="mt-12">
                    <DeletionRequestForm />
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-6 sm:p-7">
                  <div className="flex items-start gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-amber-100 text-amber-800">
                      <FileText className="h-5 w-5" />
                    </span>
                    <div>
                      <h2 className="text-lg font-bold text-amber-950">This page is being finalized</h2>
                      <p className="mt-2 text-[15px] leading-7 text-amber-900">
                        The current version of this document is under review and will be published
                        here shortly. For questions in the meantime, please contact your
                        organization’s authorized program administrator.
                      </p>
                    </div>
                  </div>
                </div>
                {slug === "data-deletion" && (
                  <div className="mt-10">
                    <DeletionRequestForm />
                  </div>
                )}
              </>
            )}

            {slug !== "contact" && (
              <div className="mt-14 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-blue-700 ring-1 ring-slate-200">
                    <Mail className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-bold text-[#0F1F38]">Questions about this page?</p>
                    <p className="mt-0.5 text-sm leading-6 text-slate-600">
                      Our team is happy to help with privacy, safety, or account questions.
                    </p>
                  </div>
                </div>
                <Link
                  href="/contact"
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#0F2440] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  Contact us
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </div>
            )}
          </article>
        </main>

        {/* Right: table of contents */}
        {headings.length > 1 && (
          <aside className="hidden xl:sticky xl:top-24 xl:block xl:h-fit">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">On this page</p>
            <ol className="mt-3 space-y-2 border-l border-slate-200 text-sm">
              {headings.map((h) => (
                <li key={h.id}>
                  <a
                    href={`#${h.id}`}
                    className="-ml-px block border-l border-transparent pl-3.5 leading-5 text-slate-500 transition hover:border-blue-600 hover:text-[#0F1F38]"
                  >
                    {h.text}
                  </a>
                </li>
              ))}
            </ol>
          </aside>
        )}
      </div>

      <SiteFooter />
    </div>
  );
}
