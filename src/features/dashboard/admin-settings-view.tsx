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
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  usePortalSettings,
  withCacheBust,
  type PortalSettings,
} from "@/lib/portal-settings";

type Row = Record<string, unknown>;

export function AdminSettingsView({
  organizations = [],
}: {
  organizations: Row[];
}) {
  void organizations;
  const router = useRouter();
  const { settings, saveSettings, uploadAsset, removeAsset, resetSettings } =
    usePortalSettings();

  const logoInputRef = useRef<HTMLInputElement>(null);
  const faviconInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState<PortalSettings>(settings);
  const [logoUrlInput, setLogoUrlInput] = useState("");
  const [faviconUrlInput, setFaviconUrlInput] = useState("");
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingFavicon, setUploadingFavicon] = useState(false);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<
    "branding" | "pdf" | "governance" | "stores"
  >("branding");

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
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setErrorMsg("Please select a valid image file (PNG, JPG, SVG, or WebP).");
      return;
    }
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
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#0F1F38]">
            Portal Settings
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage portal name, logo, website favicon, PDF layouts, and program rules.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="secondary"
            disabled={resetting || saving}
            onClick={handleRestoreDefaults}
            className="h-9 rounded-lg border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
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
            className="h-9 rounded-lg bg-[#0F1F38] px-4 text-xs font-semibold text-white hover:bg-[#162C4E]"
          >
            {saving ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="mr-1.5 h-3.5 w-3.5" />
            )}
            Save Changes
          </Button>
        </div>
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

      {/* Navigation Tabs */}
      <div className="border-b border-slate-200 pb-3">
        <nav className="flex flex-wrap gap-2">
          {[
            { id: "branding", label: "Branding, Logo & Favicon", icon: Palette },
            { id: "pdf", label: "PDF Export & Badges", icon: FileText },
            { id: "governance", label: "Program Rules", icon: ShieldCheck },
            { id: "stores", label: "Store Policies", icon: Building2 },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                  activeTab === tab.id
                    ? "bg-[#0F1F38] text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-[#0F1F38]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab 1: Branding, Logo & Favicon */}
      {activeTab === "branding" && (
        <div className="grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
          {/* Left Column: Controls */}
          <div className="space-y-6">
            {/* Portal Identity */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <div>
                <h2 className="text-sm font-bold text-[#0F1F38]">
                  Portal Name & Identity
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Displayed in the sidebar, browser tab title, landing page, login pages, and PDF exports.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-slate-600">
                    Portal Name
                  </label>
                  <input
                    type="text"
                    value={formData.platformName}
                    onChange={(e) => updateField("platformName", e.target.value)}
                    placeholder="e.g. Cart2Class"
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-[#0F1F38] focus:border-blue-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600">
                    Organization Name
                  </label>
                  <input
                    type="text"
                    value={formData.organizationName}
                    onChange={(e) =>
                      updateField("organizationName", e.target.value)
                    }
                    placeholder="e.g. A.L.M.A."
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-[#0F1F38] focus:border-blue-500 focus:outline-hidden"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-slate-600">
                    Tagline
                  </label>
                  <input
                    type="text"
                    value={formData.tagline}
                    onChange={(e) => updateField("tagline", e.target.value)}
                    placeholder="e.g. Everyday learning, thoughtfully connected"
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-blue-500 focus:outline-hidden"
                  />
                </div>
              </div>
            </section>

            {/* Web Portal Logo */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-sm font-bold text-[#0F1F38]">
                    Web Portal Logo
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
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
                      className="mt-2 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 placeholder-slate-400 focus:border-blue-500 focus:outline-hidden"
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
            <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-sm font-bold text-[#0F1F38]">
                    Website Favicon
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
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
                      className="mt-2 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 placeholder-slate-400 focus:border-blue-500 focus:outline-hidden"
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
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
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
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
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
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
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

      {/* Tab 2: PDF Export & Badges Settings */}
      {activeTab === "pdf" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-6">
          <div>
            <h2 className="text-sm font-bold text-[#0F1F38]">
              PDF Generation & Printing Parameters
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Configure paper layout, header titles, scissor cut guides, and token security notices.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-600">
                Default Paper Layout
              </label>
              <select
                value={formData.pdfPaperFormat}
                onChange={(e) =>
                  updateField("pdfPaperFormat", e.target.value as "a4" | "letter")
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-[#0F1F38] focus:outline-hidden"
              >
                <option value="a4">Standard A4 (210 × 297 mm)</option>
                <option value="letter">US Letter (8.5 × 11.0 in)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">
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
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-[#0F1F38] focus:outline-hidden"
              >
                <option value="short">Short 8-Character Reference (Recommended)</option>
                <option value="full">Full Cryptographic UUID</option>
                <option value="masked">Masked Security Token</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-slate-600">
                PDF Top Header Title
              </label>
              <input
                type="text"
                value={formData.pdfHeaderTitle}
                onChange={(e) => updateField("pdfHeaderTitle", e.target.value)}
                placeholder="e.g. CART2CLASS LEARNING NETWORK"
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-[#0F1F38] focus:outline-hidden"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-slate-600">
                PDF Top Header Subtitle
              </label>
              <input
                type="text"
                value={formData.pdfHeaderSubtitle}
                onChange={(e) =>
                  updateField("pdfHeaderSubtitle", e.target.value)
                }
                placeholder="e.g. A.L.M.A. Verified Official Educational Credential"
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:outline-hidden"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-slate-600">
                Footer Compliance Notice
              </label>
              <input
                type="text"
                value={formData.pdfComplianceNotice}
                onChange={(e) =>
                  updateField("pdfComplianceNotice", e.target.value)
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:outline-hidden"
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
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-6">
          <div>
            <h2 className="text-sm font-bold text-[#0F1F38]">
              Academic & Family Governance Policies
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Control enrollment limits, parent invite linking, and student QR rotation.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-600">
                Active School Year
              </label>
              <input
                type="text"
                value={formData.schoolYear}
                onChange={(e) => updateField("schoolYear", e.target.value)}
                placeholder="2026–2027"
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-[#0F1F38] focus:outline-hidden"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">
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
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-[#0F1F38] focus:outline-hidden"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-slate-600">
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
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-[#0F1F38] focus:outline-hidden"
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
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-6">
          <div>
            <h2 className="text-sm font-bold text-[#0F1F38]">
              Grocery Partner & Check-In Sign Rules
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Manage storefront entrance sign rotation and per-visit reward limits.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-600">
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
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-[#0F1F38] focus:outline-hidden"
              >
                <option value="monthly">Monthly Check-In Sign Rotation</option>
                <option value="weekly">Weekly Rotation (High Security)</option>
                <option value="manual">Manual Rotation by Store Manager</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">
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
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-[#0F1F38] focus:outline-hidden"
              />
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
