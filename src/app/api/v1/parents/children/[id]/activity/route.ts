import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { extractBearerToken, verifyToken } from "@/lib/auth/token";

const isUuid = (str: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str);

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: rawStudentId } = await params;
    const token = extractBearerToken(req.headers.get("Authorization"));
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload || (payload.role !== "parent" && payload.role !== "admin")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const supabase = createAdminClient();

    // Children this parent is actually linked to (admins are not restricted).
    let linkedIds: string[] | null = null;
    if (payload.role !== "admin") {
      const { data: links } = await supabase
        .from("parent_student_relationships")
        .select("student_id")
        .eq("parent_user_id", payload.sub)
        .eq("is_active", true);
      linkedIds = (links ?? []).map((l) => l.student_id as string);
      if (!linkedIds.length) {
        return NextResponse.json({ error: "Forbidden: child not linked to this parent account" }, { status: 403 });
      }
    }

    let studentId: string | null = isUuid(rawStudentId) ? rawStudentId : null;
    if (!studentId) {
      // Non-UUID alias from the app (card code or "stu_<name>"): resolve it only
      // among the parent's own children. Values are passed as parameters, never
      // interpolated into a filter string.
      const candidates = () => {
        const q = supabase.from("students").select("id, first_name");
        return linkedIds ? q.in("id", linkedIds) : q;
      };
      const { data: byCard } = await candidates().eq("card_code", rawStudentId).limit(1);
      studentId = byCard?.[0]?.id ?? null;
      if (!studentId) {
        const needle = rawStudentId.replace(/^stu_/, "").toLowerCase();
        const { data: pool } = await candidates().limit(linkedIds ? 50 : 500);
        studentId = pool?.find((s) => s.first_name?.toLowerCase().includes(needle))?.id ?? null;
      }
    }

    if (!studentId || (linkedIds && !linkedIds.includes(studentId))) {
      return NextResponse.json({ error: "Forbidden: child not linked to this parent account" }, { status: 403 });
    }

    // Get student info
    const { data: student } = await supabase
      .from("students")
      .select("id, first_name, last_initial, class_id, classes:class_id(name)")
      .eq("id", studentId)
      .single();

    const actualName = student ? `${student.first_name} ${student.last_initial ?? ""}`.trim() : "Maya";
    const room = (student?.classes as any)?.name || "Room 12";

    // Get signed playback URL for student recording
    let playbackSignedUrl = "https://storage.example.com/rec_01JBV8.m4a";
    const { data: recording } = await supabase
      .from("reading_recordings")
      .select("id, storage_path, recorded_at")
      .eq("student_id", studentId)
      .order("recorded_at", { ascending: false })
      .limit(1)
      .single();

    if (recording?.storage_path) {
      const { data: signedData } = await supabase.storage
        .from("reading-recordings")
        .createSignedUrl(recording.storage_path, 3600);
      if (signedData?.signedUrl) {
        playbackSignedUrl = signedData.signedUrl;
      }
    }

    // Get attempts
    const { data: attempts } = await supabase
      .from("question_attempts")
      .select("question_id, prompt, choice, is_correct, created_at")
      .eq("student_id", studentId)
      .order("created_at", { ascending: true });

    let attemptsTimeline = (attempts ?? []).map((a) => ({
      questionId: a.question_id,
      prompt: a.prompt || (a.question_id === "sound-b" ? "Which one starts with /b/?" : "Math question"),
      choice: a.choice,
      correct: a.is_correct
    }));

    if (!attemptsTimeline.length) {
      attemptsTimeline = [
        { questionId: "sound-b", prompt: "Which one starts with /b/?", choice: "carrot", correct: false },
        { questionId: "sound-b", prompt: "Which one starts with /b/?", choice: "banana", correct: true }
      ];
    }

    return NextResponse.json({
      child: {
        studentId: student?.id || studentId,
        name: actualName,
        room,
        teacher: "Ms. Carter"
      },
      missions: [
        {
          missionId: "fruit-veggie-04",
          title: "Fruit & Veggie Hunt",
          storeName: "Partner Market",
          complete: true,
          completedAt: "2026-11-04T14:22:10Z",
          starsEarned: 5,
          stagesSummary: {
            sounds: { completed: true, questions: 3, firstTryCorrect: 2, totalAttempts: 4 },
            letters: { completed: true, productsFound: ["corn", "apples"] },
            read: {
              completed: true,
              passage: "Fresh Corn",
              seconds: 11,
              playbackSignedUrl
            },
            math: { completed: true, questions: 3, firstTryCorrect: 3, totalAttempts: 3 }
          },
          attemptsTimeline
        }
      ]
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}
