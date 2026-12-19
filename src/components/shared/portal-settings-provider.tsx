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

  // Global form validation highlighter: whenever any form across the portal is
  // submitted with missing/invalid required fields, mark the form so every
  // required field highlights clearly in red.
  useEffect(() => {
    const onInvalid = (event: Event) => {
      const target = event.target as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null;
      const form = target?.form;
      if (form) {
        form.setAttribute("data-show-validation", "true");
      }
    };
    const onSubmit = (event: Event) => {
      const form = event.target as HTMLFormElement | null;
      if (form && form.checkValidity()) {
        form.removeAttribute("data-show-validation");
      }
    };
    document.addEventListener("invalid", onInvalid, true);
    document.addEventListener("submit", onSubmit, true);
    return () => {
      document.removeEventListener("invalid", onInvalid, true);
      document.removeEventListener("submit", onSubmit, true);
    };
  }, []);

  return <>{children}</>;
}
