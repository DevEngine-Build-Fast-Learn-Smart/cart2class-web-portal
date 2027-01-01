import { DEFAULT_CLOUD_VOICE, type CloudVoiceSettings } from "./voice/voice-shared";

export type AppVoiceProfileId =
  | "sweet_guide"
  | "cheerful_buddy"
  | "calm_teacher"
  | "friendly_coach"
  | "playful_spark";

export interface CustomMusicTrack {
  id: string;
  name: string;
  url: string;
  storagePath: string;
  createdAt: string;
}

export const BUILT_IN_VOICE_PROFILES: ReadonlyArray<{
  id: AppVoiceProfileId;
  name: string;
  description: string;
  gender: "female" | "male";
  defaultRate: number;
  defaultPitch: number;
}> = [
  {
    id: "sweet_guide",
    name: "Warm Storyteller",
    description: "Clear, gentle female voice (default for K–2 reading)",
    gender: "female",
    defaultRate: 0.44,
    defaultPitch: 1.12,
  },
  {
    id: "cheerful_buddy",
    name: "Cheerful Explorer",
    description: "Upbeat, energetic female guide for grocery missions",
    gender: "female",
    defaultRate: 0.5,
    defaultPitch: 1.22,
  },
  {
    id: "calm_teacher",
    name: "Calm Classroom Teacher",
    description: "Slow, steady pronunciation ideal for early phonics",
    gender: "female",
    defaultRate: 0.38,
    defaultPitch: 1.02,
  },
  {
    id: "friendly_coach",
    name: "Friendly Coach",
    description: "Warm, encouraging male voice for math & aisle challenges",
    gender: "male",
    defaultRate: 0.45,
    defaultPitch: 0.98,
  },
  {
    id: "playful_spark",
    name: "Playful Spark",
    description: "Bright, lively kid-friendly companion voice",
    gender: "female",
    defaultRate: 0.48,
    defaultPitch: 1.28,
  },
];

export const BUILT_IN_MUSIC_TRACKS: ReadonlyArray<{
  id: string;
  name: string;
  description: string;
}> = [
  {
    id: "garden",
    name: "Sunny Garden",
    description: "Soft, cheerful daytime loop (bundled offline)",
  },
  {
    id: "meadow",
    name: "Gentle Meadow",
    description: "Warm acoustic kalimba arpeggio (bundled offline)",
  },
  {
    id: "cloud",
    name: "Dreamy Clouds",
    description: "Calm music-box pad for focused reading (bundled offline)",
  },
  {
    id: "market",
    name: "Happy Market",
    description: "Playful upbeat xylophone grocery groove (bundled offline)",
  },
];

export interface PortalSettings extends CloudVoiceSettings {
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

  // Public contact details (website footer). Empty = hidden.
  contactPhone: string;
  contactEmail: string;
  contactAddressLine1: string;
  contactAddressLine2: string;
  footerDescription: string;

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

  // Mobile App Voice-Over & Background Music
  appVoiceEnabled: boolean;
  appVoiceProfile: AppVoiceProfileId;
  appVoiceRate: number;
  appVoicePitch: number;
  appVoiceVolume: number;
  appMusicEnabled: boolean;
  appMusicVolume: number;
  appActiveMusicId: string;
  appCustomMusicTracks: CustomMusicTrack[];
  appAllowUserAudioSwitch: boolean;

  // App Marketing & Store Download Links (Public Landing Page)
  appMarketingEnabled: boolean;
  appMarketingHeading: string;
  appMarketingSubtitle: string;
  appStoreUrl: string;
  playStoreUrl: string;
  appUnpublishedTitle: string;
  appUnpublishedMessage: string;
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
    "CART2CLASS LEARNING PROGRAM · KEEP PRIVATE · DO NOT SHARE PUBLICLY",

  schoolYear: "2026–2027",
  maxStudentsPerClass: 30,
  qrCodeExpiryPolicy: "school_year",
  allowParentSelfLink: true,
  requireTeacherVerification: false,

  storeCheckinFrequency: "monthly",
  maxStarsPerVisit: 5,

  appVoiceEnabled: true,
  appVoiceProfile: "sweet_guide",
  appVoiceRate: 0.44,
  appVoicePitch: 1.12,
  appVoiceVolume: 0.8,
  appMusicEnabled: false,
  appMusicVolume: 0.2,
  appActiveMusicId: "garden",
  appCustomMusicTracks: [],
  appAllowUserAudioSwitch: true,

  ...DEFAULT_CLOUD_VOICE,

  contactPhone: "(251) 512-8277",
  contactEmail: "info@cart2class.com",
  contactAddressLine1: "4049 US Highway 231",
  contactAddressLine2: "Wetumpka, Alabama 36093",
  footerDescription:
    "Turning everyday grocery trips into supervised K–2 reading and math practice, connecting classrooms, families, and neighborhood stores.",

  appMarketingEnabled: true,
  appMarketingHeading: "Get the Cart2Class Mobile App",
  appMarketingSubtitle:
    "Scan grocery barcodes, practice phonics and reading aloud, and earn classroom stars on iOS and Android.",
  appStoreUrl: "",
  playStoreUrl: "",
  appUnpublishedTitle: "Coming Soon to Mobile",
  appUnpublishedMessage:
    "The Cart2Class mobile app is currently finishing final store review and will be available for download shortly. Thank you for your patience — please check back soon or contact your school administrator for early access.",
};

export function mergePortalSettings(
  raw?: Partial<PortalSettings> | Record<string, unknown> | null
): PortalSettings {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_PORTAL_SETTINGS };
  }
  const merged = {
    ...DEFAULT_PORTAL_SETTINGS,
    ...(raw as Partial<PortalSettings>),
  };
  if (!Array.isArray(merged.appCustomMusicTracks)) {
    merged.appCustomMusicTracks = [];
  }
  // Older saved settings carried a formal "COPPA & FERPA COMPLIANT" claim on every
  // printed card. Replace that exact legacy default with the neutral wording.
  if (
    !merged.pdfComplianceNotice ||
    merged.pdfComplianceNotice ===
      "CART2CLASS PLATFORM · COPPA & FERPA COMPLIANT · AUTHORIZED SCHOOL BADGES"
  ) {
    merged.pdfComplianceNotice = DEFAULT_PORTAL_SETTINGS.pdfComplianceNotice;
  }
  return merged;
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
