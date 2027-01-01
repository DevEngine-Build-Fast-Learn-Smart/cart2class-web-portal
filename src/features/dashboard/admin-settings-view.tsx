"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Building2,
  FileText,
  Upload,
  Link as LinkIcon,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Save,
  ShieldCheck,
  Palette,
  Globe,
  Loader2,
  Trash2,
  Volume2,
  Music,
  Play,
  Check,
  AlertTriangle,
  Download,
  Smartphone,
  ExternalLink,
  AudioLines,
  Settings2,
  Contact,
  Mail,
  MapPin,
  Phone,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AppDownloadButtons } from "@/components/shared/app-download-buttons";
import { CONTACT_INFO, contactDetails } from "@/lib/contact-info";
import {
  usePortalSettings,
  withCacheBust,
  type PortalSettings,
} from "@/lib/portal-settings";
import { BUILT_IN_MUSIC_TRACKS } from "@/lib/portal-settings-shared";
import { compressImage } from "@/lib/utils/image-compression";
import { VoiceStudioPanel } from "./voice-studio-panel";

type Row = Record<string, unknown>;

const SETTINGS_SECTIONS = [
  { id: "branding", label: "Branding", short: "Name, logo & favicon", help: "Your portal name, logo and browser icon.", icon: Palette, group: "Portal" },
  { id: "contact", label: "Contact Info", short: "Address, phone & email", help: "The address, phone and email shown in the website footer.", icon: Contact, group: "Portal" },
  { id: "pdf", label: "PDF & Badges", short: "QR cards & printing", help: "How printed QR cards, badges and PDFs look.", icon: FileText, group: "Portal" },
  { id: "voice", label: "App Voice", short: "ElevenLabs narration", help: "The voice that reads every lesson in the student app.", icon: AudioLines, group: "Student app" },
  { id: "audio", label: "Read-Aloud & Music", short: "Narration & background music", help: "Read-aloud and background music in the student app.", icon: Music, group: "Student app" },
  { id: "marketing", label: "App Marketing", short: "App download links", help: "App Store and Google Play links on the website, and the message shown before launch.", icon: Smartphone, group: "Student app" },
  { id: "governance", label: "Program Rules", short: "School & family policies", help: "Academic and family policies for the program.", icon: ShieldCheck, group: "Program" },
  { id: "stores", label: "Store Policies", short: "Store & check-in rules", help: "Rules for partner grocery stores and check-in signs.", icon: Building2, group: "Program" },
  { id: "danger", label: "Danger Zone", short: "Clear all data", help: "Permanent actions. Please be careful here.", icon: AlertTriangle, group: "Advanced" },
] as const;

export function AdminSettingsView({
  organizations = [],
}: {
  organizations: Row[];
}) {
  void organizations;
  const router = useRouter();
  const {
    settings,
    saveSettings,
    uploadAsset,
    removeAsset,
    uploadMusic,
    removeMusic,
    resetSettings,
  } = usePortalSettings();

  const logoInputRef = useRef<HTMLInputElement>(null);
  const faviconInputRef = useRef<HTMLInputElement>(null);
  const musicInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState<PortalSettings>(settings);
  const [logoUrlInput, setLogoUrlInput] = useState("");
  const [faviconUrlInput, setFaviconUrlInput] = useState("");
  const [musicTrackName, setMusicTrackName] = useState("");
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingFavicon, setUploadingFavicon] = useState(false);
  const [uploadingMusic, setUploadingMusic] = useState(false);
  const [removingMusicId, setRemovingMusicId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [wipeConfirmText, setWipeConfirmText] = useState("");
  const [wipingData, setWipingData] = useState(false);
  const [downloadingBackup, setDownloadingBackup] = useState(false);
  const [autoBackupBeforeWipe, setAutoBackupBeforeWipe] = useState(true);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<
    "branding" | "contact" | "voice" | "audio" | "marketing" | "pdf" | "governance" | "stores" | "danger"
  >("branding");

  // Deep link: /admin/settings?tab=voice opens the ElevenLabs Voice tab.
  useEffect(() => {
    const tab = new URLSearchParams(window.location.search).get("tab");
    if (tab === "voice" || tab === "audio") setActiveTab(tab);
  }, []);

  // Keep form in sync whenever server/client settings hydrate or update
  useEffect(() => {
    setFormData(settings);
  }, [settings]);

  const showSuccess = (msg: string) => {
    setErrorMsg(null);
    setSuccessMsg(msg);
    setTimeout(() => {
      setSuccessMsg((prev) => (prev === msg ? null : prev));
    }, 4500);
  };

  const updateField = <K extends keyof PortalSettings>(
    key: K,
    value: PortalSettings[K]
  ) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  // Instant Logo Upload → Supabase Storage (unique filename + cache bust) + DB
  const handleLogoFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const picked = e.target.files?.[0];
    e.target.value = "";
    if (!picked) return;

    if (!picked.type.startsWith("image/")) {
      setErrorMsg("Please select a valid image file (PNG, JPG, SVG, or WebP).");
      return;
    }
    const file = await compressImage(picked, { maxDimension: 1024, quality: 0.9 });
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg("Logo file exceeds 5MB. Please choose a smaller image.");
      return;
    }

    setErrorMsg(null);
    setUploadingLogo(true);
    try {
      const updated = await uploadAsset("logo", file);
      setFormData(updated);
      router.refresh();
      showSuccess("Portal logo updated live across all pages (cache cleared).");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to upload portal logo."
      );
    } finally {
      setUploadingLogo(false);
    }
  };

  // Instant Favicon Upload → Supabase Storage (unique filename + live tab swap) + DB
  const handleFaviconFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const picked = e.target.files?.[0];
    e.target.value = "";
    if (!picked) return;
    // ICO/SVG are left untouched; large PNG/WebP favicons are scaled down.
    const file = await compressImage(picked, { maxDimension: 256, quality: 0.9, minBytes: 0 });

    const validExt =
      file.type.startsWith("image/") ||
      file.name.toLowerCase().endsWith(".ico");
    if (!validExt) {
      setErrorMsg("Please select a valid favicon file (PNG, ICO, SVG, or WebP).");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setErrorMsg("Favicon file exceeds 2MB. Please choose a smaller file.");
      return;
    }

    setErrorMsg(null);
    setUploadingFavicon(true);
    try {
      const updated = await uploadAsset("favicon", file);
      setFormData(updated);
      router.refresh();
      showSuccess("Website favicon updated live in browser tabs.");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to upload favicon."
      );
    } finally {
      setUploadingFavicon(false);
    }
  };

  // Apply external Logo URL immediately
  const handleApplyLogoUrl = async () => {
    const trimmed = logoUrlInput.trim();
    if (!trimmed) {
      setErrorMsg("Please enter a valid logo image URL.");
      return;
    }
    setErrorMsg(null);
    setUploadingLogo(true);
    try {
      const updated = await saveSettings({
        logoUrl: trimmed,
        logoSource: "url",
      });
      setFormData(updated);
      setLogoUrlInput("");
      router.refresh();
      showSuccess("Portal logo updated from URL.");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to apply logo URL."
      );
    } finally {
      setUploadingLogo(false);
    }
  };

  // Apply external Favicon URL immediately
  const handleApplyFaviconUrl = async () => {
    const trimmed = faviconUrlInput.trim();
    if (!trimmed) {
      setErrorMsg("Please enter a valid favicon URL.");
      return;
    }
    setErrorMsg(null);
    setUploadingFavicon(true);
    try {
      const updated = await saveSettings({
        faviconUrl: trimmed,
        faviconSource: "url",
      });
      setFormData(updated);
      setFaviconUrlInput("");
      router.refresh();
      showSuccess("Website favicon updated from URL.");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to apply favicon URL."
      );
    } finally {
      setUploadingFavicon(false);
    }
  };

  const handleRemoveLogo = async () => {
    setErrorMsg(null);
    setUploadingLogo(true);
    try {
      const updated = await removeAsset("logo");
      setFormData(updated);
      router.refresh();
      showSuccess("Restored default portal logo.");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to reset logo."
      );
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleRemoveFavicon = async () => {
    setErrorMsg(null);
    setUploadingFavicon(true);
    try {
      const updated = await removeAsset("favicon");
      setFormData(updated);
      router.refresh();
      showSuccess("Restored default website favicon.");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to reset favicon."
      );
    } finally {
      setUploadingFavicon(false);
    }
  };

  const handleMusicFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      setErrorMsg("Audio file exceeds 15MB. Please choose a smaller track.");
      return;
    }
    setErrorMsg(null);
    setUploadingMusic(true);
    try {
      const updated = await uploadMusic(file, musicTrackName, true);
      setFormData(updated);
      setMusicTrackName("");
      router.refresh();
      showSuccess("Background music uploaded and set as active for the app!");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to upload audio track."
      );
    } finally {
      setUploadingMusic(false);
    }
  };

  const handleRemoveMusicTrack = async (trackId: string) => {
    setErrorMsg(null);
    setRemovingMusicId(trackId);
    try {
      const updated = await removeMusic(trackId);
      setFormData(updated);
      router.refresh();
      showSuccess("Custom background music track removed.");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to remove track."
      );
    } finally {
      setRemovingMusicId(null);
    }
  };

  const handleDownloadExcelBackup = async (): Promise<boolean> => {
    setErrorMsg(null);
    setDownloadingBackup(true);
    try {
      const res = await fetch("/api/admin/backup-excel", {
        method: "GET",
        cache: "no-store",
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || "Failed to generate Excel backup.");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `cart2class-backup-${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showSuccess("Full database Excel backup (.xlsx) downloaded!");
      return true;
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to download Excel backup."
      );
      return false;
    } finally {
      setDownloadingBackup(false);
    }
  };

  const handleFullDataWipe = async () => {
    if (wipeConfirmText.trim() !== "RESET ALL DATA") {
      setErrorMsg('Please type "RESET ALL DATA" exactly to confirm.');
      return;
    }
    if (
      !confirm(
        "FINAL WARNING: This will permanently delete all schools, classes, teachers, parents, students, QR cards, missions, stores, recordings, and notifications. Only Admin login credentials, legal policies, and portal branding will be kept. Continue?"
      )
    ) {
      return;
    }
    setErrorMsg(null);
    if (autoBackupBeforeWipe) {
      const ok = await handleDownloadExcelBackup();
      if (!ok) return;
    }
    setWipingData(true);
    try {
      const res = await fetch("/api/admin/reset-data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation: wipeConfirmText.trim() }),
      });
      const data = (await res.json()) as {
        error?: string;
        clearedTables?: number;
        removedUsers?: number;
        preservedAdmins?: number;
      };
      if (!res.ok) {
        throw new Error(data.error || "Failed to clear database.");
      }
      setWipeConfirmText("");
      router.refresh();
      showSuccess(
        `Database cleared cleanly (${data.removedUsers ?? 0} non-admin users removed, ${data.preservedAdmins ?? 1} admin account(s) preserved).`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to clear database."
      );
    } finally {
      setWipingData(false);
    }
  };

  const handleSave = async () => {
    setErrorMsg(null);
    setSaving(true);
    try {
      const updated = await saveSettings(formData);
      setFormData(updated);
      router.refresh();
      showSuccess("Portal settings saved and applied globally.");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to save settings."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRestoreDefaults = async () => {
    if (
      !confirm(
        "Restore all portal branding, favicon, and settings to factory defaults?"
      )
    ) {
      return;
    }
    setErrorMsg(null);
    setResetting(true);
    try {
      const defaults = await resetSettings();
      setFormData(defaults);
      setLogoUrlInput("");
      setFaviconUrlInput("");
      router.refresh();
      showSuccess("Restored all settings to factory defaults.");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to reset settings."
      );
    } finally {
      setResetting(false);
    }
  };

  const previewLogoSrc = formData.logoUrl
    ? withCacheBust(formData.logoUrl, formData.brandingVersion)
    : "/cart2class-logo.png";

  const previewFaviconSrc = formData.faviconUrl
    ? withCacheBust(formData.faviconUrl, formData.brandingVersion)
    : `/favicon.png?v=${formData.brandingVersion || 1}`;

  return (
    <main className="page-shell space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-start gap-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#0F1F38] text-white shadow-sm">
            <Settings2 className="h-6 w-6" />
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">Administration</p>
            <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-[#0F1F38]">Portal Settings</h1>
            <p className="mt-0.5 text-sm text-slate-500">
              {SETTINGS_SECTIONS.find((t) => t.id === activeTab)?.help ?? "Manage how Cart2Class looks and works."}
            </p>
          </div>
        </div>

        {activeTab !== "voice" && activeTab !== "danger" ? (
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              variant="secondary"
              disabled={resetting || saving}
              onClick={handleRestoreDefaults}
              className="h-10 rounded-xl border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
            >
              {resetting ? (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              ) : (
                <RotateCcw className="mr-1.5 h-3.5 w-3.5 text-slate-500" />
              )}
              Reset Defaults
            </Button>
            <Button
              type="button"
              disabled={saving || resetting}
              onClick={handleSave}
              className="h-10 rounded-xl bg-[#0F1F38] px-5 text-sm font-semibold text-white shadow-sm hover:bg-[#162C4E]"
            >
              {saving ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Save className="mr-1.5 h-3.5 w-3.5" />}
              Save Changes
            </Button>
          </div>
        ) : activeTab === "voice" ? (
          <p className="rounded-xl bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-700 ring-1 ring-violet-200">
            Voice changes are saved with the “Save voice” button below.
          </p>
        ) : null}
      </div>

      {/* Notifications */}
      {successMsg && (
        <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-900">
          <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[250px_minmax(0,1fr)] lg:items-start">
        {/* Settings menu: a wrapping grid on small screens, a sticky side menu on large screens (no scrollbars) */}
        <nav
          role="tablist"
          aria-label="Settings sections"
          className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:sticky lg:top-24 lg:grid-cols-1 lg:gap-1 lg:rounded-2xl lg:border lg:border-slate-200/80 lg:bg-white lg:p-2 lg:shadow-sm"
        >
          {SETTINGS_SECTIONS.map((tab, i) => {
            const Icon = tab.icon;
            const isDanger = tab.id === "danger";
            const isActive = activeTab === tab.id;
            const newGroup = i > 0 && SETTINGS_SECTIONS[i - 1].group !== tab.group;
            return (
              <div key={tab.id} className="contents">
                {(i === 0 || newGroup) && (
                  <p
                    className={`hidden px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 lg:block ${
                      i === 0 ? "pt-2" : "mt-2 border-t border-slate-100 pt-3"
                    }`}
                  >
                    {tab.group}
                  </p>
                )}
                <button
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={`group flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition lg:border-transparent ${
                    isActive
                      ? isDanger
                        ? "border-rose-200 bg-rose-50 text-rose-700"
                        : "border-[#0F1F38]/10 bg-[#0F1F38] text-white shadow-sm"
                      : isDanger
                        ? "border-slate-200 bg-white text-rose-600 hover:bg-rose-50"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-[#0F1F38]"
                  }`}
                >
                  <span
                    className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${
                      isActive
                        ? isDanger
                          ? "bg-rose-100 text-rose-700"
                          : "bg-white/15 text-white"
                        : isDanger
                          ? "bg-rose-50 text-rose-600"
                          : "bg-slate-100 text-slate-500 group-hover:text-[#0F1F38]"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-semibold">{tab.label}</span>
                    <span
                      className={`hidden truncate text-[11px] lg:block ${
                        isActive ? (isDanger ? "text-rose-600/80" : "text-white/70") : "text-slate-400"
                      }`}
                    >
                      {tab.short}
                    </span>
                  </span>
                </button>
              </div>
            );
          })}
        </nav>

        <div className="min-w-0 space-y-6">
      {/* Tab 1: Branding, Logo & Favicon */}
      {activeTab === "branding" && (
        <div className="grid gap-6 xl:grid-cols-[1.35fr_0.65fr]">
          {/* Left Column: Controls */}
          <div className="space-y-6">
            {/* Portal Identity */}
            <section className="rounded-2xl border border-slate-200/80 bg-white shadow-sm p-6 space-y-4">
              <div>
                <h2 className="text-base font-bold tracking-tight text-[#0F1F38]">
                  Portal Name & Identity
                </h2>
                <p className="mt-1 text-[13px] leading-5 text-slate-500">
                  Displayed in the sidebar, browser tab title, landing page, login pages, and PDF exports.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-[13px] font-semibold text-slate-700">
                    Portal Name
                  </label>
                  <input
                    type="text"
                    value={formData.platformName}
                    onChange={(e) => updateField("platformName", e.target.value)}
                    placeholder="e.g. Cart2Class"
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-[#0F1F38] focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100 hover:border-slate-300 transition"
                  />
                </div>

                <div>
                  <label className="text-[13px] font-semibold text-slate-700">
                    Organization Name
                  </label>
                  <input
                    type="text"
                    value={formData.organizationName}
                    onChange={(e) =>
                      updateField("organizationName", e.target.value)
                    }
                    placeholder="e.g. A.L.M.A."
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-[#0F1F38] focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100 hover:border-slate-300 transition"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-[13px] font-semibold text-slate-700">
                    Tagline
                  </label>
                  <input
                    type="text"
                    value={formData.tagline}
                    onChange={(e) => updateField("tagline", e.target.value)}
                    placeholder="e.g. Everyday learning, thoughtfully connected"
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100 hover:border-slate-300 transition"
                  />
                </div>
              </div>
            </section>

            {/* Web Portal Logo */}
            <section className="rounded-2xl border border-slate-200/80 bg-white shadow-sm p-6 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold tracking-tight text-[#0F1F38]">
                    Web Portal Logo
                  </h2>
                  <p className="mt-1 text-[13px] leading-5 text-slate-500">
                    Uploads immediately with automatic cache-busting—no browser refresh needed.
                  </p>
                </div>
                {formData.logoUrl && (
                  <button
                    type="button"
                    disabled={uploadingLogo}
                    onClick={handleRemoveLogo}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Restore Default
                  </button>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={uploadingLogo}
                  onClick={() => logoInputRef.current?.click()}
                  className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-5 text-center transition hover:border-blue-400 hover:bg-blue-50/30 disabled:opacity-60"
                >
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/svg+xml,image/webp"
                    onChange={handleLogoFileUpload}
                    className="hidden"
                  />
                  <div className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-blue-600">
                    {uploadingLogo ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Upload className="h-4 w-4" />
                    )}
                  </div>
                  <p className="mt-2.5 text-xs font-bold text-[#0F1F38]">
                    {uploadingLogo ? "Uploading logo..." : "Upload Logo Image"}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    PNG, JPG, SVG, WebP · up to 5MB
                  </p>
                </button>

                <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F1F38]">
                      <LinkIcon className="h-3.5 w-3.5 text-blue-600" />
                      <span>Or paste Logo URL</span>
                    </div>
                    <input
                      type="url"
                      placeholder="https://example.com/logo.png"
                      value={logoUrlInput}
                      onChange={(e) => setLogoUrlInput(e.target.value)}
                      className="mt-2 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100 hover:border-slate-300 transition"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={uploadingLogo || !logoUrlInput.trim()}
                    onClick={handleApplyLogoUrl}
                    className="mt-3 h-8 w-full rounded-lg border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Apply Logo URL
                  </Button>
                </div>
              </div>
            </section>

            {/* Website Favicon */}
            <section className="rounded-2xl border border-slate-200/80 bg-white shadow-sm p-6 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold tracking-tight text-[#0F1F38]">
                    Website Favicon
                  </h2>
                  <p className="mt-1 text-[13px] leading-5 text-slate-500">
                    Shown in browser tabs and bookmarks. Updates immediately with zero stale cache.
                  </p>
                </div>
                {formData.faviconUrl && (
                  <button
                    type="button"
                    disabled={uploadingFavicon}
                    onClick={handleRemoveFavicon}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Restore Default
                  </button>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={uploadingFavicon}
                  onClick={() => faviconInputRef.current?.click()}
                  className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-5 text-center transition hover:border-blue-400 hover:bg-blue-50/30 disabled:opacity-60"
                >
                  <input
                    ref={faviconInputRef}
                    type="file"
                    accept="image/png,image/x-icon,image/vnd.microsoft.icon,image/svg+xml,image/webp,.ico"
                    onChange={handleFaviconFileUpload}
                    className="hidden"
                  />
                  <div className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-blue-600">
                    {uploadingFavicon ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Globe className="h-4 w-4" />
                    )}
                  </div>
                  <p className="mt-2.5 text-xs font-bold text-[#0F1F38]">
                    {uploadingFavicon ? "Uploading favicon..." : "Upload Favicon"}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    PNG, ICO, SVG, WebP · 32×32 or 64×64 recommended
                  </p>
                </button>

                <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F1F38]">
                      <LinkIcon className="h-3.5 w-3.5 text-blue-600" />
                      <span>Or paste Favicon URL</span>
                    </div>
                    <input
                      type="url"
                      placeholder="https://example.com/favicon.png"
                      value={faviconUrlInput}
                      onChange={(e) => setFaviconUrlInput(e.target.value)}
                      className="mt-2 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100 hover:border-slate-300 transition"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={uploadingFavicon || !faviconUrlInput.trim()}
                    onClick={handleApplyFaviconUrl}
                    className="mt-3 h-8 w-full rounded-lg border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Apply Favicon URL
                  </Button>
                </div>
              </div>
            </section>
          </div>

          {/* Right Column: Live Previews */}
          <div className="space-y-4">
            {/* Preview 1: Browser Tab */}
            <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Browser Tab Preview
              </p>
              <div className="mt-3 rounded-xl border border-slate-200 bg-slate-100 p-2">
                <div className="flex items-center gap-2 rounded-lg bg-white px-3 py-2 shadow-2xs">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    key={previewFaviconSrc}
                    src={previewFaviconSrc}
                    alt="Favicon preview"
                    className="h-4 w-4 shrink-0 rounded-xs object-contain"
                  />
                  <span className="truncate text-xs font-semibold text-slate-700">
                    {formData.platformName || "Cart2Class"} Portal ·{" "}
                    {formData.organizationName || "A.L.M.A."}
                  </span>
                </div>
              </div>
            </div>

            {/* Preview 2: Sidebar Header */}
            <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Sidebar Header Preview
              </p>
              <div className="mt-3 flex items-center gap-3 rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-3.5">
                <div className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-xl border border-slate-200 bg-white p-1">
                  {formData.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={previewLogoSrc}
                      src={previewLogoSrc}
                      alt="Logo preview"
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <Image
                      src="/cart2class-logo.png"
                      width={36}
                      height={36}
                      alt="Default logo"
                      className="h-full w-full object-contain"
                    />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold text-[#0F1F38]">
                    {formData.platformName || "Cart2Class"}
                  </p>
                  <p className="truncate text-[11px] font-semibold text-slate-500">
                    {formData.organizationName || "A.L.M.A."} Administrator
                  </p>
                </div>
              </div>
            </div>

            {/* Preview 3: PDF Credential Header */}
            <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                PDF Credential Preview
              </p>
              <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-center">
                <div className="mx-auto grid h-12 w-12 place-items-center overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5">
                  {formData.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={previewLogoSrc}
                      src={previewLogoSrc}
                      alt="PDF logo preview"
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <Image
                      src="/cart2class-logo.png"
                      width={44}
                      height={44}
                      alt="Default logo"
                      className="h-full w-full object-contain"
                    />
                  )}
                </div>
                <p className="mt-2 text-sm font-extrabold text-[#0F1F38]">
                  {formData.platformName || "Cart2Class"}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {formData.tagline || "Everyday learning, thoughtfully connected"}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Contact details shown in the public website footer */}
      {activeTab === "contact" && (
        <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
          <section className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
            <div>
              <h2 className="text-base font-bold text-[#0F1F38]">Contact details</h2>
              <p className="mt-1 text-[13px] text-slate-500">
                Shown in the footer of every public page. Leave a field empty (or press the bin) to hide it. Press{" "}
                <span className="font-semibold text-slate-700">Save Changes</span> to publish.
              </p>
            </div>
            {(
              [
                { key: "contactPhone", label: "Phone number", placeholder: "(251) 512-8277", type: "tel", icon: Phone },
                { key: "contactEmail", label: "Email address", placeholder: "info@cart2class.com", type: "email", icon: Mail },
                { key: "contactAddressLine1", label: "Street address", placeholder: "4049 US Highway 231", type: "text", icon: MapPin },
                { key: "contactAddressLine2", label: "City, state and ZIP", placeholder: "Wetumpka, Alabama 36093", type: "text", icon: MapPin },
              ] as const
            ).map((field) => {
              const Icon = field.icon;
              const value = (formData[field.key] as string | undefined) ?? "";
              return (
                <div key={field.key}>
                  <label htmlFor={field.key} className="text-[13px] font-semibold text-slate-700">
                    {field.label}
                  </label>
                  <div className="mt-1.5 flex gap-2">
                    <div className="relative flex-1">
                      <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id={field.key}
                        type={field.type}
                        value={value}
                        onChange={(e) => updateField(field.key, e.target.value)}
                        placeholder={field.placeholder}
                        className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-800 transition hover:border-slate-300 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => updateField(field.key, "")}
                      disabled={!value}
                      title={`Remove ${field.label.toLowerCase()}`}
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  {!value && <p className="mt-1 text-[11px] text-amber-600">Hidden on the website.</p>}
                  {field.key === "contactEmail" && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) && (
                    <p className="mt-1 text-[11px] text-rose-600">This doesn’t look like an email address yet.</p>
                  )}
                </div>
              );
            })}
            <div>
              <label htmlFor="footerDescription" className="text-[13px] font-semibold text-slate-700">
                Footer description
              </label>
              <textarea
                id="footerDescription"
                rows={3}
                maxLength={300}
                value={formData.footerDescription ?? ""}
                onChange={(e) => updateField("footerDescription", e.target.value)}
                className="mt-1.5 w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 transition hover:border-slate-300 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
              />
              <p className="mt-1 text-[11px] text-slate-400">{(formData.footerDescription ?? "").length}/300</p>
            </div>
            <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => {
                  updateField("contactPhone", CONTACT_INFO.phone);
                  updateField("contactEmail", CONTACT_INFO.email);
                  updateField("contactAddressLine1", CONTACT_INFO.addressLine1);
                  updateField("contactAddressLine2", CONTACT_INFO.addressLine2);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Restore original details
              </button>
            </div>
          </section>

          <aside className="space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">Footer preview</p>
            <div className="space-y-2.5 rounded-2xl bg-[#0B1B31] p-4 text-slate-200 shadow-sm">
              {(() => {
                const c = contactDetails(formData);
                const rows = [
                  c.addressLine1 || c.addressLine2
                    ? { icon: MapPin, label: "Visit us", value: [c.addressLine1, c.addressLine2].filter(Boolean).join(", ") }
                    : null,
                  c.phone ? { icon: Phone, label: "Call us", value: c.phone } : null,
                  c.email ? { icon: Mail, label: "Email us", value: c.email } : null,
                ].filter((r): r is NonNullable<typeof r> => r !== null);
                if (!rows.length) return <p className="text-xs text-slate-400">No contact details will be shown.</p>;
                return rows.map((r) => {
                  const Icon = r.icon;
                  return (
                    <div key={r.label} className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-emerald-400/10 text-emerald-300">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">{r.label}</span>
                        <span className="block break-words text-[13px] font-medium">{r.value}</span>
                      </span>
                    </div>
                  );
                });
              })()}
            </div>
            <p className="text-[11px] leading-4 text-slate-500">
              The Contact page and legal pages have their own text under Legal &amp; policies. Update them there too if the
              details change.
            </p>
          </aside>
        </div>
      )}

      {/* Tab: ElevenLabs natural narration */}
      {activeTab === "voice" && (
        <VoiceStudioPanel
          settings={settings}
          onSave={async (partial) => {
            const updated = await saveSettings(partial);
            setFormData(updated);
            return updated;
          }}
        />
      )}

      {/* Tab 2: Read-aloud & Background Music */}
      {activeTab === "audio" && (
        <div className="space-y-6">
          {/* Read-aloud (the voice itself is chosen in the ElevenLabs Voice tab) */}
          <section className="rounded-2xl border border-slate-200/80 bg-white shadow-sm p-6 space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600">
                  <Volume2 className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold tracking-tight text-[#0F1F38]">
                    Read-Aloud
                  </h2>
                  <p className="mt-1 text-[13px] leading-5 text-slate-500">
                    The app speaks with one voice — the ElevenLabs voice you choose. If a line is ever unavailable (no internet before packing, or credits run out), one clear built-in backup voice reads it automatically.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setActiveTab("voice")}
                className="h-9 shrink-0 rounded-lg border-slate-200 bg-white px-3.5 text-xs font-semibold text-[#0F1F38] hover:bg-slate-50"
              >
                <AudioLines className="mr-1.5 h-3.5 w-3.5 text-violet-600" />
                Choose voice
              </Button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span>Default Voice Volume</span>
                  <span className="font-bold text-blue-700">
                    {Math.round(formData.appVoiceVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={formData.appVoiceVolume}
                  onChange={(e) =>
                    updateField("appVoiceVolume", Number(e.target.value))
                  }
                  className="mt-2.5 w-full accent-blue-600"
                />
                <div className="mt-1 flex justify-between text-[10px] text-slate-400">
                  <span>0%</span>
                  <span>100%</span>
                </div>
              </div>

              <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div>
                  <p className="text-sm font-bold text-[#0F1F38]">
                    Read Aloud by Default
                  </p>
                  <p className="text-xs text-slate-500">
                    Turns narration on automatically for learners.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={formData.appVoiceEnabled}
                  onChange={(e) =>
                    updateField("appVoiceEnabled", e.target.checked)
                  }
                  className="h-4 w-4 rounded border-slate-300 text-blue-600"
                />
              </label>
            </div>
          </section>

          {/* Background Music Configuration */}
          <section className="rounded-2xl border border-slate-200/80 bg-white shadow-sm p-6 space-y-5">
            <div className="flex items-start gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
                <Music className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold tracking-tight text-[#0F1F38]">
                  App Background Music Library
                </h2>
                <p className="mt-1 text-[13px] leading-5 text-slate-500">
                  Select which background track is active by default, or upload your own MP3/WAV track.
                </p>
              </div>
            </div>

            {/* Built-in Offline Tracks */}
            <div>
              <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                Built-In Offline Tracks ({BUILT_IN_MUSIC_TRACKS.length})
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {BUILT_IN_MUSIC_TRACKS.map((track) => {
                  const active = formData.appActiveMusicId === track.id;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => updateField("appActiveMusicId", track.id)}
                      className={`flex items-start justify-between gap-3 rounded-xl border p-4 text-left transition ${
                        active
                          ? "border-emerald-500 bg-emerald-50/50 ring-1 ring-emerald-500/30"
                          : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60"
                      }`}
                    >
                      <div>
                        <p className="text-sm font-bold text-[#0F1F38]">
                          {track.name}
                        </p>
                        <p className="mt-1 text-[13px] leading-5 text-slate-500">
                          {track.description}
                        </p>
                      </div>
                      {active ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                          <Check className="h-3 w-3" />
                          Active
                        </span>
                      ) : (
                        <span className="shrink-0 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-500">
                          Select
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Uploaded Tracks */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Custom Uploaded Tracks ({formData.appCustomMusicTracks.length})
              </p>

              {formData.appCustomMusicTracks.length > 0 && (
                <div className="space-y-2.5">
                  {formData.appCustomMusicTracks.map((track) => {
                    const active = formData.appActiveMusicId === track.id;
                    return (
                      <div
                        key={track.id}
                        className={`flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
                          active
                            ? "border-emerald-500 bg-emerald-50/40"
                            : "border-slate-200 bg-slate-50/50"
                        }`}
                      >
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-sm font-bold text-[#0F1F38]">
                              {track.name}
                            </p>
                            {active && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                                <Check className="h-3 w-3" />
                                Active
                              </span>
                            )}
                          </div>
                          <audio
                            controls
                            preload="none"
                            src={track.url}
                            className="h-8 w-full max-w-md"
                          />
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {!active && (
                            <Button
                              type="button"
                              variant="secondary"
                              onClick={() =>
                                updateField("appActiveMusicId", track.id)
                              }
                              className="h-8 rounded-lg border-slate-200 bg-white px-3 text-xs font-semibold text-[#0F1F38]"
                            >
                              Set Active
                            </Button>
                          )}
                          <button
                            type="button"
                            disabled={removingMusicId === track.id}
                            onClick={() => handleRemoveMusicTrack(track.id)}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                          >
                            {removingMusicId === track.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}
                            Delete
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Upload Custom Track */}
              <div className="flex flex-col gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4 sm:flex-row sm:items-end">
                <div className="flex-1">
                  <label className="text-[13px] font-semibold text-slate-700">
                    Custom Track Name (optional)
                  </label>
                  <input
                    type="text"
                    value={musicTrackName}
                    onChange={(e) => setMusicTrackName(e.target.value)}
                    placeholder="e.g. Morning Piano Loop"
                    className="mt-1.5 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-[#0F1F38] focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100 hover:border-slate-300 transition"
                  />
                </div>
                <div>
                  <input
                    ref={musicInputRef}
                    type="file"
                    accept="audio/mpeg,audio/mp3,audio/wav,audio/x-wav,audio/mp4,audio/x-m4a,audio/ogg,.mp3,.wav,.m4a,.ogg"
                    onChange={handleMusicFileUpload}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    disabled={uploadingMusic}
                    onClick={() => musicInputRef.current?.click()}
                    className="h-10 rounded-xl bg-[#0F1F38] px-5 text-sm font-semibold text-white shadow-sm hover:bg-[#162C4E]"
                  >
                    {uploadingMusic ? (
                      <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="mr-1.5 h-3.5 w-3.5" />
                    )}
                    {uploadingMusic ? "Uploading..." : "Upload Music (MP3 / WAV)"}
                  </Button>
                </div>
              </div>
            </div>

            {/* Music Defaults & Permissions */}
            <div className="grid gap-4 pt-2 border-t border-slate-100 sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div>
                  <p className="text-sm font-bold text-[#0F1F38]">
                    Enable Background Music by Default
                  </p>
                  <p className="text-xs text-slate-500">
                    Plays softly during missions and ducks during voice-over.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={formData.appMusicEnabled}
                  onChange={(e) =>
                    updateField("appMusicEnabled", e.target.checked)
                  }
                  className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                />
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span>Default Music Volume</span>
                  <span className="font-bold text-emerald-700">
                    {Math.round(formData.appMusicVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={formData.appMusicVolume}
                  onChange={(e) =>
                    updateField("appMusicVolume", Number(e.target.value))
                  }
                  className="mt-2.5 w-full accent-emerald-600"
                />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:col-span-2">
                <div>
                  <p className="text-sm font-bold text-[#0F1F38]">
                    Allow In-App Music Switching
                  </p>
                  <p className="text-xs text-slate-500">
                    When enabled, families and students can choose a background music track in App Settings.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={formData.appAllowUserAudioSwitch}
                  onChange={(e) =>
                    updateField("appAllowUserAudioSwitch", e.target.checked)
                  }
                  className="h-4 w-4 rounded border-slate-300 text-blue-600"
                />
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Tab 3: App Marketing & Store Download Links */}
      {activeTab === "marketing" && (
        <div className="grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
          <div className="space-y-6">
            {/* Visibility & Section Copy */}
            <section className="rounded-2xl border border-slate-200/80 bg-white shadow-sm p-6 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600">
                    <Smartphone className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold tracking-tight text-[#0F1F38]">
                      Public Landing Page App Download Section
                    </h2>
                    <p className="mt-1 text-[13px] leading-5 text-slate-500">
                      Control the download banner and store buttons shown to visitors on the public homepage.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div>
                  <p className="text-sm font-bold text-[#0F1F38]">
                    Show Download App Buttons on Landing Page
                  </p>
                  <p className="text-xs text-slate-500">
                    Displays Apple App Store and Google Play buttons in the Hero and Download section.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={formData.appMarketingEnabled}
                  onChange={(e) =>
                    updateField("appMarketingEnabled", e.target.checked)
                  }
                  className="h-4 w-4 rounded border-slate-300 text-blue-600"
                />
              </div>

              <div className="grid gap-4">
                <div>
                  <label className="text-[13px] font-semibold text-slate-700">
                    Section Heading
                  </label>
                  <input
                    type="text"
                    value={formData.appMarketingHeading}
                    onChange={(e) =>
                      updateField("appMarketingHeading", e.target.value)
                    }
                    placeholder="e.g. Get the Cart2Class Mobile App"
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-[#0F1F38] focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100 hover:border-slate-300 transition"
                  />
                </div>

                <div>
                  <label className="text-[13px] font-semibold text-slate-700">
                    Section Subtitle
                  </label>
                  <textarea
                    rows={2}
                    value={formData.appMarketingSubtitle}
                    onChange={(e) =>
                      updateField("appMarketingSubtitle", e.target.value)
                    }
                    placeholder="Short description inviting parents, teachers, and learners to download the app."
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100 hover:border-slate-300 transition"
                  />
                </div>
              </div>
            </section>

            {/* Live Store Links */}
            <section className="rounded-2xl border border-slate-200/80 bg-white shadow-sm p-6 space-y-5">
              <div>
                <h2 className="text-base font-bold tracking-tight text-[#0F1F38]">
                  Live Store Download Links
                </h2>
                <p className="mt-1 text-[13px] leading-5 text-slate-500">
                  When a live link (<code className="font-mono text-[11px]">https://...</code>) is set, tapping the button redirects visitors directly to the store. Leave it blank if the app is not published yet.
                </p>
              </div>

              {/* Apple App Store */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-lg border border-slate-200 bg-white p-0.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/app-store.png"
                        alt="Apple App Store"
                        className="h-full w-full object-contain"
                      />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-[#0F1F38]">
                        Apple App Store URL (iOS)
                      </p>
                      <p className="text-[11px] text-slate-500">
                        e.g. https://apps.apple.com/app/cart2class/id...
                      </p>
                    </div>
                  </div>
                  {/^https?:\/\//i.test(formData.appStoreUrl.trim()) ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200/80">
                      <ExternalLink className="h-3 w-3" />
                      Live Link
                    </span>
                  ) : (
                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 ring-1 ring-amber-200/80">
                      Popup Mode
                    </span>
                  )}
                </div>
                <input
                  type="url"
                  value={formData.appStoreUrl}
                  onChange={(e) => updateField("appStoreUrl", e.target.value)}
                  placeholder="https://apps.apple.com/app/..."
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-[#0F1F38] placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100 hover:border-slate-300 transition"
                />
              </div>

              {/* Google Play Store */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-lg border border-slate-200 bg-white p-0.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/play-store.png"
                        alt="Google Play Store"
                        className="h-full w-full object-contain"
                      />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-[#0F1F38]">
                        Google Play Store URL (Android)
                      </p>
                      <p className="text-[11px] text-slate-500">
                        e.g. https://play.google.com/store/apps/details?id=...
                      </p>
                    </div>
                  </div>
                  {/^https?:\/\//i.test(formData.playStoreUrl.trim()) ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200/80">
                      <ExternalLink className="h-3 w-3" />
                      Live Link
                    </span>
                  ) : (
                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 ring-1 ring-amber-200/80">
                      Popup Mode
                    </span>
                  )}
                </div>
                <input
                  type="url"
                  value={formData.playStoreUrl}
                  onChange={(e) => updateField("playStoreUrl", e.target.value)}
                  placeholder="https://play.google.com/store/apps/details?id=..."
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-[#0F1F38] placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100 hover:border-slate-300 transition"
                />
              </div>
            </section>

            {/* Unpublished Popup Message */}
            <section className="rounded-2xl border border-slate-200/80 bg-white shadow-sm p-6 space-y-4">
              <div>
                <h2 className="text-base font-bold tracking-tight text-[#0F1F38]">
                  Not Yet Published Popup Message
                </h2>
                <p className="mt-1 text-[13px] leading-5 text-slate-500">
                  Shown in a formal popup dialog when a visitor taps a store button whose live link is empty.
                </p>
              </div>

              <div>
                <label className="text-[13px] font-semibold text-slate-700">
                  Popup Heading
                </label>
                <input
                  type="text"
                  value={formData.appUnpublishedTitle}
                  onChange={(e) =>
                    updateField("appUnpublishedTitle", e.target.value)
                  }
                  placeholder="e.g. Coming Soon to Mobile"
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-[#0F1F38] focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100 hover:border-slate-300 transition"
                />
              </div>

              <div>
                <label className="text-[13px] font-semibold text-slate-700">
                  Formal Message
                </label>
                <textarea
                  rows={4}
                  value={formData.appUnpublishedMessage}
                  onChange={(e) =>
                    updateField("appUnpublishedMessage", e.target.value)
                  }
                  placeholder="Write a polite message explaining that the app is under review and will launch soon..."
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm leading-6 text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100 hover:border-slate-300 transition"
                />
              </div>
            </section>
          </div>

          {/* Right Column: Interactive Live Preview */}
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Interactive Public Preview
              </p>
              <div className="rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-5 text-center space-y-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-[11px] font-bold text-blue-700 ring-1 ring-blue-200/80">
                  <Smartphone className="h-3 w-3" />
                  Mobile App
                </span>
                <h3 className="text-base font-extrabold text-[#0F1F38]">
                  {formData.appMarketingHeading || "Get the Cart2Class Mobile App"}
                </h3>
                <p className="text-xs leading-5 text-slate-600">
                  {formData.appMarketingSubtitle ||
                    "Scan grocery barcodes, practice phonics and reading aloud, and earn classroom stars."}
                </p>
                <div className="pt-1">
                  <AppDownloadButtons
                    appStoreUrl={formData.appStoreUrl}
                    playStoreUrl={formData.playStoreUrl}
                    unpublishedTitle={formData.appUnpublishedTitle}
                    unpublishedMessage={formData.appUnpublishedMessage}
                    size="sm"
                    align="center"
                  />
                </div>
              </div>
              <p className="text-[11px] leading-4 text-slate-500">
                Tip: Click either preview button above to test the live store redirect or the unpublished popup message. Remember to click{" "}
                <strong className="text-[#0F1F38]">Save Changes</strong> to publish globally.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: PDF Export & Badges Settings */}
      {activeTab === "pdf" && (
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm p-6 space-y-6">
          <div>
            <h2 className="text-base font-bold tracking-tight text-[#0F1F38]">
              PDF Generation & Printing Parameters
            </h2>
            <p className="mt-1 text-[13px] leading-5 text-slate-500">
              Configure paper layout, header titles, scissor cut guides, and token security notices.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="text-[13px] font-semibold text-slate-700">
                Default Paper Layout
              </label>
              <select
                value={formData.pdfPaperFormat}
                onChange={(e) =>
                  updateField("pdfPaperFormat", e.target.value as "a4" | "letter")
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-[#0F1F38] focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100 hover:border-slate-300 transition"
              >
                <option value="a4">Standard A4 (210 × 297 mm)</option>
                <option value="letter">US Letter (8.5 × 11.0 in)</option>
              </select>
            </div>

            <div>
              <label className="text-[13px] font-semibold text-slate-700">
                Token ID Format on Badges
              </label>
              <select
                value={formData.pdfTokenDisplay}
                onChange={(e) =>
                  updateField(
                    "pdfTokenDisplay",
                    e.target.value as "short" | "full" | "masked"
                  )
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-[#0F1F38] focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100 hover:border-slate-300 transition"
              >
                <option value="short">Short 8-Character Reference (Recommended)</option>
                <option value="full">Full Cryptographic UUID</option>
                <option value="masked">Masked Security Token</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="text-[13px] font-semibold text-slate-700">
                PDF Top Header Title
              </label>
              <input
                type="text"
                value={formData.pdfHeaderTitle}
                onChange={(e) => updateField("pdfHeaderTitle", e.target.value)}
                placeholder="e.g. CART2CLASS LEARNING NETWORK"
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-[#0F1F38] focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100 hover:border-slate-300 transition"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-[13px] font-semibold text-slate-700">
                PDF Top Header Subtitle
              </label>
              <input
                type="text"
                value={formData.pdfHeaderSubtitle}
                onChange={(e) =>
                  updateField("pdfHeaderSubtitle", e.target.value)
                }
                placeholder="e.g. A.L.M.A. Verified Official Educational Credential"
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100 hover:border-slate-300 transition"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-[13px] font-semibold text-slate-700">
                Footer Compliance Notice
              </label>
              <input
                type="text"
                value={formData.pdfComplianceNotice}
                onChange={(e) =>
                  updateField("pdfComplianceNotice", e.target.value)
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100 hover:border-slate-300 transition"
              />
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:col-span-2">
              <div>
                <p className="text-sm font-bold text-[#0F1F38]">
                  Show Scissors Cut Guides on Classroom Sheets
                </p>
                <p className="text-xs text-slate-500">
                  Renders dashed cut borders around each student ID card.
                </p>
              </div>
              <input
                type="checkbox"
                checked={formData.pdfShowCutGuides}
                onChange={(e) =>
                  updateField("pdfShowCutGuides", e.target.checked)
                }
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:col-span-2">
              <div>
                <p className="text-sm font-bold text-[#0F1F38]">
                  Embed Organization Logo on Generated PDFs
                </p>
                <p className="text-xs text-slate-500">
                  Places your portal logo in the header of single and bulk PDF exports.
                </p>
              </div>
              <input
                type="checkbox"
                checked={formData.pdfEmbedLogo}
                onChange={(e) => updateField("pdfEmbedLogo", e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Program Rules */}
      {activeTab === "governance" && (
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm p-6 space-y-6">
          <div>
            <h2 className="text-base font-bold tracking-tight text-[#0F1F38]">
              Academic & Family Governance Policies
            </h2>
            <p className="mt-1 text-[13px] leading-5 text-slate-500">
              Control enrollment limits, parent invite linking, and student QR rotation.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="text-[13px] font-semibold text-slate-700">
                Active School Year
              </label>
              <input
                type="text"
                value={formData.schoolYear}
                onChange={(e) => updateField("schoolYear", e.target.value)}
                placeholder="2026–2027"
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-[#0F1F38] focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100 hover:border-slate-300 transition"
              />
            </div>

            <div>
              <label className="text-[13px] font-semibold text-slate-700">
                Max Learners Per Classroom
              </label>
              <input
                type="number"
                min={5}
                max={60}
                value={formData.maxStudentsPerClass}
                onChange={(e) =>
                  updateField("maxStudentsPerClass", Number(e.target.value))
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-[#0F1F38] focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100 hover:border-slate-300 transition"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-[13px] font-semibold text-slate-700">
                Student QR Code Expiry & Rotation Policy
              </label>
              <select
                value={formData.qrCodeExpiryPolicy}
                onChange={(e) =>
                  updateField(
                    "qrCodeExpiryPolicy",
                    e.target.value as PortalSettings["qrCodeExpiryPolicy"]
                  )
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-[#0F1F38] focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100 hover:border-slate-300 transition"
              >
                <option value="school_year">Active for Full School Year (Recommended)</option>
                <option value="90_days">Quarterly Renewal (Every 90 Days)</option>
                <option value="30_days">Monthly Rotation (Every 30 Days)</option>
                <option value="never">Permanent Non-Expiring</option>
              </select>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:col-span-2">
              <div>
                <p className="text-sm font-bold text-[#0F1F38]">
                  Allow Parent Self-Linking with Invite Codes
                </p>
                <p className="text-xs text-slate-500">
                  Parents can enter invite codes to link their child profile immediately.
                </p>
              </div>
              <input
                type="checkbox"
                checked={formData.allowParentSelfLink}
                onChange={(e) =>
                  updateField("allowParentSelfLink", e.target.checked)
                }
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Store Policies */}
      {activeTab === "stores" && (
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm p-6 space-y-6">
          <div>
            <h2 className="text-base font-bold tracking-tight text-[#0F1F38]">
              Grocery Partner & Check-In Sign Rules
            </h2>
            <p className="mt-1 text-[13px] leading-5 text-slate-500">
              Manage storefront entrance sign rotation and per-visit reward limits.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="text-[13px] font-semibold text-slate-700">
                Check-In Code Rotation Schedule
              </label>
              <select
                value={formData.storeCheckinFrequency}
                onChange={(e) =>
                  updateField(
                    "storeCheckinFrequency",
                    e.target.value as PortalSettings["storeCheckinFrequency"]
                  )
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-[#0F1F38] focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100 hover:border-slate-300 transition"
              >
                <option value="monthly">Monthly Check-In Sign Rotation</option>
                <option value="weekly">Weekly Rotation (High Security)</option>
                <option value="manual">Manual Rotation by Store Manager</option>
              </select>
            </div>

            <div>
              <label className="text-[13px] font-semibold text-slate-700">
                Max Stars per Grocery Trip
              </label>
              <input
                type="number"
                min={1}
                max={25}
                value={formData.maxStarsPerVisit}
                onChange={(e) =>
                  updateField("maxStarsPerVisit", Number(e.target.value))
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-[#0F1F38] focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100 hover:border-slate-300 transition"
              />
            </div>
          </div>
        </div>
      )}

      {/* Tab 6: Danger Zone */}
      {activeTab === "danger" && (
        <div className="rounded-2xl border border-rose-200 bg-white p-6 space-y-5">
          <div className="flex items-start gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-600">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-rose-900">
                Danger Zone · Clear All Database Data
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Permanently wipe all demo or operational records to start fresh for production. This action cannot be undone.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-rose-200/80 bg-rose-50/50 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-rose-700">
                Will Be Permanently Deleted
              </p>
              <ul className="mt-2 space-y-1 text-xs text-rose-950 list-disc pl-4">
                <li>All schools, classes, and partner stores</li>
                <li>All teachers, parents, and store partner accounts</li>
                <li>All students, QR login cards, and progress records</li>
                <li>All missions, barcodes, reading recordings, and rewards</li>
                <li>All push notifications, device tokens, and audit logs</li>
              </ul>
            </div>

            <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                Will Be Preserved Safely
              </p>
              <ul className="mt-2 space-y-1 text-xs text-emerald-950 list-disc pl-4">
                <li>All Administrator login credentials & profiles</li>
                <li>Portal branding, logo, favicon & Voice/Music settings</li>
                <li>Published Privacy Policy & Legal documents</li>
                <li>Organization record & curriculum skill tags</li>
              </ul>
            </div>
          </div>

          {/* Step 1: Full Excel Backup */}
          <div className="flex flex-col gap-3 rounded-xl border border-blue-200 bg-blue-50/50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-bold text-[#0F1F38]">
                Step 1 · Download Full Excel Backup (.xlsx)
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                Exports all schools, classes, students, users, stores, missions, progress, rewards, recordings, and logs into a multi-sheet Excel workbook.
              </p>
            </div>
            <Button
              type="button"
              disabled={downloadingBackup || wipingData}
              onClick={handleDownloadExcelBackup}
              className="h-10 shrink-0 rounded-lg bg-[#0F1F38] px-4 text-xs font-bold text-white hover:bg-[#162C4E] disabled:opacity-50"
            >
              {downloadingBackup ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Download className="mr-2 h-4 w-4" />
              )}
              {downloadingBackup ? "Exporting..." : "Download Excel Backup"}
            </Button>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <label className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={autoBackupBeforeWipe}
                onChange={(e) => setAutoBackupBeforeWipe(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
              <span>Automatically download Excel backup (.xlsx) before clearing data</span>
            </label>

            <label className="block text-xs font-bold text-[#0F1F38]">
              Type <code className="rounded bg-rose-100 px-1.5 py-0.5 font-mono text-rose-800">RESET ALL DATA</code> to confirm:
            </label>
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                value={wipeConfirmText}
                onChange={(e) => setWipeConfirmText(e.target.value)}
                placeholder="RESET ALL DATA"
                className="h-10 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm font-mono font-semibold text-rose-900 focus:border-rose-500 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100 hover:border-slate-300 transition"
              />
              <Button
                type="button"
                disabled={wipingData || wipeConfirmText.trim() !== "RESET ALL DATA"}
                onClick={handleFullDataWipe}
                className="h-10 rounded-lg bg-rose-600 px-5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {wipingData ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="mr-2 h-4 w-4" />
                )}
                {wipingData ? "Clearing Database..." : "Clear All Data"}
              </Button>
            </div>
          </div>
        </div>
      )}
        </div>
      </div>
    </main>
  );
}
