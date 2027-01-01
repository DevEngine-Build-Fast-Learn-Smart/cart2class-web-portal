"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { pregenerateMissionVoice } from "@/lib/voice/clips";
import { requireAnyRole } from "@/lib/permissions/access";
import { createAdminClient } from "@/lib/supabase/admin";
import crypto from "crypto";

const refresh = (...paths: string[]) => paths.forEach((path) => revalidatePath(path));
const MISSION_ASSET_BUCKET = "mission-assets";
const MAX_MISSION_ASSET_BYTES = 10 * 1024 * 1024;

function isSupportedMissionAsset(file: File) {
  return file.type.startsWith("image/") || file.type.startsWith("audio/");
}

function storagePathFromAsset(asset: { storage_path?: string | null; cdn_url?: string | null }) {
  if (asset.storage_path) return asset.storage_path;
  const marker = `/storage/v1/object/public/${MISSION_ASSET_BUCKET}/`;
  const url = asset.cdn_url ?? "";
  const markerIndex = url.indexOf(marker);
  return markerIndex === -1 ? null : decodeURIComponent(url.slice(markerIndex + marker.length).split("?")[0]);
}

async function registerMissionAsset(
  adminClient: ReturnType<typeof createAdminClient>,
  values: Record<string, unknown>
) {
  const durableValues = {
    ...values,
    storage_bucket: MISSION_ASSET_BUCKET,
    storage_path: values.storage_path
  };
  const result = await adminClient.from("mission_assets").insert(durableValues).select("id").single();

  // The production schema may be one deployment behind this application. Keep
  // uploads safe during that short window; the public URL can still be parsed
  // on deletion, and the migration will add the durable path fields later.
  if (result.error?.code === "PGRST204" || /storage_(bucket|path)/i.test(result.error?.message ?? "")) {
    const { storage_bucket: _storageBucket, storage_path: _storagePath, ...legacyValues } = durableValues;
    return adminClient.from("mission_assets").insert(legacyValues).select("id").single();
  }

  return result;
}

export async function createNewMission(formData: FormData) {
  const access = await requireAnyRole(["teacher", "admin"]);
  if (access.unavailable || !access.supabase) return { error: "Unauthorized" };

  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const storeId = String(formData.get("storeId") ?? "").trim();
  const gradeMin = Number(formData.get("gradeMin") ?? 0);
  const gradeMax = Number(formData.get("gradeMax") ?? 2);
  const estimatedMinutes = Number(formData.get("estimatedMinutes") ?? 12);
  const stars = Number(formData.get("stars") ?? 5);
  const opensAt = String(formData.get("opensAt") ?? "").trim();
  const expiresAt = String(formData.get("expiresAt") ?? "").trim();
  const classIds = formData.getAll("classIds").map(String).filter(Boolean);
  const studentIds = formData.getAll("studentIds").map(String).filter(Boolean);
  let coverImageUrl = String(formData.get("coverImageUrl") ?? "").trim();
  const coverFile = formData.get("coverFile") as File | null;

  if (!title) return { error: "Mission title is required." };

  const adminClient = createAdminClient();

  // Handle uploaded cover image if provided
  if (coverFile && coverFile.size > 0) {
    if (coverFile.size > 5 * 1024 * 1024) {
      return { error: "Cover image must be less than 5MB." };
    }
    try {
      const buffer = Buffer.from(await coverFile.arrayBuffer());
      const fileName = `cover_${Date.now()}_${coverFile.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const storagePath = `covers/${fileName}`;
      const { error: uploadErr } = await adminClient.storage
        .from("mission-assets")
        .upload(storagePath, buffer, { contentType: coverFile.type || "image/png", upsert: true });

      if (!uploadErr) {
        const { data: pubUrl } = adminClient.storage.from("mission-assets").getPublicUrl(storagePath);
        if (pubUrl?.publicUrl) coverImageUrl = pubUrl.publicUrl;
      } else {
        coverImageUrl = `data:${coverFile.type || "image/png"};base64,${buffer.toString("base64")}`;
      }
    } catch (_) {}
  }

  // Determine highest current mission number to increment
  const { data: maxMission } = await adminClient
    .from("missions")
    .select("mission_number")
    .order("mission_number", { ascending: false })
    .limit(1)
    .maybeSingle();

  const nextMissionNumber = (maxMission?.mission_number ?? 4) + 1;

  // Resolve storeId: if not selected, default to the first active store
  let resolvedStoreId: string | null = storeId || null;
  if (!resolvedStoreId) {
    const { data: defaultStore } = await adminClient
      .from("stores")
      .select("id")
      .eq("is_active", true)
      .limit(1)
      .maybeSingle();
    resolvedStoreId = defaultStore?.id ?? null;
  }

  // Get organization id (from profile or first organization)
  const { data: org } = await adminClient.from("organizations").select("id").limit(1).maybeSingle();
  const orgId = org?.id || "00000000-0000-0000-0000-000000000001";

  // Determine initial status based on role and submission preference
  // Teachers MUST submit for admin review; only after admin approval does it become published & active for students.
  const isAdmin = access.memberships.some((m) => m.role === "admin");
  const isTeacher = !isAdmin;
  const submitImmediately = formData.get("submitForReview") === "true" || formData.get("submitForReview") === "on";

  let initialStatus: "draft" | "published" = "draft";
  let initialSharingStatus: string = "draft";

  if (!isTeacher) {
    // Administrators build in a private draft too, but can publish themselves
    // when the mission is ready. This avoids a nonsensical self-review step.
    initialStatus = "draft";
    initialSharingStatus = "private";
  } else {
    // Teacher creating: must be reviewed by admin before publishing
    initialStatus = "draft";
    initialSharingStatus = submitImmediately ? "submitted" : "private";
  }

  // 1. Insert into missions table
  const { data: newMission, error: missionErr } = await adminClient
    .from("missions")
    .insert({
      organization_id: orgId,
      creator_user_id: access.profile.id,
      title,
      description: description || "Interactive grocery discovery mission",
      grade_min: Math.max(0, Math.min(2, gradeMin)),
      grade_max: Math.max(gradeMin, Math.min(2, gradeMax)),
      estimated_minutes: Math.max(1, Math.min(60, estimatedMinutes)),
      stars: Math.max(1, stars),
      store_id: resolvedStoreId,
      cover_image: coverImageUrl || null,
      status: initialStatus,
      sharing_status: initialSharingStatus,
      mission_number: nextMissionNumber,
      current_version: 1,
      opens_at: opensAt ? new Date(opensAt).toISOString() : null,
      expires_at: expiresAt ? new Date(expiresAt).toISOString() : null,
      passage: null,
      passage_detail: null
    })
    .select("*")
    .single();

  if (missionErr || !newMission) {
    return { error: missionErr?.message || "Failed to create mission." };
  }

  // 2. Insert into mission_versions table
  const { data: newVersion, error: verErr } = await adminClient
    .from("mission_versions")
    .insert({
      mission_id: newMission.id,
      version_number: 1,
      title: newMission.title,
      description: newMission.description,
      learning_objectives: ["Phonemic awareness", "Product barcode scanning", "Oral reading fluency", "Grocery math"],
      created_by: access.profile.id,
      snapshot: {}
    })
    .select("*")
    .single();

  if (verErr || !newVersion) {
    return { error: verErr?.message || "Failed to create mission version." };
  }

  // 3. Insert the 4 standard learning stages
  const stageDefs = [
    {
      mission_version_id: newVersion.id,
      stage_key: "phonemic_awareness",
      stage_order: 1,
      title: "Stage 1: Phonemic Awareness & Sounds",
      prompt_text: "Listen and find the sound.",
      recording_enabled: false,
      duration_seconds: 60
    },
    {
      mission_version_id: newVersion.id,
      stage_key: "phonics",
      stage_order: 2,
      title: "Stage 2: Grocery Products & Barcodes",
      prompt_text: "Find and scan the items.",
      recording_enabled: false,
      duration_seconds: 120
    },
    {
      mission_version_id: newVersion.id,
      stage_key: "fluency",
      stage_order: 3,
      title: "Stage 3: Reading Fluency",
      prompt_text: "Read the story out loud.",
      passage_text: null,
      instructions: null,
      recording_enabled: true,
      duration_seconds: 120
    },
    {
      mission_version_id: newVersion.id,
      stage_key: "math",
      stage_order: 4,
      title: "Stage 4: Grocery Mathematics",
      prompt_text: "Compare prices and quantities.",
      recording_enabled: false,
      duration_seconds: 60
    }
  ];

  const { data: createdStages, error: stagesErr } = await adminClient
    .from("mission_stages")
    .insert(stageDefs)
    .select("*");

  if (stagesErr || !createdStages) {
    return { error: stagesErr?.message || "Failed to create mission stages." };
  }

  // Save uploaded cover image into mission_assets library for reuse across future missions
  if (coverImageUrl && coverImageUrl.startsWith("http")) {
    try {
      await adminClient.from("mission_assets").insert({
        mission_id: newMission.id,
        asset_path: coverImageUrl,
        cdn_url: coverImageUrl,
        content_type: coverFile?.type || "image/png",
        label: title,
        uploaded_by: access.profile.id,
      });
    } catch {
      // non-fatal
    }
  }

  // Assign mission to selected classrooms and individual students
  let finalClassIds = [...classIds];
  if (studentIds.length > 0) {
    const { data: assignedStudents } = await adminClient.from("students").select("class_id").in("id", studentIds);
    for (const st of assignedStudents ?? []) {
      if (st.class_id && !finalClassIds.includes(st.class_id)) {
        finalClassIds.push(st.class_id);
      }
    }
  }

  if (finalClassIds.length > 0) {
    const assignmentRows = finalClassIds.map((cId) => ({
      mission_id: newMission.id,
      mission_version_id: newVersion.id,
      class_id: cId,
      assigned_by: access.profile.id,
      available_at: opensAt ? new Date(opensAt).toISOString() : new Date().toISOString(),
      due_at: expiresAt ? new Date(expiresAt).toISOString() : new Date(Date.now() + 30 * 86400000).toISOString(),
      status: "available"
    }));

    await adminClient.from("mission_assignments").insert(assignmentRows);
  }

  if (studentIds.length > 0) {
    const studentRows = studentIds.map((sId) => ({
      mission_id: newMission.id,
      student_id: sId,
      assigned_by: access.profile.id
    }));
    await adminClient.from("mission_student_assignments").insert(studentRows);
  }

  refresh("/teacher/missions", "/admin/missions", "/teacher/library", "/admin/library", "/teacher/classes", `/teacher/missions?id=${newMission.id}`);
  return { success: true, missionId: newMission.id };
}

export async function saveStage1Question(formData: FormData) {
  const access = await requireAnyRole(["teacher", "admin"]);
  if (access.unavailable || !access.supabase) return { error: "Unauthorized" };

  const missionId = String(formData.get("missionId") ?? "");
  const stageId = String(formData.get("stageId") ?? "");
  const prompt = String(formData.get("prompt") ?? "").trim();
  const spoken = String(formData.get("spoken") ?? "").trim();
  const hint = String(formData.get("hint") ?? "").trim();
  const correct = String(formData.get("correct") ?? "").trim();
  const optionsRaw = String(formData.get("options") ?? "").trim();
  const optionsJsonRaw = String(formData.get("optionsJson") ?? "").trim();
  const questionId = String(formData.get("questionId") ?? "").trim();
  const optionImagesRaw = String(formData.get("optionImagesJson") ?? "").trim();

  let optionImages: Record<string, string> = {};
  if (optionImagesRaw) {
    try {
      optionImages = JSON.parse(optionImagesRaw);
    } catch (_) {}
  }

  if (!prompt || !correct) return { error: "Prompt and correct answer are required." };

  let options: string[] = [];
  if (optionsJsonRaw) {
    try {
      const parsed = JSON.parse(optionsJsonRaw);
      if (Array.isArray(parsed)) {
        options = parsed.map((s) => String(s ?? "").trim()).filter(Boolean);
      }
    } catch (_) {}
  }
  if (options.length === 0) {
    options = optionsRaw ? optionsRaw.split(",").map((s) => s.trim()).filter(Boolean) : [correct];
  }
  if (!options.includes(correct)) options.unshift(correct);

  const adminClient = createAdminClient();

  if (questionId) {
    await adminClient.from("mission_questions").update({
      prompt_text: prompt,
      spoken_prompt: spoken,
      hint_text: hint,
      answer_config: { correct, options, optionImages },
      skill_tags: ["phonemic_awareness"]
    }).eq("id", questionId);
  } else {
    const { count } = await adminClient.from("mission_questions").select("*", { count: "exact", head: true }).eq("stage_id", stageId);
    await adminClient.from("mission_questions").insert({
      stage_id: stageId,
      question_order: (count || 0) + 1,
      question_type: "picture_choice",
      prompt_text: prompt,
      spoken_prompt: spoken,
      hint_text: hint,
      answer_config: { correct, options, optionImages },
      skill_tags: ["phonemic_awareness"]
    });
  }

  refresh("/teacher/missions", `/teacher/missions/${missionId}`, "/admin/missions");
  return { success: true };
}

export async function deleteStage1Question(formData: FormData) {
  const access = await requireAnyRole(["teacher", "admin"]);
  if (access.unavailable || !access.supabase) return { error: "Unauthorized" };

  const questionId = String(formData.get("questionId") ?? "");
  const missionId = String(formData.get("missionId") ?? "");

  const adminClient = createAdminClient();
  await adminClient.from("mission_questions").delete().eq("id", questionId);

  refresh("/teacher/missions", `/teacher/missions/${missionId}`);
  return { success: true };
}

export async function saveStage2Product(formData: FormData) {
  const access = await requireAnyRole(["teacher", "admin"]);
  if (access.unavailable || !access.supabase) return { error: "Unauthorized" };

  const missionId = String(formData.get("missionId") ?? "");
  const productId = String(formData.get("productId") ?? "").trim() || null;
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const barcode = String(formData.get("barcode") ?? "").trim();
  let imageAsset = String(formData.get("imageAsset") ?? "assets/images/corn.svg").trim();
  const priceDollars = Number(formData.get("price") ?? 1.0);
  const priceCents = Math.round(priceDollars * 100);
  const weightGrams = Number(formData.get("weightGrams") ?? 500);
  const packageSize = String(formData.get("packageSize") ?? "1 each").trim();
  const instructions = String(formData.get("instructions") ?? "").trim();

  if (!name || !barcode) return { error: "Product name and barcode are required." };

  const adminClient = createAdminClient();

  // Handle uploaded product file if provided
  const productFile = formData.get("productFile") as File | null;
  if (productFile && productFile.size > 0) {
    if (productFile.size > 5 * 1024 * 1024) {
      return { error: "Product picture must be less than 5MB." };
    }
    try {
      const buffer = Buffer.from(await productFile.arrayBuffer());
      const fileName = `${Date.now()}_${productFile.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const storagePath = `products/${missionId || "general"}/${fileName}`;
      const { error: uploadErr } = await adminClient.storage
        .from("mission-assets")
        .upload(storagePath, buffer, { contentType: productFile.type || "image/png", upsert: true });

      if (!uploadErr) {
        const { data: pubUrl } = adminClient.storage.from("mission-assets").getPublicUrl(storagePath);
        if (pubUrl?.publicUrl) imageAsset = pubUrl.publicUrl;
      } else {
        // Fallback to base64 data URI so image is always preserved
        imageAsset = `data:${productFile.type || "image/png"};base64,${buffer.toString("base64")}`;
      }
    } catch (_) {
      try {
        const buffer = Buffer.from(await productFile.arrayBuffer());
        imageAsset = `data:${productFile.type || "image/png"};base64,${buffer.toString("base64")}`;
      } catch (_) {}
    }
  }

  let savedProduct: any = null;
  if (productId) {
    const { data } = await adminClient.from("mission_products").update({
      name,
      description,
      barcode,
      image_asset: imageAsset,
      price_cents: priceCents,
      weight_grams: weightGrams,
      package_size: packageSize,
      instructions,
      updated_at: new Date().toISOString()
    }).eq("id", productId).select("*").single();
    savedProduct = data;
  } else {
    const { count } = await adminClient.from("mission_products").select("*", { count: "exact", head: true }).eq("mission_id", missionId);
    const { data } = await adminClient.from("mission_products").insert({
      mission_id: missionId,
      name,
      description,
      barcode,
      image_asset: imageAsset,
      price_cents: priceCents,
      currency: "USD",
      weight_grams: weightGrams,
      package_size: packageSize,
      instructions,
      order_index: (count || 0) + 1,
      is_available: true
    }).select("*").single();
    savedProduct = data;
  }

  // Also sync with global products catalog
  try {
    const { data: globalProd } = await adminClient.from("products").select("id").eq("barcode", barcode).maybeSingle();
    let globalProdId = globalProd?.id;
    if (!globalProdId) {
      const { data: newP } = await adminClient.from("products").insert({
        barcode,
        name,
        category: "Produce",
        price: priceDollars,
        weight_text: `${weightGrams}g`,
        data_source: "Mission Builder",
        barcode_symbology: "CODE128"
      }).select("id").maybeSingle();
      globalProdId = newP?.id;
    }
    if (globalProdId && savedProduct?.id) {
      await adminClient.from("mission_products").update({ product_id: globalProdId }).eq("id", savedProduct.id);
    }
  } catch (_) {}

  refresh("/teacher/missions", `/teacher/missions/${missionId}`, `/admin/missions`, `/store/products`);
  return { success: true, product: savedProduct };
}

export async function deleteStage2Product(formData: FormData) {
  const access = await requireAnyRole(["teacher", "admin"]);
  if (access.unavailable || !access.supabase) return { error: "Unauthorized" };

  const productId = String(formData.get("productId") ?? "");
  const missionId = String(formData.get("missionId") ?? "");

  const adminClient = createAdminClient();
  await adminClient.from("mission_products").delete().eq("id", productId);

  refresh("/teacher/missions", `/teacher/missions/${missionId}`);
  return { success: true };
}

export async function saveStage3Reading(formData: FormData) {
  const access = await requireAnyRole(["teacher", "admin"]);
  if (access.unavailable || !access.supabase) return { error: "Unauthorized" };

  const missionId = String(formData.get("missionId") ?? "");
  const stageId = String(formData.get("stageId") ?? "");
  const passageTitle = String(formData.get("passageTitle") ?? "").trim();
  const passageDetail = String(formData.get("passageDetail") ?? "").trim();
  const passageText = String(formData.get("passageText") ?? "").trim();
  const instructions = String(formData.get("instructions") ?? "").trim();
  const durationSeconds = Number(formData.get("durationSeconds") ?? 30);
  const recordingEnabled = formData.get("recordingEnabled") === "on";

  if (!passageTitle || !passageText) return { error: "Passage title and complete passage text are required." };

  const adminClient = createAdminClient();

  // Update mission table passage metadata
  await adminClient.from("missions").update({
    passage: passageTitle,
    passage_detail: passageDetail,
    updated_at: new Date().toISOString()
  }).eq("id", missionId);

  // Update mission_stages
  if (stageId) {
    await adminClient.from("mission_stages").update({
      title: passageTitle,
      passage_text: passageText,
      instructions,
      duration_seconds: durationSeconds,
      recording_enabled: recordingEnabled
    }).eq("id", stageId);
  }

  refresh("/teacher/missions", `/teacher/missions/${missionId}`);
  return { success: true };
}

export async function saveStage4Math(formData: FormData) {
  const access = await requireAnyRole(["teacher", "admin"]);
  if (access.unavailable || !access.supabase) return { error: "Unauthorized" };

  const missionId = String(formData.get("missionId") ?? "");
  const stageId = String(formData.get("stageId") ?? "");
  const prompt = String(formData.get("prompt") ?? "").trim();
  const spoken = String(formData.get("spoken") ?? "").trim();
  const kind = String(formData.get("kind") ?? "priceMore").trim();
  const correct = String(formData.get("correct") ?? "").trim();
  const hint = String(formData.get("hint") ?? "").trim();
  const optionsRaw = String(formData.get("options") ?? "").trim();
  const optionsJsonRaw = String(formData.get("optionsJson") ?? "").trim();
  const questionId = String(formData.get("questionId") ?? "").trim();
  const optionImagesRaw = String(formData.get("optionImagesJson") ?? "").trim();

  let optionImages: Record<string, string> = {};
  if (optionImagesRaw) {
    try {
      optionImages = JSON.parse(optionImagesRaw);
    } catch (_) {}
  }

  if (!prompt || !correct) return { error: "Prompt and correct answer are required." };

  let options: string[] = [];
  if (optionsJsonRaw) {
    try {
      const parsed = JSON.parse(optionsJsonRaw);
      if (Array.isArray(parsed)) {
        options = parsed.map((s) => String(s ?? "").trim()).filter(Boolean);
      }
    } catch (_) {}
  }
  if (options.length === 0) {
    options = optionsRaw ? optionsRaw.split(",").map((s) => s.trim()).filter(Boolean) : [correct];
  }
  if (!options.includes(correct)) options.unshift(correct);

  const adminClient = createAdminClient();

  if (questionId) {
    await adminClient.from("mission_questions").update({
      prompt_text: prompt,
      spoken_prompt: spoken,
      question_kind: kind,
      hint_text: hint,
      answer_config: { correct, options, optionImages },
      skill_tags: ["math", kind]
    }).eq("id", questionId);
  } else {
    const { count } = await adminClient.from("mission_questions").select("*", { count: "exact", head: true }).eq("stage_id", stageId);
    await adminClient.from("mission_questions").insert({
      stage_id: stageId,
      question_order: (count || 0) + 1,
      question_type: "math",
      question_kind: kind,
      prompt_text: prompt,
      spoken_prompt: spoken,
      hint_text: hint,
      answer_config: { correct, options, optionImages },
      skill_tags: ["math", kind]
    });
  }

  refresh("/teacher/missions", `/teacher/missions/${missionId}`);
  return { success: true };
}

export async function deleteStage4Math(formData: FormData) {
  const access = await requireAnyRole(["teacher", "admin"]);
  if (access.unavailable || !access.supabase) return { error: "Unauthorized" };

  const questionId = String(formData.get("questionId") ?? "");
  const missionId = String(formData.get("missionId") ?? "");

  const adminClient = createAdminClient();
  await adminClient.from("mission_questions").delete().eq("id", questionId);

  refresh("/teacher/missions", `/teacher/missions/${missionId}`);
  return { success: true };
}

export async function assignMissionToClass(formData: FormData) {
  const access = await requireAnyRole(["teacher", "admin"]);
  if (access.unavailable || !access.supabase) return { error: "Unauthorized" };

  const missionId = String(formData.get("missionId") ?? "");
  const classId = String(formData.get("classId") ?? "");
  const storeId = String(formData.get("storeId") ?? "");
  const opensAt = String(formData.get("opensAt") ?? "");
  const expiresAt = String(formData.get("expiresAt") ?? "");

  if (!missionId || !classId) return { error: "Mission and Class are required." };

  const adminClient = createAdminClient();

  // Get current mission version
  const { data: ver } = await adminClient.from("mission_versions").select("id").eq("mission_id", missionId).order("version_number", { ascending: false }).limit(1).single();
  const versionId = ver?.id || "00000000-0000-0000-0000-000000000052";

  // Upsert assignment
  await adminClient.from("mission_assignments").insert({
    mission_id: missionId,
    mission_version_id: versionId,
    class_id: classId,
    assigned_by: access.profile.id,
    available_at: opensAt ? new Date(opensAt).toISOString() : new Date().toISOString(),
    due_at: expiresAt ? new Date(expiresAt).toISOString() : new Date(Date.now() + 14 * 86400000).toISOString(),
    status: "available"
  });

  if (storeId) {
    await adminClient.from("missions").update({ store_id: storeId }).eq("id", missionId);
  }

  refresh("/teacher/classes", "/teacher/missions", "/teacher");
  after(() => pregenerateMissionVoice(missionId));
  return { success: true };
}

export async function uploadMissionAsset(formData: FormData) {
  const access = await requireAnyRole(["teacher", "admin"]);
  if (access.unavailable || !access.supabase) return { error: "Unauthorized" };

  const missionId = String(formData.get("missionId") ?? "");
  const stageKey = String(formData.get("stageKey") ?? "general");
  const file = formData.get("file") as File | null;

  if (!missionId) return { error: "Select a mission before uploading media." };
  if (!file || file.size === 0) return { error: "No file provided." };
  if (file.size > MAX_MISSION_ASSET_BYTES) return { error: "Media files must be 10MB or smaller." };
  if (!isSupportedMissionAsset(file)) return { error: "Upload an image or audio file only." };

  const buffer = Buffer.from(await file.arrayBuffer());
  const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");
  const fileName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  const storagePath = `missions/${missionId || "general"}/${fileName}`;

  const adminClient = createAdminClient();

  // Upload to Supabase storage bucket mission-assets
  const { error: uploadErr } = await adminClient.storage
    .from(MISSION_ASSET_BUCKET)
    .upload(storagePath, buffer, {
      contentType: file.type,
      upsert: true
    });

  if (uploadErr) {
    return { error: uploadErr.message };
  }

  const { data: pubUrl } = adminClient.storage.from(MISSION_ASSET_BUCKET).getPublicUrl(storagePath);
  const cdnUrl = pubUrl.publicUrl;

  // The metadata row is the Media Library source of truth. If it cannot be
  // saved, remove the new object so there is never an invisible/orphan upload.
  const { data: asset, error: assetError } = await registerMissionAsset(adminClient, {
    mission_id: missionId || null,
    stage_key: stageKey,
    asset_path: `assets/${file.type.startsWith("image") ? "images" : "audio"}/${file.name}`,
    cdn_url: cdnUrl,
    storage_bucket: MISSION_ASSET_BUCKET,
    storage_path: storagePath,
    sha256_hash: sha256,
    size_bytes: file.size,
    content_type: file.type,
    file_name: file.name
  });

  if (assetError || !asset) {
    await adminClient.storage.from(MISSION_ASSET_BUCKET).remove([storagePath]);
    return { error: "The file could not be registered in the Media Library. Nothing was saved; please try again." };
  }

  refresh("/teacher/missions", `/teacher/missions/${missionId}`);
  return { success: true, assetId: asset.id, url: cdnUrl, sha256 };
}

export async function uploadOptionImage(formData: FormData) {
  const access = await requireAnyRole(["teacher", "admin"]);
  if (access.unavailable || !access.supabase) return { error: "Unauthorized" };

  const file = formData.get("file") as File | null;
  const missionId = String(formData.get("missionId") ?? "general");

  if (!file || file.size === 0) return { error: "No file provided." };
  if (file.size > MAX_MISSION_ASSET_BYTES) return { error: "Pictures must be 10MB or smaller." };
  if (!file.type.startsWith("image/")) return { error: "Upload an image file only." };

  const buffer = Buffer.from(await file.arrayBuffer());
  const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");
  const fileName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  const storagePath = `options/${missionId}/${fileName}`;

  const adminClient = createAdminClient();
  const { error: uploadErr } = await adminClient.storage
    .from(MISSION_ASSET_BUCKET)
    .upload(storagePath, buffer, {
      contentType: file.type,
      upsert: true
    });

  if (uploadErr) return { error: uploadErr.message };

  const { data: pubUrl } = adminClient.storage.from(MISSION_ASSET_BUCKET).getPublicUrl(storagePath);
  const cdnUrl = pubUrl.publicUrl;

  const { error: assetError } = await registerMissionAsset(adminClient, {
    mission_id: missionId === "general" ? null : missionId,
    stage_key: "options",
    asset_path: cdnUrl,
    cdn_url: cdnUrl,
    storage_bucket: MISSION_ASSET_BUCKET,
    storage_path: storagePath,
    sha256_hash: sha256,
    size_bytes: file.size,
    content_type: file.type,
    file_name: file.name
  });

  if (assetError) {
    await adminClient.storage.from(MISSION_ASSET_BUCKET).remove([storagePath]);
    return { error: "The picture could not be registered in the Media Library. Nothing was saved; please try again." };
  }

  return { success: true, url: cdnUrl };
}

export async function deleteMissionAsset(formData: FormData) {
  const access = await requireAnyRole(["teacher", "admin"]);
  if (access.unavailable || !access.supabase) return { error: "Unauthorized" };

  const missionId = String(formData.get("missionId") ?? "").trim();
  const assetId = String(formData.get("assetId") ?? "").trim();
  if (!missionId || !assetId) return { error: "Asset and mission are required." };

  const adminClient = createAdminClient();
  const assetResult = await adminClient
    .from("mission_assets")
    .select("id,mission_id,storage_bucket,storage_path,cdn_url")
    .eq("id", assetId)
    .eq("mission_id", missionId)
    .maybeSingle();
  let asset: { id: string; mission_id: string; storage_bucket?: string | null; storage_path?: string | null; cdn_url?: string | null } | null = assetResult.data;
  let readError = assetResult.error;

  if (readError?.code === "PGRST204" || /storage_(bucket|path)/i.test(readError?.message ?? "")) {
    const legacyResult = await adminClient
      .from("mission_assets")
      .select("id,mission_id,cdn_url")
      .eq("id", assetId)
      .eq("mission_id", missionId)
      .maybeSingle();
    asset = legacyResult.data;
    readError = legacyResult.error;
  }

  if (readError || !asset) return { error: "This media asset is no longer available." };

  const bucket = asset.storage_bucket || MISSION_ASSET_BUCKET;
  const storagePath = storagePathFromAsset(asset);
  if (storagePath) {
    const { error: removeError } = await adminClient.storage.from(bucket).remove([storagePath]);
    if (removeError) return { error: "The file could not be removed from secure storage. The library record was kept." };
  }

  const { error: deleteError } = await adminClient.from("mission_assets").delete().eq("id", assetId).eq("mission_id", missionId);
  if (deleteError) return { error: "The file was removed, but its Media Library record could not be updated. Please refresh and contact an administrator if it remains listed." };

  refresh("/teacher/missions", `/teacher/missions/${missionId}`, "/admin/missions");
  return { success: true };
}

export async function resetClassroomLeaderboard(classId: string) {
  const access = await requireAnyRole(["teacher", "admin"]);
  if (access.unavailable || !access.supabase) return { error: "Unauthorized" };
  if (!classId) return { error: "Classroom ID is required." };

  const adminClient = createAdminClient();

  // 1. Get all students in this class
  const { data: students } = await adminClient
    .from("students")
    .select("id")
    .eq("class_id", classId);

  const studentIds = (students ?? []).map((s) => s.id);

  if (studentIds.length > 0) {
    // 2. Clear mission attempts for these students
    await adminClient
      .from("mission_attempts")
      .delete()
      .in("student_id", studentIds);

    // 3. Clear mission runs for these students
    await adminClient
      .from("mission_runs")
      .delete()
      .in("student_id", studentIds);
  }

  // 4. Reset class confirmed stars
  await adminClient
    .from("classes")
    .update({ confirmed_stars: 0, updated_at: new Date().toISOString() })
    .eq("id", classId);

  // 5. Reset reward goals current stars
  await adminClient
    .from("reward_goals")
    .update({ current_stars: 0, updated_at: new Date().toISOString() })
    .eq("class_id", classId);

  // 6. Audit log entry
  try {
    await adminClient.from("audit_logs").insert({
      organization_id: "00000000-0000-0000-0000-000000000001",
      actor_user_id: access.profile.id,
      action: "classroom.reset_leaderboard",
      entity_type: "class",
      entity_id: classId,
      metadata: {
        teacher_name: access.profile.display_name,
        students_affected: studentIds.length,
        reset_at: new Date().toISOString()
      }
    });
  } catch (_) {}

  refresh("/teacher/classes", "/teacher", "/parent/leaderboard", "/parent/progress");
  return { success: true };
}

export async function updateMissionSchedule(formData: FormData) {
  const access = await requireAnyRole(["teacher", "admin"]);
  if (access.unavailable || !access.supabase) return { error: "Unauthorized" };

  const missionId = String(formData.get("missionId") ?? "").trim();
  if (!missionId) return { error: "Mission ID is required." };

  const scheduleType = String(formData.get("scheduleType") ?? "immediate");
  const rawOpensAt = String(formData.get("opensAt") ?? "").trim();
  const rawExpiresAt = String(formData.get("expiresAt") ?? "").trim();
  const estimatedMinutes = Number(formData.get("estimatedMinutes") ?? 12);

  const opensAt = scheduleType === "immediate" ? null : (rawOpensAt ? new Date(rawOpensAt).toISOString() : null);
  const expiresAt = rawExpiresAt ? new Date(rawExpiresAt).toISOString() : null;

  const adminClient = createAdminClient();

  // 1. Update missions table
  const { error: missionErr } = await adminClient
    .from("missions")
    .update({
      opens_at: opensAt,
      expires_at: expiresAt,
      estimated_minutes: estimatedMinutes,
      updated_at: new Date().toISOString(),
    })
    .eq("id", missionId);

  if (missionErr) {
    return { error: `Failed to update mission schedule: ${missionErr.message}` };
  }

  // 2. Update all active mission assignments for this mission
  const { error: asgErr } = await adminClient
    .from("mission_assignments")
    .update({
      available_at: opensAt,
      due_at: expiresAt,
      status: "available",
    })
    .eq("mission_id", missionId);

  if (asgErr) {
    console.error("Assignment schedule update error:", asgErr);
  }

  refresh("/teacher/missions", "/admin/missions", "/teacher/library", "/admin/library");
  return { success: true, opensAt, expiresAt, estimatedMinutes };
}



// ---------------------------------------------------------------------------
// Money Matters (Math) and Sight Word Market (Reading) activities.
// Stored as mission_questions with question_kind "budget" / "sight_words" and
// their settings in answer_config, so existing missions and the schema stay as-is.
// ---------------------------------------------------------------------------

async function nextQuestionOrder(adminClient: ReturnType<typeof createAdminClient>, stageId: string) {
  const { data } = await adminClient
    .from("mission_questions")
    .select("question_order")
    .eq("stage_id", stageId)
    .order("question_order", { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data?.question_order ?? 0) + 1;
}

async function missionStage(adminClient: ReturnType<typeof createAdminClient>, missionId: string, stageId: string, stageKey: string) {
  const { data: stage } = await adminClient
    .from("mission_stages")
    .select("id,stage_key,mission_version_id,mission_versions!inner(mission_id)")
    .eq("id", stageId)
    .maybeSingle();
  const version = stage?.mission_versions as { mission_id?: string } | { mission_id?: string }[] | null | undefined;
  const ownerMission = Array.isArray(version) ? version[0]?.mission_id : version?.mission_id;
  return stage && stage.stage_key === stageKey && ownerMission === missionId ? stage : null;
}

export async function saveBudgetChallenge(formData: FormData) {
  const access = await requireAnyRole(["teacher", "admin"]);
  if (access.unavailable || !access.supabase) return { error: "Unauthorized" };
  const { parseBudgetConfig, spokenMoney, BUDGET_KIND } = await import("@/lib/learning-activities");

  const missionId = String(formData.get("missionId") ?? "");
  const stageId = String(formData.get("stageId") ?? "");
  const questionId = String(formData.get("questionId") ?? "").trim();
  const title = String(formData.get("prompt") ?? "").trim().slice(0, 140) || "Supermarket Budget Challenge";
  let raw: unknown = null;
  try {
    raw = JSON.parse(String(formData.get("configJson") ?? "{}"));
  } catch {
    return { error: "The budget settings could not be read. Please try again." };
  }
  const { config, error } = parseBudgetConfig(raw);
  if (!config) return { error: error ?? "Check the budget settings." };

  const adminClient = createAdminClient();
  if (!(await missionStage(adminClient, missionId, stageId, "math"))) return { error: "This mission's Math stage could not be found." };

  const values = {
    prompt_text: title,
    spoken_prompt: `Let's go shopping! You have ${spokenMoney(config.budgetCents)} to spend.`,
    question_kind: BUDGET_KIND,
    hint_text: "Add up the prices. Keep your total under your budget.",
    answer_config: config,
    skill_tags: ["math", "money", BUDGET_KIND, `difficulty:${config.difficulty}`],
  };
  if (questionId) {
    const { error: updateError } = await adminClient.from("mission_questions").update(values).eq("id", questionId).eq("stage_id", stageId);
    if (updateError) return { error: updateError.message };
  } else {
    const { error: insertError } = await adminClient.from("mission_questions").insert({
      ...values,
      stage_id: stageId,
      question_order: await nextQuestionOrder(adminClient, stageId),
      question_type: "math",
    });
    if (insertError) return { error: insertError.message };
  }
  after(() => pregenerateMissionVoice(missionId));
  refresh("/teacher/missions", `/teacher/missions/${missionId}`, `/admin/missions/${missionId}`);
  return { success: true };
}

export async function saveSightWords(formData: FormData) {
  const access = await requireAnyRole(["teacher", "admin"]);
  if (access.unavailable || !access.supabase) return { error: "Unauthorized" };
  const { parseSightWordsConfig, SIGHT_WORDS_KIND } = await import("@/lib/learning-activities");

  const missionId = String(formData.get("missionId") ?? "");
  const stageId = String(formData.get("stageId") ?? "");
  let raw: unknown = null;
  try {
    raw = JSON.parse(String(formData.get("configJson") ?? "{}"));
  } catch {
    return { error: "The sight word settings could not be read. Please try again." };
  }
  const { config, error } = parseSightWordsConfig(raw);
  if (!config) return { error: error ?? "Check the sight word settings." };

  const adminClient = createAdminClient();
  if (!(await missionStage(adminClient, missionId, stageId, "fluency"))) return { error: "This mission's Reading stage could not be found." };

  const values = {
    prompt_text: "Sight Word Market",
    spoken_prompt: "Welcome to the Sight Word Market!",
    question_kind: SIGHT_WORDS_KIND,
    hint_text: "Look at each letter. Listen to the word again if you need to.",
    answer_config: config,
    skill_tags: ["reading", "sight_words", ...config.words.map((w) => `word:${w.toLowerCase()}`)],
  };
  // One Sight Word Market per mission: update it if it already exists.
  const { data: existing } = await adminClient
    .from("mission_questions")
    .select("id")
    .eq("stage_id", stageId)
    .eq("question_kind", SIGHT_WORDS_KIND)
    .limit(1)
    .maybeSingle();
  if (existing?.id) {
    const { error: updateError } = await adminClient.from("mission_questions").update(values).eq("id", existing.id);
    if (updateError) return { error: updateError.message };
  } else {
    const { error: insertError } = await adminClient.from("mission_questions").insert({
      ...values,
      stage_id: stageId,
      question_order: await nextQuestionOrder(adminClient, stageId),
      question_type: "reading_prompt",
    });
    if (insertError) return { error: insertError.message };
  }
  after(() => pregenerateMissionVoice(missionId));
  refresh("/teacher/missions", `/teacher/missions/${missionId}`, `/admin/missions/${missionId}`);
  return { success: true };
}

export async function deleteActivityQuestion(formData: FormData) {
  const access = await requireAnyRole(["teacher", "admin"]);
  if (access.unavailable || !access.supabase) return { error: "Unauthorized" };
  const questionId = String(formData.get("questionId") ?? "");
  const missionId = String(formData.get("missionId") ?? "");
  const adminClient = createAdminClient();
  await adminClient.from("mission_questions").delete().eq("id", questionId).in("question_kind", ["budget", "sight_words"]);
  refresh("/teacher/missions", `/teacher/missions/${missionId}`, `/admin/missions/${missionId}`);
  return { success: true };
}
