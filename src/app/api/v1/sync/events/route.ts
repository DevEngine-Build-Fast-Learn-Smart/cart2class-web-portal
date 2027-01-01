import { NextResponse } from "next/server";
import crypto from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

import { assignedMission, StudentMissionError } from "@/lib/student-mission";
import { requireStudentSession, StudentSessionError } from "@/lib/student-session";
import {
  createPortalNotifications,
  getClassTeacherIds,
  getStoreMemberIds,
  getStudentParentIds,
} from "@/lib/notifications/portal-events";

const isUuid = (value: unknown): value is string => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
const deterministicUuid = (seed: string) => {
  const h = crypto.createHash("sha256").update(seed).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
};

export async function POST(request: Request) {
  try {
    const event = await request.json();
    if (typeof event?.id !== "string" || !event.id || !["progress", "mission", "recording"].includes(event.kind)) {
      return NextResponse.json({ error: "A valid sync event is required." }, { status: 400 });
    }
    const { supabase, session } = await requireStudentSession(request);
    const payload = event.payload ?? {};
    if (payload.studentId && payload.studentId !== session.student_id) {
      return NextResponse.json({ error: "A student may only sync their own work." }, { status: 403 });
    }
    if (!isUuid(payload.missionId)) return NextResponse.json({ error: "A valid mission is required." }, { status: 400 });
    const { assignment, classId } = await assignedMission(supabase, session.student_id, payload.missionId);
    const { data: existing } = await supabase.from("sync_events_log").select("event_id,student_id").eq("event_id", event.id).maybeSingle();
    if (existing) {
      if (existing.student_id !== session.student_id) return NextResponse.json({ error: "This event is not owned by this student." }, { status: 403 });
      // Progress events reuse a stable latest-snapshot ID (studentId:missionId:progress),
      // so NEVER skip them as duplicates — only deduplicate one-shot mission/recording events.
      if (event.kind !== "progress") {
        return NextResponse.json({ eventId: event.id, serverAcknowledged: true, duplicate: true });
      }
    }
    const progress = payload.progress ?? {};
    const stageNum = Number.isInteger(progress.stage) ? progress.stage : 0;
    const complete =
      progress.complete === true ||
      stageNum >= 4 ||
      event.kind === "mission";
    const { data: mission } = await supabase.from("missions").select("stars").eq("id", assignment.mission_id).maybeSingle();
    if (!mission) throw new StudentMissionError("The assigned mission is no longer available.", 404);
    // Sight Word Market reward: optional bonus class stars for a good score.
    const bonusStars = complete
      ? await sightWordBonusStars(supabase, session.student_id, assignment.mission_id, assignment.mission_version_id, payload.attempts)
      : 0;
    const earnedStars = mission.stars + bonusStars;
    if (!existing) {
      const { error: eventError } = await supabase.from("sync_events_log").insert({ event_id: event.id, student_id: session.student_id, kind: event.kind });
      if (eventError && eventError.code !== "23505") throw eventError;
    }

    // For recording-only events, only attach recording metadata to mission_runs
    // without overwriting stage, answers, or completion state.
    if (event.kind === "recording") {
      const storagePath = typeof payload.storagePath === "string" ? payload.storagePath : null;
      const recSeconds = Number.isInteger(payload.seconds) ? payload.seconds : null;
      if (storagePath) {
        await supabase
          .from("mission_runs")
          .update({
            recording_storage_path: storagePath,
            ...(recSeconds !== null ? { recording_seconds: recSeconds } : {}),
            updated_at: new Date().toISOString(),
          })
          .eq("student_id", session.student_id)
          .eq("mission_id", assignment.mission_id);
      }
      return NextResponse.json({ eventId: event.id, serverAcknowledged: true, duplicate: false });
    }

    const { data: existingRun } = await supabase
      .from("mission_runs")
      .select("complete,stars_earned,completed_at,recording_storage_path,recording_seconds")
      .eq("student_id", session.student_id)
      .eq("mission_id", assignment.mission_id)
      .maybeSingle();

    const finalRunComplete = complete || existingRun?.complete === true;
    const run = {
      student_id: session.student_id,
      mission_id: assignment.mission_id,
      store_id: payload.storeId ?? null,
      stage: finalRunComplete ? 5 : stageNum + 1,
      checked_in: progress.checkedIn === true,
      complete: finalRunComplete,
      stars_earned: finalRunComplete ? Math.max(existingRun?.stars_earned ?? 0, earnedStars) : 0,
      answers_json: typeof progress.answers === "object" && progress.answers ? progress.answers : {},
      products_scanned: Array.isArray(progress.productIds) ? progress.productIds : [],
      recording_seconds: Number.isInteger(progress.recordingSeconds) ? progress.recordingSeconds : (existingRun?.recording_seconds ?? null),
      recording_storage_path: typeof payload.storagePath === "string" ? payload.storagePath : (existingRun?.recording_storage_path ?? null),
      completed_at: finalRunComplete ? (existingRun?.completed_at ?? payload.completedAt ?? new Date().toISOString()) : null,
      updated_at: new Date().toISOString(),
    };
    const { error: runError } = await supabase.from("mission_runs").upsert(run, { onConflict: "student_id,mission_id" });
    if (runError) throw runError;

    // Track whether this student already completed this mission so we only award class stars once
    let newlyCompleted = false;
    try {
      const attemptClientEventId = deterministicUuid(`${session.student_id}:${assignment.mission_id}`);
      const isRealAssignment = isUuid(assignment.id);
      const { data: existingAttempt } = await supabase
        .from("mission_attempts")
        .select("id,status,stars_earned,completed_at")
        .eq("client_event_id", attemptClientEventId)
        .maybeSingle();

      const alreadyCompleted = existingAttempt?.status === "completed";
      const finalComplete = complete || alreadyCompleted;
      newlyCompleted = complete && !alreadyCompleted;

      await supabase.from("mission_attempts").upsert(
        {
          client_event_id: attemptClientEventId,
          student_id: session.student_id,
          assignment_id: isRealAssignment ? assignment.id : null,
          mission_version_id: assignment.mission_version_id,
          status: finalComplete ? "completed" : "started",
          completed_at: finalComplete
            ? (existingAttempt?.completed_at ?? payload.completedAt ?? new Date().toISOString())
            : null,
          stars_earned: finalComplete ? Math.max(existingAttempt?.stars_earned ?? 0, earnedStars) : 0,
          sync_status: "synced",
        },
        { onConflict: "client_event_id" }
      );
    } catch (attemptSyncErr) {
      console.error("Failed to sync mission_attempts", attemptSyncErr);
    }

    if (event.kind !== "recording" && Array.isArray(payload.attempts)) {
      const rows = payload.attempts
        .filter((attempt: unknown) => typeof attempt === "object" && attempt)
        .map((attempt: any) => ({
          student_id: session.student_id,
          mission_id: assignment.mission_id,
          question_id: String(attempt.questionId),
          choice: String(attempt.choice),
          is_correct: attempt.correct === true,
          attempt_id: String(attempt.attemptId),
          created_at: attempt.createdAt ?? new Date().toISOString(),
        }));
      if (rows.length) {
        const { error } = await supabase
          .from("question_attempts")
          .upsert(rows, { onConflict: "attempt_id", ignoreDuplicates: true });
        if (error) {
          console.error("Non-fatal question_attempts upsert warning", error);
        }
      }
    }
    if (newlyCompleted) {
      const { data: reward } = await supabase
        .from("reward_goals")
        .select("id,current_stars,target_stars")
        .eq("class_id", classId)
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (reward) {
        const nextStars = Math.min(reward.current_stars + earnedStars, reward.target_stars);
        await supabase
          .from("reward_goals")
          .update({ current_stars: nextStars })
          .eq("id", reward.id);
        await supabase
          .from("classes")
          .update({ confirmed_stars: nextStars })
          .eq("id", classId);
        // Notify partner store when the class reaches its reward target
        if (reward.current_stars < reward.target_stars && nextStars >= reward.target_stars && payload.storeId) {
          const storeUserIds = await getStoreMemberIds(payload.storeId);
          await createPortalNotifications({
            recipientIds: storeUserIds,
            type: "reward_ready",
            title: "Class Reward Goal Reached!",
            body: `A partner classroom reached ${nextStars}/${reward.target_stars} stars. Please prepare their reward for pickup.`,
            senderName: "Cart2Class",
            senderRole: "system",
            targetLabel: "Store Rewards",
            payload: { class_id: classId, reward_id: reward.id },
          });
        }
      } else {
        await supabase.from("reward_goals").insert({
          class_id: classId,
          store_id: payload.storeId ?? null,
          title: "Classroom Star Goal",
          description: "Earned by completing Cart2Class missions!",
          current_stars: earnedStars,
          target_stars: 100,
          status: "active",
        });
        await supabase
          .from("classes")
          .update({ confirmed_stars: earnedStars })
          .eq("id", classId);
      }

      // Notify assigned teacher(s) and linked parent(s) about mission completion
      const [{ data: stuRow }, { data: missionRow }, teacherIds, parentIds] = await Promise.all([
        supabase.from("students").select("first_name,last_initial").eq("id", session.student_id).maybeSingle(),
        supabase.from("missions").select("title").eq("id", assignment.mission_id).maybeSingle(),
        getClassTeacherIds(classId),
        getStudentParentIds(session.student_id),
      ]);
      const studentName = stuRow ? `${stuRow.first_name} ${stuRow.last_initial ?? ""}`.trim() : "A student";
      const missionTitle = missionRow?.title || "a mission";
      await createPortalNotifications({
        recipientIds: [...teacherIds, ...parentIds],
        type: "mission_completed",
        title: "Mission Completed!",
        body: `${studentName} completed "${missionTitle}" and earned ${earnedStars} stars!`,
        senderName: studentName,
        senderRole: "student",
        targetLabel: missionTitle,
        payload: { student_id: session.student_id, mission_id: assignment.mission_id, stars: earnedStars },
      });
    }

    // Log student activity / mission completion to audit_logs
    try {
      const { data: stInfo } = await supabase
        .from("students")
        .select("first_name,last_initial,classes(name)")
        .eq("id", session.student_id)
        .maybeSingle();
      const clsName = (stInfo?.classes as any)?.name ?? "Classroom";
      const studentLabel = stInfo ? `${stInfo.first_name} ${stInfo.last_initial ?? ""}`.trim() : "Learner";

      await supabase.from("audit_logs").insert({
        organization_id: "00000000-0000-0000-0000-000000000001",
        actor_user_id: null,
        action: complete ? "student.mission_completed" : `student.${event.kind}_activity`,
        entity_type: "student",
        entity_id: session.student_id,
        metadata: {
          student_name: studentLabel,
          class_name: clsName,
          mission_id: assignment.mission_id,
          stage: Number.isInteger(progress.stage) ? progress.stage + 1 : 1,
          stars_earned: complete ? earnedStars : 0,
          kind: event.kind,
          products_scanned_count: Array.isArray(progress.productIds) ? progress.productIds.length : 0,
          checked_in: progress.checkedIn === true,
          activity_time: new Date().toISOString()
        },
      });
    } catch (auditErr) {
      console.error("Failed to insert student activity audit log", auditErr);
    }

    return NextResponse.json({ eventId: event.id, serverAcknowledged: true, duplicate: false });
  } catch (error) {
    if (error instanceof StudentSessionError || error instanceof StudentMissionError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error("Student sync failed", error);
    return NextResponse.json({ error: "Could not save this learning work yet." }, { status: 500 });
  }
}

/**
 * Bonus stars the teacher set for the Sight Word Market, awarded when the
 * student's score reaches the chosen percent. Reads the score from this sync
 * (or an earlier one) and the settings from this mission version only.
 */
async function sightWordBonusStars(
  supabase: SupabaseClient,
  studentId: string,
  missionId: string,
  missionVersionId: string,
  attempts: unknown
): Promise<number> {
  try {
    const parse = (choice: string) => {
      const m = /^sight\|score:(\d+)\|max:(\d+)/.exec(choice);
      return m ? { score: Number(m[1]), max: Number(m[2]) } : null;
    };
    let best: { questionId: string; score: number; max: number } | null = null;
    for (const a of Array.isArray(attempts) ? attempts : []) {
      const r = parse(String((a as { choice?: unknown })?.choice ?? ""));
      if (r && (!best || r.score / Math.max(r.max, 1) > best.score / Math.max(best.max, 1))) {
        best = { questionId: String((a as { questionId?: unknown }).questionId), ...r };
      }
    }
    if (!best) {
      const { data } = await supabase
        .from("question_attempts")
        .select("question_id,choice")
        .eq("student_id", studentId)
        .eq("mission_id", missionId)
        .like("choice", "sight|score:%")
        .order("created_at", { ascending: false })
        .limit(5);
      for (const row of data ?? []) {
        const r = parse(String(row.choice));
        if (r && (!best || r.score / Math.max(r.max, 1) > best.score / Math.max(best.max, 1))) {
          best = { questionId: String(row.question_id), ...r };
        }
      }
    }
    if (!best || !isUuid(best.questionId) || best.max <= 0) return 0;
    const { data: question } = await supabase
      .from("mission_questions")
      .select("answer_config,question_kind,mission_stages!inner(mission_version_id)")
      .eq("id", best.questionId)
      .eq("question_kind", "sight_words")
      .eq("mission_stages.mission_version_id", missionVersionId)
      .maybeSingle();
    const config = (question?.answer_config ?? {}) as { bonusStars?: unknown; bonusPercent?: unknown };
    const stars = Math.min(3, Math.max(0, Math.floor(Number(config.bonusStars) || 0)));
    const needed = Math.min(100, Math.max(50, Number(config.bonusPercent) || 80));
    return stars > 0 && (best.score / best.max) * 100 >= needed ? stars : 0;
  } catch {
    return 0;
  }
}
