import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BrandLogo, BrandName, BrandOrganization } from "@/components/shared/brand-logo";
import { sectionLinks } from "./site-links";
import { SiteMobileMenu } from "./site-mobile-menu";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md supports-[backdrop-filter]:bg-white/80">
      <div className="relative mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex min-w-0 items-center gap-3" aria-label="Home">
          <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-xl border border-slate-200/80 bg-white p-1 shadow-sm">
            <BrandLogo width={36} height={36} priority />
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-lg font-bold tracking-tight text-[#0F1F38]">
              <BrandName />
            </span>
            <span className="block truncate text-[11px] font-semibold tracking-wide text-slate-500">
              <BrandOrganization /> Learning Portal
            </span>
          </span>
        </Link>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-1 text-sm font-semibold text-slate-600 md:flex"
        >
          {sectionLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-2 transition hover:bg-slate-50 hover:text-[#0F1F38]"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/#portals"
            className="hidden items-center gap-1.5 rounded-lg bg-[#0F2440] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 sm:inline-flex"
          >
            Sign In
            <ArrowRight className="h-4 w-4" />
          </Link>
          <SiteMobileMenu />
        </div>
      </div>
    </header>
  );
}
