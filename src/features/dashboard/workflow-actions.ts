"use server";

import { revalidatePath } from "next/cache";
import { requireRole, requireAnyRole } from "@/lib/permissions/access";
import { createAdminClient } from "@/lib/supabase/admin";
import { processImageUpload } from "@/lib/storage/upload";

const refresh = (...paths: string[]) => paths.forEach((path) => revalidatePath(path));

export async function createMission(formData: FormData) {
  const access = await requireRole("teacher"); if (access.unavailable || !access.supabase) return;
  await access.supabase.rpc("create_teacher_mission", { p_title: String(formData.get("title") ?? ""), p_description: String(formData.get("description") ?? ""), p_grade_min: Number(formData.get("gradeMin")), p_grade_max: Number(formData.get("gradeMax")), p_estimated_minutes: Number(formData.get("minutes")) });
  refresh("/teacher/missions", "/teacher");
}

export async function submitMission(formData: FormData) {
  const access = await requireAnyRole(["teacher", "admin"]);
  if (access.unavailable || !access.supabase) return { error: "Unauthorized" };

  const missionId = String(formData.get("missionId") ?? "").trim();
  if (!missionId) return { error: "Mission ID is required." };

  const adminClient = createAdminClient();

  const { error } = await adminClient.from("missions").update({
    sharing_status: "submitted",
    status: "draft",
    updated_at: new Date().toISOString()
  }).eq("id", missionId);

  if (error) {
    return { error: error.message };
  }

  const userRole = access.memberships.some((m) => m.role === "admin") ? "admin" : "teacher";

  refresh(
    "/teacher/missions",
    "/teacher/library",
    "/admin/reviews",
    "/admin/missions",
    "/admin/library",
    `/${userRole}/missions?id=${missionId}`
  );
  return { success: true };
}

export async function reviewMission(formData: FormData) {
  const access = await requireRole("admin");
  if (access.unavailable || !access.supabase) return { error: "Unauthorized" };

  const missionId = String(formData.get("missionId") ?? "").trim();
  const decision = String(formData.get("decision") ?? "").trim(); // 'approved' | 'rejected' | 'changes_requested'
  const feedback = String(formData.get("feedback") ?? "").trim();

  if (!missionId) return { error: "Mission ID is required." };
  if (!["approved", "rejected", "changes_requested"].includes(decision)) {
    return { error: "Invalid review decision. Must be approved, rejected, or changes_requested." };
  }

  const adminClient = createAdminClient();

  // 1. Record review decision and feedback in mission_reviews
  const { error: reviewErr } = await adminClient.from("mission_reviews").insert({
    mission_id: missionId,
    reviewer_user_id: access.profile.id,
    decision,
    feedback: feedback || null
  });

  if (reviewErr) {
    console.error("Failed to insert into mission_reviews:", reviewErr);
  }

  // 2. Update mission status according to decision:
  if (decision === "approved") {
    // If approved: sharing_status = 'approved', status = 'published' (Active & accessible for students!)
    await adminClient.from("missions").update({
      sharing_status: "approved",
      status: "published",
      updated_at: new Date().toISOString()
    }).eq("id", missionId);
  } else if (decision === "rejected") {
    // If rejected: sharing_status = 'rejected', status = 'draft' (Not published! Inactive!)
    await adminClient.from("missions").update({
      sharing_status: "rejected",
      status: "draft",
      updated_at: new Date().toISOString()
    }).eq("id", missionId);
  } else {
    // changes_requested
    await adminClient.from("missions").update({
      sharing_status: "under_review",
      status: "draft",
      updated_at: new Date().toISOString()
    }).eq("id", missionId);
  }

  const reviewerRole = access.memberships.some((m) => m.role === "admin") ? "admin" : "teacher";

  refresh(
    "/admin/reviews",
    "/admin/missions",
    "/admin/library",
    "/teacher/missions",
    "/teacher/library",
    `/${reviewerRole}/missions?id=${missionId}`
  );
  return { success: true, decision, feedback };
}

export async function reviewMissionFormAction(formData: FormData): Promise<void> {
  await reviewMission(formData);
}

export async function publishMission(formData: FormData) {
  const access = await requireRole("admin"); if (access.unavailable || !access.supabase) return;
  await access.supabase.rpc("publish_mission", { p_mission_id: String(formData.get("missionId") ?? "") });
  refresh("/admin/missions", "/teacher/missions");
}

export async function reviewRecording(formData: FormData) {
  const access = await requireRole("teacher"); if (access.unavailable || !access.supabase) return;
  const decision = String(formData.get("decision") ?? "").trim();
  const requestAnother = decision === "retry" || formData.get("requestAnother") === "on";
  await access.supabase.rpc("review_reading_recording", {
    p_recording_id: String(formData.get("recordingId") ?? ""),
    p_feedback: String(formData.get("feedback") ?? ""),
    p_request_another: requestAnother
  });
  refresh("/teacher/recordings", "/teacher/leaderboard", "/teacher/classes", "/parent/recordings", "/parent/children", "/parent/leaderboard", "/admin/leaderboard", "/teacher");
}

export async function transitionReward(formData: FormData) {
  const access = await requireRole("store"); if (access.unavailable || !access.supabase) return;
  await access.supabase.rpc("transition_reward_goal", { p_reward_goal_id: String(formData.get("rewardId") ?? ""), p_action: String(formData.get("action") ?? "") });
  refresh("/store/rewards", "/store");
}

export async function updateStoreProfile(formData: FormData) {
  const access = await requireRole("store"); if (access.unavailable || !access.supabase) return;
  const storeId = String(formData.get("storeId") ?? "");
  const logoFile = formData.get("logoFile") as File | null;
  const logoUrl = String(formData.get("logoUrl") ?? "").trim();

  const imgRes = await processImageUpload({
    file: logoFile,
    url: logoUrl,
    folder: "stores",
    fileNamePrefix: "sto"
  });

  await access.supabase.rpc("update_own_store_profile", {
    p_store_id: storeId,
    p_contact_email: String(formData.get("contactEmail") ?? ""),
    p_address: String(formData.get("address") ?? ""),
    p_business_hours: String(formData.get("businessHours") ?? ""),
    p_representative_name: String(formData.get("representativeName") ?? "")
  });

  if (storeId && imgRes.url !== undefined) {
    const adminClient = createAdminClient();
    try {
      await adminClient.from("stores").update({
        logo_url: imgRes.url,
        updated_at: new Date().toISOString()
      }).eq("id", storeId);
    } catch (err) {
      console.error("Failed to update store logo:", err);
    }
  }

  refresh("/store/profile", "/store");
}

export async function saveRewardPreparation(formData: FormData) {
  const access = await requireRole("store"); if (access.unavailable || !access.supabase) return;
  await access.supabase.rpc("save_reward_preparation", { p_reward_goal_id: String(formData.get("rewardId") ?? ""), p_preparation_note: String(formData.get("preparationNote") ?? "") });
  refresh("/store/rewards");
}

export async function markStoreNotificationRead(formData: FormData) {
  const access = await requireRole("store"); if (access.unavailable || !access.supabase) return;
  await access.supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", String(formData.get("notificationId") ?? ""));
  refresh("/store/notifications", "/store");
}

export async function saveStoreProduct(formData: FormData) {
  const access = await requireRole("store"); if (access.unavailable || !access.supabase) return;
  const price = String(formData.get("price") ?? "").trim();
  const imageFile = formData.get("imageFile") as File | null;
  const imageUrl = String(formData.get("imagePath") ?? "").trim();

  const imgRes = await processImageUpload({
    file: imageFile,
    url: imageUrl,
    folder: "products",
    fileNamePrefix: "prd"
  });
  const resolvedImagePath = imgRes.url !== undefined ? (imgRes.url ?? "") : imageUrl;

  await access.supabase.rpc("save_store_product_listing", {
    p_store_id: String(formData.get("storeId") ?? ""),
    p_listing_id: String(formData.get("listingId") ?? "").trim() || null,
    p_name: String(formData.get("name") ?? ""),
    p_barcode: String(formData.get("barcode") ?? ""),
    p_category: String(formData.get("category") ?? ""),
    p_description: String(formData.get("description") ?? ""),
    p_brand: String(formData.get("brand") ?? ""),
    p_sku: String(formData.get("sku") ?? ""),
    p_price: price ? Number(price) : null,
    p_currency: String(formData.get("currency") ?? "USD"),
    p_package_size: String(formData.get("packageSize") ?? ""),
    p_weight_text: String(formData.get("weight") ?? ""),
    p_image_path: resolvedImagePath,
    p_is_available: formData.get("isAvailable") === "on"
  });
  refresh("/store/products", "/store/barcodes");
}

export async function archiveStoreProduct(formData: FormData) {
  const access = await requireRole("store"); if (access.unavailable || !access.supabase) return;
  await access.supabase.rpc("archive_store_product_listing", { p_listing_id: String(formData.get("listingId") ?? "") });
  refresh("/store/products");
}

export async function saveTeacherStudent(formData: FormData) {
  const access = await requireRole("teacher");
  if (access.unavailable || !access.supabase) return;

  const studentIdInput = String(formData.get("studentId") ?? "").trim() || null;
  const classId = String(formData.get("classId") ?? "");
  const firstName = String(formData.get("firstName") ?? "").trim();
  const lastInitial = String(formData.get("lastInitial") ?? "").trim();
  const gradeLevel = Number(formData.get("gradeLevel"));
  const avatarFile = formData.get("avatarFile") as File | null;
  const avatarUrl = String(formData.get("avatarUrl") ?? "").trim();

  // Upload avatar if provided
  const imgRes = await processImageUpload({
    file: avatarFile,
    url: avatarUrl,
    folder: "students",
    fileNamePrefix: "stu"
  });
  if (imgRes.error) {
    console.error("Student avatar upload error:", imgRes.error);
    return;
  }

  const { data: savedStudentId, error: rpcErr } = await access.supabase.rpc("save_teacher_student", {
    p_student_id: studentIdInput,
    p_class_id: classId,
    p_first_name: firstName,
    p_last_initial: lastInitial,
    p_grade_level: gradeLevel
  });

  if (rpcErr) {
    console.error("Failed to save teacher student:", rpcErr);
    return;
  }

  const effectiveId = savedStudentId || studentIdInput;

  // Update avatar in student record if an avatar was uploaded or linked
  if (effectiveId && imgRes.url !== undefined) {
    const adminClient = createAdminClient();
    try {
      await adminClient.from("students").update({
        avatar_url: imgRes.url,
        updated_at: new Date().toISOString()
      }).eq("id", effectiveId);
    } catch (err) {
      console.error("Failed to update student avatar:", err);
    }
  }

  refresh("/teacher/students", "/teacher/classes", "/teacher");
}

export async function deactivateTeacherStudent(formData: FormData) {
  const access = await requireRole("teacher"); if (access.unavailable || !access.supabase) return;
  await access.supabase.rpc("deactivate_teacher_student", { p_student_id: String(formData.get("studentId") ?? "") });
  refresh("/teacher/students", "/teacher/classes", "/teacher");
}
