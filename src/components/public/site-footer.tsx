import Link from "next/link";
import { Lock, ShieldCheck, WifiOff } from "lucide-react";
import { FooterContact, FooterDescription } from "./footer-contact";
import { BrandLogo, BrandName, BrandOrganization } from "@/components/shared/brand-logo";
import { companyLinks, legalLinks } from "./site-links";

const portalLinks = [
  { label: "Teacher Portal", href: "/teacher" },
  { label: "Parent & Family Portal", href: "/parent" },
  { label: "Store Partner Portal", href: "/store" },
  { label: "Administrator Portal", href: "/admin" },
] as const;

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: readonly { label: string; href: string }[];
}) {
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-400">{title}</p>
      <ul className="mt-4 space-y-2.5 text-sm">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="text-slate-300 transition hover:text-white">
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden bg-[#0B1B31] text-slate-300">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/40 to-transparent" />
      <div className="mx-auto max-w-6xl px-4 pb-8 pt-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-10 md:grid-cols-12">
          <div className="col-span-2 md:col-span-5">
            <Link href="/" className="inline-flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center overflow-hidden rounded-xl bg-white p-1 shadow-sm">
                <BrandLogo width={38} height={38} />
              </span>
              <span className="leading-tight">
                <span className="block text-lg font-bold text-white">
                  <BrandName />
                </span>
                <span className="block text-xs text-slate-400">
                  <BrandOrganization /> Educational Program
                </span>
              </span>
            </Link>
            <FooterDescription />
            <ul className="mt-6 flex flex-wrap gap-2 text-xs font-semibold text-slate-300">
              <li className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                COPPA &amp; FERPA aligned
              </li>
              <li className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1">
                <Lock className="h-3.5 w-3.5 text-emerald-400" />
                No ads or trackers
              </li>
              <li className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1">
                <WifiOff className="h-3.5 w-3.5 text-emerald-400" />
                Offline-first
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 md:col-start-7">
            <FooterColumn title="Portals" links={portalLinks} />
          </div>
          <div className="md:col-span-2">
            <FooterColumn title="Legal" links={legalLinks} />
          </div>
          <div className="md:col-span-2">
            <FooterColumn title="Company" links={companyLinks} />
          </div>
        </div>

        <div className="mt-12">
          <FooterContact />
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} <BrandName /> &amp; <BrandOrganization /> · All rights reserved.
          </p>
          <p>Built for supervised, privacy-first early learning.</p>
        </div>
      </div>
    </footer>
  );
}
