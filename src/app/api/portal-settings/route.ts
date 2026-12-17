import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  DEFAULT_PORTAL_SETTINGS,
  mergePortalSettings,
  withCacheBust,
  type PortalSettings,
} from "@/lib/portal-settings-shared";
import { getServerPortalSettings } from "@/lib/portal-settings-server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const BRANDING_BUCKET = "portal-branding";
const AUDIO_BUCKET = "app-audio";
const MAX_LOGO_BYTES = 5 * 1024 * 1024; // 5MB
const MAX_FAVICON_BYTES = 2 * 1024 * 1024; // 2MB
const MAX_AUDIO_BYTES = 15 * 1024 * 1024; // 15MB

const ALLOWED_MIME_EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/svg+xml": "svg",
  "image/x-icon": "ico",
  "image/vnd.microsoft.icon": "ico",
};

const ALLOWED_AUDIO_EXT: Record<string, string> = {
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/wave": "wav",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/aac": "aac",
  "audio/ogg": "ogg",
};

const NO_CACHE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
  Pragma: "no-cache",
};

async function requireAdminUser() {
  const supabase = await createClient();
  if (!supabase) {
    return { error: NextResponse.json({ error: "Service unavailable" }, { status: 503 }) };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }

  const admin = createAdminClient();
  const { data: membership } = await admin
    .from("role_memberships")
    .select("role")
    .eq("user_id", user.id)
    .eq("role", "admin")
    .eq("is_active", true)
    .limit(1)
    .maybeSingle();

  if (!membership) {
    return { error: NextResponse.json({ error: "Administrator access required" }, { status: 403 }) };
  }

  return { user, admin };
}

export async function GET() {
  const settings = await getServerPortalSettings();
  return NextResponse.json({ settings }, { headers: NO_CACHE_HEADERS });
}

export async function POST(request: Request) {
  const auth = await requireAdminUser();
  if ("error" in auth) return auth.error;
  const { user, admin } = auth;

  const contentType = request.headers.get("content-type") || "";
  const current = await getServerPortalSettings();
  const version = Date.now();

  try {
    // 1. Multipart asset upload (logo or favicon) — instant upload, unique filename, deletes old file
    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const assetType = String(form.get("assetType") || "").trim();
      const file = form.get("file");

      if (assetType === "music") {
        if (!(file instanceof File) || file.size === 0) {
          return NextResponse.json(
            { error: "Please select an audio file to upload." },
            { status: 400, headers: NO_CACHE_HEADERS }
          );
        }
        if (file.size > MAX_AUDIO_BYTES) {
          return NextResponse.json(
            { error: "Audio file exceeds 15MB limit." },
            { status: 400, headers: NO_CACHE_HEADERS }
          );
        }
        const lowerName = file.name.toLowerCase();
        const ext =
          ALLOWED_AUDIO_EXT[file.type] ||
          (lowerName.endsWith(".mp3")
            ? "mp3"
            : lowerName.endsWith(".wav")
              ? "wav"
              : lowerName.endsWith(".m4a")
                ? "m4a"
                : lowerName.endsWith(".ogg")
                  ? "ogg"
                  : "");
        if (!ext) {
          return NextResponse.json(
            { error: "Unsupported audio format. Use MP3, WAV, M4A, or OGG." },
            { status: 400, headers: NO_CACHE_HEADERS }
          );
        }

        const trackId = `custom-${version}`;
        const storagePath = `music-${version}.${ext}`;
        const rawLabel = String(form.get("trackName") || "").trim();
        const fallbackLabel = file.name.replace(/\.[^/.]+$/, "").trim() || "Custom Track";
        const trackName = (rawLabel || fallbackLabel).slice(0, 60);
        const makeActive = String(form.get("makeActive") || "true") === "true";

        const buffer = Buffer.from(await file.arrayBuffer());
        const { error: uploadError } = await admin.storage
          .from(AUDIO_BUCKET)
          .upload(storagePath, buffer, {
            contentType: file.type || (ext === "wav" ? "audio/wav" : "audio/mpeg"),
            cacheControl: "0",
            upsert: false,
          });

        if (uploadError) {
          return NextResponse.json(
            { error: `Audio upload failed: ${uploadError.message}` },
            { status: 500, headers: NO_CACHE_HEADERS }
          );
        }

        const { data: publicUrlData } = admin.storage
          .from(AUDIO_BUCKET)
          .getPublicUrl(storagePath);

        const nextTracks = [
          ...current.appCustomMusicTracks,
          {
            id: trackId,
            name: trackName,
            url: withCacheBust(publicUrlData.publicUrl, version),
            storagePath,
            createdAt: new Date().toISOString(),
          },
        ];

        const updated: PortalSettings = mergePortalSettings({
          ...current,
          brandingVersion: version,
          appCustomMusicTracks: nextTracks,
          appActiveMusicId: makeActive ? trackId : current.appActiveMusicId,
        });

        const { error: dbError } = await admin.from("portal_settings").upsert(
          {
            id: "default",
            settings: updated,
            updated_by: user.id,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "id" }
        );

        if (dbError) {
          return NextResponse.json(
            { error: `Failed to save music track: ${dbError.message}` },
            { status: 500, headers: NO_CACHE_HEADERS }
          );
        }

        revalidatePath("/", "layout");
        return NextResponse.json({ settings: updated }, { headers: NO_CACHE_HEADERS });
      }

      if (assetType !== "logo" && assetType !== "favicon") {
        return NextResponse.json(
          { error: "Invalid assetType. Expected 'logo', 'favicon', or 'music'." },
          { status: 400, headers: NO_CACHE_HEADERS }
        );
      }

      if (!(file instanceof File) || file.size === 0) {
        return NextResponse.json(
          { error: "Please select an image file to upload." },
          { status: 400, headers: NO_CACHE_HEADERS }
        );
      }

      const maxBytes = assetType === "logo" ? MAX_LOGO_BYTES : MAX_FAVICON_BYTES;
      if (file.size > maxBytes) {
        return NextResponse.json(
          { error: `File exceeds ${Math.round(maxBytes / (1024 * 1024))}MB limit.` },
          { status: 400, headers: NO_CACHE_HEADERS }
        );
      }

      const ext =
        ALLOWED_MIME_EXT[file.type] ||
        (file.name.toLowerCase().endsWith(".ico") ? "ico" : "");

      if (!ext) {
        return NextResponse.json(
          {
            error:
              assetType === "favicon"
                ? "Unsupported format. Use PNG, ICO, SVG, or WebP."
                : "Unsupported format. Use PNG, JPG, SVG, or WebP.",
          },
          { status: 400, headers: NO_CACHE_HEADERS }
        );
      }

      const storagePath = `${assetType}-${version}.${ext}`;
      const buffer = Buffer.from(await file.arrayBuffer());

      const { error: uploadError } = await admin.storage
        .from(BRANDING_BUCKET)
        .upload(storagePath, buffer, {
          contentType: file.type || (ext === "ico" ? "image/x-icon" : "image/png"),
          cacheControl: "0",
          upsert: false,
        });

      if (uploadError) {
        return NextResponse.json(
          { error: `Storage upload failed: ${uploadError.message}` },
          { status: 500, headers: NO_CACHE_HEADERS }
        );
      }

      const { data: publicUrlData } = admin.storage
        .from(BRANDING_BUCKET)
        .getPublicUrl(storagePath);

      const cacheBustedUrl = withCacheBust(publicUrlData.publicUrl, version);

      // Remove previous stored asset so old files don't linger
      const previousPath =
        assetType === "logo" ? current.logoStoragePath : current.faviconStoragePath;
      if (previousPath && previousPath !== storagePath) {
        await admin.storage.from(BRANDING_BUCKET).remove([previousPath]).catch(() => {});
      }

      const updated: PortalSettings = mergePortalSettings({
        ...current,
        brandingVersion: version,
        ...(assetType === "logo"
          ? {
              logoUrl: cacheBustedUrl,
              logoSource: "file" as const,
              logoStoragePath: storagePath,
            }
          : {
              faviconUrl: cacheBustedUrl,
              faviconSource: "file" as const,
              faviconStoragePath: storagePath,
            }),
      });

      const { error: dbError } = await admin.from("portal_settings").upsert(
        {
          id: "default",
          settings: updated,
          updated_by: user.id,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      );

      if (dbError) {
        return NextResponse.json(
          { error: `Failed to save settings: ${dbError.message}` },
          { status: 500, headers: NO_CACHE_HEADERS }
        );
      }

      revalidatePath("/", "layout");
      return NextResponse.json({ settings: updated }, { headers: NO_CACHE_HEADERS });
    }

    // 2. JSON settings update or reset
    const body = (await request.json()) as {
      reset?: boolean;
      removeAsset?: "logo" | "favicon";
      removeMusicTrackId?: string;
      settings?: Partial<PortalSettings>;
    };

    if (body.removeMusicTrackId) {
      const target = current.appCustomMusicTracks.find(
        (t) => t.id === body.removeMusicTrackId
      );
      if (target?.storagePath) {
        await admin.storage.from(AUDIO_BUCKET).remove([target.storagePath]).catch(() => {});
      }
      const remaining = current.appCustomMusicTracks.filter(
        (t) => t.id !== body.removeMusicTrackId
      );
      const nextActive =
        current.appActiveMusicId === body.removeMusicTrackId
          ? "garden"
          : current.appActiveMusicId;

      const updated: PortalSettings = mergePortalSettings({
        ...current,
        brandingVersion: version,
        appCustomMusicTracks: remaining,
        appActiveMusicId: nextActive,
      });

      const { error: dbError } = await admin.from("portal_settings").upsert(
        {
          id: "default",
          settings: updated,
          updated_by: user.id,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      );

      if (dbError) {
        return NextResponse.json(
          { error: `Failed to remove track: ${dbError.message}` },
          { status: 500, headers: NO_CACHE_HEADERS }
        );
      }

      revalidatePath("/", "layout");
      return NextResponse.json({ settings: updated }, { headers: NO_CACHE_HEADERS });
    }

    if (body.reset) {
      const toDelete = [current.logoStoragePath, current.faviconStoragePath].filter(
        (p): p is string => Boolean(p)
      );
      if (toDelete.length > 0) {
        await admin.storage.from(BRANDING_BUCKET).remove(toDelete).catch(() => {});
      }

      const resetState: PortalSettings = {
        ...DEFAULT_PORTAL_SETTINGS,
        brandingVersion: version,
      };

      const { error: dbError } = await admin.from("portal_settings").upsert(
        {
          id: "default",
          settings: resetState,
          updated_by: user.id,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      );

      if (dbError) {
        return NextResponse.json(
          { error: `Failed to reset settings: ${dbError.message}` },
          { status: 500, headers: NO_CACHE_HEADERS }
        );
      }

      revalidatePath("/", "layout");
      return NextResponse.json({ settings: resetState }, { headers: NO_CACHE_HEADERS });
    }

    if (body.removeAsset === "logo" || body.removeAsset === "favicon") {
      const isLogo = body.removeAsset === "logo";
      const oldPath = isLogo ? current.logoStoragePath : current.faviconStoragePath;
      if (oldPath) {
        await admin.storage.from(BRANDING_BUCKET).remove([oldPath]).catch(() => {});
      }

      const updated: PortalSettings = mergePortalSettings({
        ...current,
        brandingVersion: version,
        ...(isLogo
          ? { logoUrl: "", logoSource: "default" as const, logoStoragePath: "" }
          : { faviconUrl: "", faviconSource: "default" as const, faviconStoragePath: "" }),
      });

      const { error: dbError } = await admin.from("portal_settings").upsert(
        {
          id: "default",
          settings: updated,
          updated_by: user.id,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      );

      if (dbError) {
        return NextResponse.json(
          { error: `Failed to remove ${body.removeAsset}: ${dbError.message}` },
          { status: 500, headers: NO_CACHE_HEADERS }
        );
      }

      revalidatePath("/", "layout");
      return NextResponse.json({ settings: updated }, { headers: NO_CACHE_HEADERS });
    }

    const incoming = body.settings || {};
    const nextLogoUrl =
      typeof incoming.logoUrl === "string" && incoming.logoUrl.trim()
        ? withCacheBust(incoming.logoUrl.trim(), version)
        : incoming.logoUrl === ""
          ? ""
          : current.logoUrl;

    const nextFaviconUrl =
      typeof incoming.faviconUrl === "string" && incoming.faviconUrl.trim()
        ? withCacheBust(incoming.faviconUrl.trim(), version)
        : incoming.faviconUrl === ""
          ? ""
          : current.faviconUrl;

    // Clean up old storage file if switching away from uploaded file
    if (incoming.logoSource && incoming.logoSource !== "file" && current.logoStoragePath) {
      await admin.storage
        .from(BRANDING_BUCKET)
        .remove([current.logoStoragePath])
        .catch(() => {});
    }
    if (
      incoming.faviconSource &&
      incoming.faviconSource !== "file" &&
      current.faviconStoragePath
    ) {
      await admin.storage
        .from(BRANDING_BUCKET)
        .remove([current.faviconStoragePath])
        .catch(() => {});
    }

    const updated: PortalSettings = mergePortalSettings({
      ...current,
      ...incoming,
      logoUrl: nextLogoUrl,
      logoStoragePath:
        incoming.logoSource && incoming.logoSource !== "file"
          ? ""
          : current.logoStoragePath,
      faviconUrl: nextFaviconUrl,
      faviconStoragePath:
        incoming.faviconSource && incoming.faviconSource !== "file"
          ? ""
          : current.faviconStoragePath,
      platformName:
        typeof incoming.platformName === "string" && incoming.platformName.trim()
          ? incoming.platformName.trim()
          : current.platformName,
      brandingVersion: version,
    });

    const { error: dbError } = await admin.from("portal_settings").upsert(
      {
        id: "default",
        settings: updated,
        updated_by: user.id,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );

    if (dbError) {
      return NextResponse.json(
        { error: `Failed to save settings: ${dbError.message}` },
        { status: 500, headers: NO_CACHE_HEADERS }
      );
    }

    revalidatePath("/", "layout");
    return NextResponse.json({ settings: updated }, { headers: NO_CACHE_HEADERS });
  } catch (err) {
    console.error("POST /api/portal-settings failed:", err);
    return NextResponse.json(
      { error: "Unexpected error saving portal settings." },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
