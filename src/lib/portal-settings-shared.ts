export interface PortalSettings {
  // Dynamic Branding
  logoUrl: string; // custom logo URL (Supabase Storage URL, external URL, or "" for default)
  logoSource: "default" | "file" | "url";
  logoStoragePath?: string;
  faviconUrl: string; // custom favicon URL or "" for default
  faviconSource: "default" | "file" | "url";
  faviconStoragePath?: string;
  brandingVersion: number; // monotonically increasing timestamp for zero-cache busting
  platformName: string;
  tagline: string;
  organizationName: string;
  primaryColor: string;

  // PDF Export Settings
  pdfPaperFormat: "a4" | "letter";
  pdfHeaderTitle: string;
  pdfHeaderSubtitle: string;
  pdfShowCutGuides: boolean;
  pdfEmbedLogo: boolean;
  pdfTokenDisplay: "short" | "full" | "masked";
  pdfComplianceNotice: string;

  // Academic & Program Governance
  schoolYear: string;
  maxStudentsPerClass: number;
  qrCodeExpiryPolicy: "never" | "30_days" | "90_days" | "school_year";
  allowParentSelfLink: boolean;
  requireTeacherVerification: boolean;

  // Store Rules
  storeCheckinFrequency: "weekly" | "monthly" | "manual";
  maxStarsPerVisit: number;
}

export const DEFAULT_PORTAL_SETTINGS: PortalSettings = {
  logoUrl: "",
  logoSource: "default",
  logoStoragePath: "",
  faviconUrl: "",
  faviconSource: "default",
  faviconStoragePath: "",
  brandingVersion: 1,
  platformName: "Cart2Class",
  tagline: "Everyday learning, thoughtfully connected",
  organizationName: "A.L.M.A.",
  primaryColor: "#142B4A",

  pdfPaperFormat: "a4",
  pdfHeaderTitle: "CART2CLASS LEARNING NETWORK",
  pdfHeaderSubtitle: "A.L.M.A. Verified Official Educational Credential",
  pdfShowCutGuides: true,
  pdfEmbedLogo: true,
  pdfTokenDisplay: "short",
  pdfComplianceNotice:
    "CART2CLASS PLATFORM · COPPA & FERPA COMPLIANT · AUTHORIZED SCHOOL BADGES",

  schoolYear: "2026–2027",
  maxStudentsPerClass: 30,
  qrCodeExpiryPolicy: "school_year",
  allowParentSelfLink: true,
  requireTeacherVerification: false,

  storeCheckinFrequency: "monthly",
  maxStarsPerVisit: 5,
};

export function mergePortalSettings(
  raw?: Partial<PortalSettings> | Record<string, unknown> | null
): PortalSettings {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_PORTAL_SETTINGS };
  }
  return {
    ...DEFAULT_PORTAL_SETTINGS,
    ...(raw as Partial<PortalSettings>),
  };
}

/**
 * Append or replace the `?v=` cache-busting query param for non-data URLs
 * so browser & CDN caches never serve a stale logo or favicon.
 */
export function withCacheBust(url: string, version?: number): string {
  if (!url) return "";
  if (url.startsWith("data:")) return url;
  const v = version || Date.now();
  try {
    const isAbsolute = /^https?:\/\//i.test(url);
    const parsed = new URL(url, isAbsolute ? undefined : "http://local.invalid");
    parsed.searchParams.set("v", String(v));
    return isAbsolute ? parsed.toString() : `${parsed.pathname}${parsed.search}`;
  } catch {
    const sep = url.includes("?") ? "&" : "?";
    return `${url}${sep}v=${v}`;
  }
}
