"use client";

import Image from "next/image";
import { usePortalSettings, withCacheBust } from "@/lib/portal-settings";

export function BrandLogo({
  width = 48,
  height = 48,
  className = "h-full w-full object-contain",
  alt,
  priority = false,
}: {
  width?: number;
  height?: number;
  className?: string;
  alt?: string;
  priority?: boolean;
}) {
  const { settings } = usePortalSettings();
  const resolvedAlt = alt || `${settings.platformName || "Cart2Class"} logo`;

  if (settings.logoUrl) {
    const src = withCacheBust(settings.logoUrl, settings.brandingVersion);
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        key={src}
        src={src}
        width={width}
        height={height}
        alt={resolvedAlt}
        className={className}
      />
    );
  }

  return (
    <Image
      src="/cart2class-logo.png"
      width={width}
      height={height}
      alt={resolvedAlt}
      className={className}
      priority={priority}
    />
  );
}

export function BrandName() {
  const { settings } = usePortalSettings();
  return <>{settings.platformName || "Cart2Class"}</>;
}

export function BrandTagline() {
  const { settings } = usePortalSettings();
  return <>{settings.tagline || "Everyday learning, thoughtfully connected"}</>;
}

export function BrandOrganization() {
  const { settings } = usePortalSettings();
  return <>{settings.organizationName || "A.L.M.A."}</>;
}
