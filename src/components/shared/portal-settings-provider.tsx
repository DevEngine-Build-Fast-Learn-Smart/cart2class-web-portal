"use client";

import { useEffect, useRef } from "react";
import {
  applyBrowserBranding,
  hydratePortalSettings,
  type PortalSettings,
} from "@/lib/portal-settings";

export function PortalSettingsProvider({
  initialSettings,
  children,
}: {
  initialSettings: PortalSettings;
  children: React.ReactNode;
}) {
  // Hydrate memory silently on render (no event dispatch during render)
  const hydratedRef = useRef<number | null>(null);
  if (hydratedRef.current !== initialSettings.brandingVersion) {
    hydratePortalSettings(initialSettings, false);
    hydratedRef.current = initialSettings.brandingVersion;
  }

  useEffect(() => {
    hydratePortalSettings(initialSettings, true);
    applyBrowserBranding(initialSettings);
  }, [initialSettings]);

  return <>{children}</>;
}
