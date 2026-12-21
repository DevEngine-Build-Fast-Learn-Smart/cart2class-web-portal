import { NextResponse } from "next/server";
import crypto from "crypto";

import { assignedMission, StudentMissionError } from "@/lib/student-mission";
import { requireStudentSession, StudentSessionError } from "@/lib/student-session";
import {
  createPortalNotifications,
  getClassTeacherIds,
  getStudentParentIds,
} from "@/lib/notifications/portal-events";

const isUuid = (value: unknown): value is string =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

export async function POST(request: Request) {
  try {
    const { supabase, session } = await requireStudentSession(request);
    const formData = await request.formData();
    const missionId = String(formData.get("missionId") ?? "").trim();
    const file = formData.get("file") as File | null;

    if (!isUuid(missionId) || !file || file.size === 0) {
      return NextResponse.json(
        { error: "A valid missionId and audio file are required." },
        { status: 400 }
      );
    }

    const { assignment } = await assignedMission(supabase, session.student_id, missionId);
    const { data: stage } = await supabase
      .from("mission_stages")
      .select("id")
      .eq("mission_version_id", assignment.mission_version_id)
      .eq("stage_key", "fluency")
      .maybeSingle();

    const originalName = file.name || "recording.m4a";
    const ext = (originalName.split(".").pop() || "m4a").toLowerCase();
    const safeExt = ["m4a", "wav", "aac", "mp4", "ogg", "mp3"].includes(ext) ? ext : "m4a";
    const contentType =
      safeExt === "wav"
        ? "audio/wav"
        : safeExt === "mp3"
          ? "audio/mpeg"
          : "audio/mp4";

    const path = `${session.student_id}/${crypto.randomUUID()}.${safeExt}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const { error: uploadErr } = await supabase.storage
      .from("reading-recordings")
      .upload(path, buffer, { contentType, upsert: true });

    if (uploadErr) {
      console.error("Storage upload error for reading recording:", uploadErr);
      return NextResponse.json(
        { error: "Could not store recording audio." },
        { status: 500 }
      );
    }

    const { data: recording, error: insertErr } = await supabase
      .from("reading_recordings")
      .insert({
        student_id: session.student_id,
        stage_id: stage?.id ?? null,
        storage_path: path,
        upload_status: "uploaded",
        review_status: "pending",
      })
      .select("id,storage_path")
      .single();

    if (insertErr || !recording) {
      console.error("DB insert error for reading recording:", insertErr);
      return NextResponse.json(
        { error: "Could not save recording record." },
        { status: 500 }
      );
    }

    // Notify class teacher(s) and linked parent(s) about new reading recording
    const { data: stuRow } = await supabase
      .from("students")
      .select("first_name,last_initial,class_id")
      .eq("id", session.student_id)
      .maybeSingle();
    const stuName = stuRow ? `${stuRow.first_name} ${stuRow.last_initial ?? ""}`.trim() : "A student";
    const [teacherIds, parentIds] = await Promise.all([
      getClassTeacherIds(stuRow?.class_id),
      getStudentParentIds(session.student_id),
    ]);
    await createPortalNotifications({
      recipientIds: teacherIds,
      type: "recording_submitted",
      title: "New Reading Recording",
      body: `${stuName} submitted a reading recording waiting for your review.`,
      senderName: stuName,
      senderRole: "student",
      targetLabel: "Reading Reviews",
      payload: { recording_id: recording.id, student_id: session.student_id },
    });
    await createPortalNotifications({
      recipientIds: parentIds,
      type: "recording_submitted",
      title: "Reading Recording Submitted",
      body: `${stuName} recorded their reading passage. It will be playable once the teacher approves it.`,
      senderName: stuName,
      senderRole: "student",
      targetLabel: stuName,
      payload: { recording_id: recording.id, student_id: session.student_id },
    });

    return NextResponse.json({
      recordingId: recording.id,
      storagePath: recording.storage_path,
      reviewStatus: "pending",
    });
  } catch (error) {
    if (error instanceof StudentSessionError || error instanceof StudentMissionError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Direct recording upload error:", error);
    return NextResponse.json(
      { error: "Could not upload reading recording." },
      { status: 500 }
    );
  }
}
