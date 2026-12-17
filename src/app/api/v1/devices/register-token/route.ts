import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      token?: string;
      platform?: string;
      role?: string;
      studentId?: string | null;
      classId?: string | null;
      schoolId?: string | null;
      userId?: string | null;
      deviceLabel?: string | null;
    };

    const token = body.token?.trim();
    const platform = (body.platform || "").toLowerCase();

    if (!token || token.length < 20) {
      return NextResponse.json(
        { error: "Valid FCM device token is required." },
        { status: 400 }
      );
    }

    if (platform !== "ios" && platform !== "android" && platform !== "web") {
      return NextResponse.json(
        { error: "Platform must be ios, android, or web." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    // If studentId is provided, automatically look up their class_id & school_id
    let classId = body.classId || null;
    let schoolId = body.schoolId || null;
    if (body.studentId && (!classId || !schoolId)) {
      const { data: student } = await admin
        .from("students")
        .select("class_id,school_id")
        .eq("id", body.studentId)
        .maybeSingle();
      if (student) {
        classId = classId || student.class_id;
        schoolId = schoolId || student.school_id;
      }
    }

    const { error } = await admin.from("device_push_tokens").upsert(
      {
        token,
        platform,
        role: body.role || (body.studentId ? "student" : "guest"),
        student_id: body.studentId || null,
        class_id: classId,
        school_id: schoolId,
        user_id: body.userId || null,
        device_label: body.deviceLabel?.slice(0, 100) || null,
        is_active: true,
        last_seen_at: new Date().toISOString(),
      },
      { onConflict: "token" }
    );

    if (error) {
      return NextResponse.json(
        { error: `Failed to register token: ${error.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({ registered: true });
  } catch (err) {
    console.error("register-token error:", err);
    return NextResponse.json(
      { error: "Unexpected error registering device token." },
      { status: 500 }
    );
  }
}
