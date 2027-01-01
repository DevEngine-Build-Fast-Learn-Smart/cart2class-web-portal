import type { SupabaseClient } from "@supabase/supabase-js";
import { loadActivityResultsFor } from "@/lib/activity-results";
import {
  TeacherStudentsClientView,
  type TeacherClassroom,
  type TeacherStudent,
} from "./teacher-students-client-view";

export async function TeacherStudentManageView({
  supabase,
  teacherUserId,
}: {
  supabase: SupabaseClient;
  teacherUserId?: string;
}) {
  const effectiveUserId =
    teacherUserId || (await supabase.auth.getUser()).data.user?.id || "";

  const { data: teacherLinks } = effectiveUserId
    ? await supabase
        .from("teacher_class_assignments")
        .select("class_id")
        .eq("teacher_user_id", effectiveUserId)
        .eq("is_active", true)
    : { data: [] as { class_id: string }[] };

  const myClassIds = (teacherLinks ?? []).map((t) => t.class_id);

  const [{ data: students }, { data: classes }] = await Promise.all([
    myClassIds.length
      ? supabase
          .from("students")
          .select("id,first_name,last_initial,grade_level,class_id,parent_invite_code,card_code,avatar_url,is_active")
          .in("class_id", myClassIds)
          .order("first_name")
      : Promise.resolve({ data: [] as TeacherStudent[] }),
    myClassIds.length
      ? supabase
          .from("classes")
          .select("id,name,grade_level")
          .in("id", myClassIds)
          .order("grade_level")
      : Promise.resolve({ data: [] as TeacherClassroom[] }),
  ]);

  const activityResults = await loadActivityResultsFor(supabase, {
    studentIds: ((students ?? []) as TeacherStudent[]).map((s) => s.id),
  });

  return (
    <TeacherStudentsClientView
      activityResults={activityResults}
      roster={(students ?? []) as TeacherStudent[]}
      classrooms={(classes ?? []) as TeacherClassroom[]}
    />
  );
}
