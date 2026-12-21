import { NextResponse } from "next/server";
import { readQrToken, requireStudentSession, StudentSessionError, studentSessionHash } from "@/lib/student-session";
import {
  createPortalNotifications,
  getClassTeacherIds,
  getStoreMemberIds,
  getStudentParentIds,
} from "@/lib/notifications/portal-events";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const checkinToken = readQrToken(body?.checkinCode ?? body?.code, "check-in");
    const { supabase, session, sessionToken } = await requireStudentSession(request);

    const hashed = studentSessionHash(checkinToken);
    const { data: credential } = await supabase
      .from("store_checkin_codes")
      .select("store_id,store:stores(id,name,address)")
      .or(`token_hash.eq.${hashed},token_hash.eq.${checkinToken}`)
      .eq("is_active", true)
      .is("revoked_at", null)
      .limit(1)
      .maybeSingle();

    if (!credential) {
      return NextResponse.json(
        { error: "This store sign is invalid, expired, or has been rotated. Please scan the latest store sign." },
        { status: 403 }
      );
    }

    const { data: checkinId, error: checkinError } = await supabase.rpc("record_store_checkin", {
      p_checkin_token: checkinToken,
      p_student_session_token: sessionToken,
    });
    if (checkinError || !checkinId) {
      return NextResponse.json(
        { error: "This store sign is invalid, expired, or not available for this student." },
        { status: 403 }
      );
    }

    const store = Array.isArray(credential?.store) ? credential.store[0] : credential?.store;
    // Notify class teacher(s), linked parent(s), and partner store members about check-in
    const { data: stuRow } = await supabase
      .from("students")
      .select("first_name,last_initial,class_id")
      .eq("id", session.student_id)
      .maybeSingle();
    const stuName = stuRow ? `${stuRow.first_name} ${stuRow.last_initial ?? ""}`.trim() : "A student";
    const storeName = store?.name || "a partner store";
    const [teacherIds, parentIds, storeUserIds] = await Promise.all([
      getClassTeacherIds(stuRow?.class_id),
      getStudentParentIds(session.student_id),
      getStoreMemberIds(credential.store_id),
    ]);
    await createPortalNotifications({
      recipientIds: [...teacherIds, ...parentIds],
      type: "store_checkin",
      title: "Store Check-In",
      body: `${stuName} checked in at ${storeName} to start a mission.`,
      senderName: stuName,
      senderRole: "student",
      targetLabel: storeName,
      payload: { student_id: session.student_id, store_id: credential.store_id },
    });
    await createPortalNotifications({
      recipientIds: storeUserIds,
      type: "store_checkin",
      title: "Classroom Store Check-In",
      body: `A student checked in at ${storeName} to begin a Cart2Class mission.`,
      senderName: "Cart2Class",
      senderRole: "system",
      targetLabel: storeName,
      payload: { store_id: credential.store_id },
    });

    return NextResponse.json({
      verified: true,
      checkinId,
      store: store ?? null,
      welcomeMessage: store?.name ? `Welcome to ${store.name}! Let’s learn as we shop.` : "Welcome! Let’s learn as we shop.",
      studentSessionExpiresAt: session.expires_at,
    });
  } catch (error) {
    if (error instanceof StudentSessionError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error("Store check-in failed", error);
    return NextResponse.json({ error: "Could not verify that store sign." }, { status: 500 });
  }
}
