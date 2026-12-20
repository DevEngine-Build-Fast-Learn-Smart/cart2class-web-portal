import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { processImageUpload } from "@/lib/storage/upload";

async function getAuthContext() {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const admin = createAdminClient();
  const { data: memberships } = await admin
    .from("role_memberships")
    .select("role")
    .eq("user_id", user.id)
    .eq("is_active", true);

  const roles = (memberships ?? []).map((m) => m.role);
  const isAdmin = roles.includes("admin");
  const canAccess = isAdmin || roles.includes("teacher") || roles.includes("store");

  return { user, admin, isAdmin, canAccess, roles };
}

export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { admin, user, isAdmin } = ctx;
  const [{ data: rows }, { data: profiles }] = await Promise.all([
    admin
      .from("mission_assets")
      .select("id,asset_path,cdn_url,content_type,file_name,size_bytes,label,uploaded_by,created_at,storage_bucket,storage_path")
      .order("created_at", { ascending: false })
      .limit(300),
    admin.from("profiles").select("id,display_name"),
  ]);

  const nameById = new Map((profiles ?? []).map((p) => [p.id, p.display_name]));
  const seen = new Set<string>();
  const assets: {
    id: string;
    url: string;
    label: string;
    uploadedBy: string | null;
    uploaderName: string;
    isMine: boolean;
    canDelete: boolean;
    sizeBytes: number | null;
    createdAt: string | null;
  }[] = [];

  for (const row of rows ?? []) {
    const url = row.cdn_url || row.asset_path;
    if (!url || !url.startsWith("http") || seen.has(url)) continue;
    seen.add(url);
    const fallbackName = decodeURIComponent(url.split("/").pop()?.split("?")[0] || "Image").replace(/^\d+_/, "");
    const isMine = !!row.uploaded_by && row.uploaded_by === user.id;
    assets.push({
      id: row.id,
      url,
      label: (row.label || row.file_name || fallbackName).slice(0, 60),
      uploadedBy: row.uploaded_by ?? null,
      uploaderName: row.uploaded_by ? (nameById.get(row.uploaded_by) || "Staff") : "Shared Library",
      isMine,
      canDelete: isAdmin || isMine,
      sizeBytes: row.size_bytes ?? null,
      createdAt: row.created_at ?? null,
    });
  }

  return NextResponse.json({ assets, isAdmin, currentUserId: user.id });
}

export async function POST(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx || !ctx.canAccess) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const urlInput = String(formData.get("url") ?? "").trim();
    const labelInput = String(formData.get("label") ?? "").trim();

    if ((!file || file.size === 0) && !urlInput) {
      return NextResponse.json({ error: "Please choose an image file or paste an image URL." }, { status: 400 });
    }

    let finalUrl = "";
    let fileName = labelInput || "Library Image";
    let contentType = "image/png";
    let sizeBytes: number | null = null;
    let storageBucket: string | null = null;
    let storagePath: string | null = null;

    if (file && file.size > 0) {
      if (file.size > 5 * 1024 * 1024) {
        return NextResponse.json({ error: "Image must be 5MB or smaller." }, { status: 400 });
      }
      const uploadRes = await processImageUpload({
        file,
        url: "",
        folder: "library",
        fileNamePrefix: "lib",
      });
      if (uploadRes.error || !uploadRes.url) {
        return NextResponse.json({ error: uploadRes.error || "Failed to upload image." }, { status: 500 });
      }
      finalUrl = uploadRes.url;
      fileName = file.name || fileName;
      contentType = file.type || "image/png";
      sizeBytes = file.size;
      const marker = "/storage/v1/object/public/";
      const idx = finalUrl.indexOf(marker);
      if (idx !== -1) {
        const rest = finalUrl.slice(idx + marker.length);
        const slash = rest.indexOf("/");
        if (slash !== -1) {
          storageBucket = rest.slice(0, slash);
          storagePath = rest.slice(slash + 1);
        }
      }
    } else {
      if (!/^https?:\/\//i.test(urlInput)) {
        return NextResponse.json({ error: "Please enter a valid http(s) image URL." }, { status: 400 });
      }
      finalUrl = urlInput;
      fileName = labelInput || decodeURIComponent(urlInput.split("/").pop()?.split("?")[0] || "External Image").slice(0, 60);
    }

    const { data: inserted, error } = await ctx.admin
      .from("mission_assets")
      .insert({
        mission_id: null,
        asset_path: finalUrl,
        cdn_url: finalUrl,
        content_type: contentType,
        file_name: fileName,
        size_bytes: sizeBytes,
        label: labelInput || fileName,
        uploaded_by: ctx.user.id,
        storage_bucket: storageBucket,
        storage_path: storagePath,
      })
      .select("id,cdn_url,label,created_at")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, asset: inserted });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Failed to save asset." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx || !ctx.canAccess) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  let id = new URL(request.url).searchParams.get("id") || "";
  if (!id) {
    try {
      const body = await request.json();
      id = String(body?.id ?? "").trim();
    } catch {
      // ignore
    }
  }
  if (!id) {
    return NextResponse.json({ error: "Asset ID is required." }, { status: 400 });
  }

  const { data: asset } = await ctx.admin
    .from("mission_assets")
    .select("id,uploaded_by,storage_bucket,storage_path")
    .eq("id", id)
    .maybeSingle();

  if (!asset) {
    return NextResponse.json({ error: "Asset not found." }, { status: 404 });
  }

  // Enforce strict role-based delete rules: Admin can delete any; Teacher/Store can only delete their own uploads
  if (!ctx.isAdmin && asset.uploaded_by !== ctx.user.id) {
    return NextResponse.json(
      { error: "You can only delete assets that you uploaded." },
      { status: 403 }
    );
  }

  const { error: delErr } = await ctx.admin.from("mission_assets").delete().eq("id", id);
  if (delErr) {
    return NextResponse.json({ error: delErr.message }, { status: 500 });
  }

  if (asset.storage_bucket && asset.storage_path) {
    try {
      await ctx.admin.storage.from(asset.storage_bucket).remove([asset.storage_path]);
    } catch {
      // non-fatal storage cleanup
    }
  }

  return NextResponse.json({ success: true });
}
