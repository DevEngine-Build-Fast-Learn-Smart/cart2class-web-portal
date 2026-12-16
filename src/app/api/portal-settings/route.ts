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
const MAX_LOGO_BYTES = 5 * 1024 * 1024; // 5MB
const MAX_FAVICON_BYTES = 2 * 1024 * 1024; // 2MB

const ALLOWED_MIME_EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/svg+xml": "svg",
  "image/x-icon": "ico",
  "image/vnd.microsoft.icon": "ico",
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

      if (assetType !== "logo" && assetType !== "favicon") {
        return NextResponse.json(
          { error: "Invalid assetType. Expected 'logo' or 'favicon'." },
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
      settings?: Partial<PortalSettings>;
    };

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
