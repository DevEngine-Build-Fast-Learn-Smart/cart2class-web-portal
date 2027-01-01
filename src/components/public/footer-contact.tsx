"use client";

import { Mail, MapPin, Phone } from "lucide-react";
import { usePortalSettings } from "@/lib/portal-settings";
import { contactDetails } from "@/lib/contact-info";

/** Footer text set by the admin (Settings → Contact Info). */
export function FooterDescription() {
  const { settings } = usePortalSettings();
  const text = (settings.footerDescription ?? "").trim();
  return text ? <p className="mt-5 max-w-md text-sm leading-6 text-slate-400">{text}</p> : null;
}

/** Address, phone and email cards. Each card hides itself when the admin leaves it empty. */
export function FooterContact() {
  const { settings } = usePortalSettings();
  const c = contactDetails(settings);
  const cards = [
    c.addressLine1 || c.addressLine2
      ? {
          key: "address",
          icon: MapPin,
          label: "Visit us",
          value: (
            <>
              {c.addressLine1}
              {c.addressLine1 && c.addressLine2 && <br />}
              {c.addressLine2}
            </>
          ),
          href: c.mapsHref,
          external: true,
        }
      : null,
    c.phone ? { key: "phone", icon: Phone, label: "Call us", value: c.phone, href: c.phoneHref, external: false } : null,
    c.email ? { key: "email", icon: Mail, label: "Email us", value: c.email, href: c.emailHref, external: false } : null,
  ].filter((card): card is NonNullable<typeof card> => card !== null);

  if (!cards.length) return null;

  return (
    <address className="grid gap-3 not-italic sm:grid-cols-2 lg:grid-cols-3">
      {cards.map((card) => {
        const Icon = card.icon;
        const body = (
          <>
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-400/10 text-emerald-300 ring-1 ring-emerald-400/20 transition group-hover:bg-emerald-400/20">
              <Icon className="h-[18px] w-[18px]" />
            </span>
            <span className="min-w-0">
              <span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">{card.label}</span>
              <span className="mt-0.5 block break-words text-sm font-medium leading-5 text-slate-200 transition group-hover:text-white">
                {card.value}
              </span>
            </span>
          </>
        );
        const className =
          "group flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition hover:border-white/20 hover:bg-white/[0.06]";
        return card.href ? (
          <a
            key={card.key}
            href={card.href}
            {...(card.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className={className}
          >
            {body}
          </a>
        ) : (
          <div key={card.key} className={className}>
            {body}
          </div>
        );
      })}
    </address>
  );
}
