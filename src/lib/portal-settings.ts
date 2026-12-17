"use client";

import { useEffect, useState } from "react";
import {
  DEFAULT_PORTAL_SETTINGS,
  mergePortalSettings,
  withCacheBust,
  type PortalSettings,
} from "./portal-settings-shared";

export type { PortalSettings };
export { DEFAULT_PORTAL_SETTINGS, withCacheBust };

const STORAGE_KEY = "cart2class_portal_settings_v2";
const SETTINGS_EVENT = "cart2class:settings-updated";

let memorySettings: PortalSettings | null = null;

/**
 * Instantly swaps the browser tab favicon & document title without removing
 * React/Next.js-managed <head> nodes (which would break React reconciliation).
 */
export function applyBrowserBranding(settings: PortalSettings) {
  if (typeof document === "undefined") return;

  const faviconHref = settings.faviconUrl
    ? withCacheBust(settings.faviconUrl, settings.brandingVersion)
    : `/favicon.png?v=${settings.brandingVersion || 1}`;

  // Update existing <link> hrefs in place so React's head reconciliation stays intact
  const existing = document.querySelectorAll<HTMLLinkElement>(
    'link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]'
  );

  if (existing.length > 0) {
    existing.forEach((link) => {
      if (link.href !== faviconHref) {
        link.href = faviconHref;
      }
    });
  } else {
    const link = document.createElement("link");
    link.rel = "icon";
    link.href = faviconHref;
    link.setAttribute("data-portal-favicon", "true");
    document.head.appendChild(link);
  }

  // Update tab title if it matches our portal pattern
  const brand = settings.platformName?.trim() || "Cart2Class";
  const org = settings.organizationName?.trim() || "A.L.M.A.";
  if (document.title) {
    if (document.title.includes("|")) {
      const prefix = document.title.split("|")[0].trim();
      document.title = `${prefix} | ${brand} · ${org}`;
    } else {
      document.title = `${brand} Portal · ${org}`;
    }
  }
}

export function hydratePortalSettings(
  serverSettings: PortalSettings,
  emit = false
) {
  const merged = mergePortalSettings(serverSettings);
  memorySettings = merged;
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    } catch {
      // ignore storage quota errors
    }
    if (emit) {
      window.dispatchEvent(new CustomEvent(SETTINGS_EVENT, { detail: merged }));
    }
  }
  return merged;
}

export function getPortalSettings(): PortalSettings {
  if (memorySettings) return memorySettings;
  if (typeof window === "undefined") {
    return DEFAULT_PORTAL_SETTINGS;
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PORTAL_SETTINGS;
    return mergePortalSettings(JSON.parse(raw));
  } catch {
    return DEFAULT_PORTAL_SETTINGS;
  }
}

function broadcast(updated: PortalSettings): PortalSettings {
  const merged = mergePortalSettings(updated);
  memorySettings = merged;
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    } catch {
      // ignore
    }
    applyBrowserBranding(merged);
    window.dispatchEvent(new CustomEvent(SETTINGS_EVENT, { detail: merged }));
  }
  return merged;
}

export async function savePortalSettings(
  partial: Partial<PortalSettings>
): Promise<PortalSettings> {
  const res = await fetch("/api/portal-settings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({ settings: partial }),
  });

  const data = (await res.json()) as { settings?: PortalSettings; error?: string };
  if (!res.ok || !data.settings) {
    throw new Error(data.error || "Failed to save portal settings.");
  }

  return broadcast(data.settings);
}

export async function uploadPortalAsset(
  assetType: "logo" | "favicon",
  file: File
): Promise<PortalSettings> {
  const form = new FormData();
  form.append("assetType", assetType);
  form.append("file", file);

  const res = await fetch("/api/portal-settings", {
    method: "POST",
    cache: "no-store",
    body: form,
  });

  const data = (await res.json()) as { settings?: PortalSettings; error?: string };
  if (!res.ok || !data.settings) {
    throw new Error(data.error || `Failed to upload ${assetType}.`);
  }

  return broadcast(data.settings);
}

export async function uploadMusicTrack(
  file: File,
  trackName?: string,
  makeActive = true
): Promise<PortalSettings> {
  const form = new FormData();
  form.append("assetType", "music");
  form.append("file", file);
  if (trackName?.trim()) form.append("trackName", trackName.trim());
  form.append("makeActive", makeActive ? "true" : "false");

  const res = await fetch("/api/portal-settings", {
    method: "POST",
    cache: "no-store",
    body: form,
  });

  const data = (await res.json()) as { settings?: PortalSettings; error?: string };
  if (!res.ok || !data.settings) {
    throw new Error(data.error || "Failed to upload music track.");
  }

  return broadcast(data.settings);
}

export async function removeMusicTrack(trackId: string): Promise<PortalSettings> {
  const res = await fetch("/api/portal-settings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({ removeMusicTrackId: trackId }),
  });

  const data = (await res.json()) as { settings?: PortalSettings; error?: string };
  if (!res.ok || !data.settings) {
    throw new Error(data.error || "Failed to remove music track.");
  }

  return broadcast(data.settings);
}

export async function removePortalAsset(
  assetType: "logo" | "favicon"
): Promise<PortalSettings> {
  const res = await fetch("/api/portal-settings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({ removeAsset: assetType }),
  });

  const data = (await res.json()) as { settings?: PortalSettings; error?: string };
  if (!res.ok || !data.settings) {
    throw new Error(data.error || `Failed to remove ${assetType}.`);
  }

  return broadcast(data.settings);
}

export async function resetPortalSettings(): Promise<PortalSettings> {
  const res = await fetch("/api/portal-settings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({ reset: true }),
  });

  const data = (await res.json()) as { settings?: PortalSettings; error?: string };
  if (!res.ok || !data.settings) {
    throw new Error(data.error || "Failed to reset portal settings.");
  }

  return broadcast(data.settings);
}

export function usePortalSettings() {
  const [settings, setSettings] = useState<PortalSettings>(getPortalSettings);

  useEffect(() => {
    setSettings(getPortalSettings());

    const handler = (event: Event) => {
      const customEvent = event as CustomEvent<PortalSettings>;
      if (customEvent.detail) {
        setSettings(customEvent.detail);
      } else {
        setSettings(getPortalSettings());
      }
    };

    window.addEventListener(SETTINGS_EVENT, handler);
    window.addEventListener("storage", handler);

    return () => {
      window.removeEventListener(SETTINGS_EVENT, handler);
      window.removeEventListener("storage", handler);
    };
  }, []);

  return {
    settings,
    saveSettings: savePortalSettings,
    uploadAsset: uploadPortalAsset,
    removeAsset: removePortalAsset,
    uploadMusic: uploadMusicTrack,
    removeMusic: removeMusicTrack,
    resetSettings: resetPortalSettings,
  };
}
