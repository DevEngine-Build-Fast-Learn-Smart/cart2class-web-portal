import type { SupabaseClient } from "@supabase/supabase-js";
import { Badge } from "@/components/ui/badge";
import { SubmitButton } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { BarcodeExportButton, BulkQrSheetButton, QrExportButton } from "@/components/shared/code-export";
import { ImageUploadField } from "@/components/shared/image-upload-field";
import { EntityAvatar } from "@/components/shared/entity-avatar";
import { deactivateTeacherStudent, saveTeacherStudent } from "./workflow-actions";

type Student = {
  id: string;
  first_name: string;
  last_initial: string | null;
  grade_level: number;
  class_id: string | null;
  parent_invite_code?: string | null;
  card_code?: string | null;
  avatar_url?: string | null;
  is_active: boolean;
};

type Classroom = { id: string; name: string; grade_level: number };
const label = (student: Student) => `${student.first_name} ${student.last_initial ?? ""}`.trim();

function StudentForm({ classes, student }: { classes: Classroom[]; student?: Student }) {
  return (
    <form action={saveTeacherStudent} className="grid gap-3 sm:grid-cols-2">
      <input type="hidden" name="studentId" value={student?.id ?? ""} />
      <label className="text-sm font-bold">
        First name
        <input required name="firstName" defaultValue={student?.first_name ?? ""} className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 font-normal" />
      </label>
      <label className="text-sm font-bold">
        Last name / initial
        <input name="lastInitial" maxLength={50} defaultValue={student?.last_initial ?? ""} className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 font-normal" placeholder="e.g. Smith or S" />
      </label>
      <label className="text-sm font-bold">
        Class
        <select required name="classId" defaultValue={student?.class_id ?? ""} className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 font-normal">
          {classes.map((classroom) => (
            <option key={classroom.id} value={classroom.id}>
              {classroom.name}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm font-bold">
        Grade
        <select name="gradeLevel" defaultValue={String(student?.grade_level ?? classes[0]?.grade_level ?? 0)} className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 font-normal">
          <option value="0">Kindergarten</option>
          <option value="1">Grade 1</option>
          <option value="2">Grade 2</option>
        </select>
      </label>
      <div className="sm:col-span-2">
        <ImageUploadField
          label="Student Photo (Optional)"
          fileInputName="avatarFile"
          urlInputName="avatarUrl"
          initialUrl={student?.avatar_url || null}
          shape="circle"
          helpText="Optional · Max 5MB"
        />
      </div>
      <SubmitButton className="w-fit rounded-lg bg-navy px-3 py-2 text-sm font-bold text-white">
        {student ? "Save student" : "Add student"}
      </SubmitButton>
    </form>
  );
}

export async function TeacherStudentManageView({
  supabase,
  teacherUserId,
}: {
  supabase: SupabaseClient;
  teacherUserId?: string;
}) {
  const effectiveUserId =
    teacherUserId || (await supabase.auth.getUser()).data.user?.id || "";

  const [{ data: teacherLinks }, { data: myMissions }] = await Promise.all([
    effectiveUserId
      ? supabase
          .from("teacher_class_assignments")
          .select("class_id")
          .eq("teacher_user_id", effectiveUserId)
          .eq("is_active", true)
      : Promise.resolve({ data: [] as { class_id: string }[] }),
    effectiveUserId
      ? supabase
          .from("missions")
          .select("id")
          .eq("creator_user_id", effectiveUserId)
      : Promise.resolve({ data: [] as { id: string }[] }),
  ]);

  const myClassIds = (teacherLinks ?? []).map((t) => t.class_id);
  const myMissionIds = (myMissions ?? []).map((m) => m.id);

  const [{ data: students }, { data: classes }, { data: missionProducts }] = await Promise.all([
    myClassIds.length
      ? supabase
          .from("students")
          .select("id,first_name,last_initial,grade_level,class_id,parent_invite_code,card_code,avatar_url,is_active")
          .in("class_id", myClassIds)
          .order("first_name")
      : Promise.resolve({ data: [] as Student[] }),
    myClassIds.length
      ? supabase
          .from("classes")
          .select("id,name,grade_level")
          .in("id", myClassIds)
          .order("grade_level")
      : Promise.resolve({ data: [] as Classroom[] }),
    myMissionIds.length
      ? supabase
          .from("mission_products")
          .select("id,name,barcode")
          .in("mission_id", myMissionIds)
          .not("barcode", "is", null)
          .order("name")
      : Promise.resolve({ data: [] as { id: string; name: string; barcode: string | null }[] })
  ]);

  const roster = (students ?? []) as Student[];
  const classrooms = (classes ?? []) as Classroom[];
  const names = new Map(classrooms.map((classroom) => [classroom.id, classroom.name]));

  return (
    <main className="page-shell">
      <p className="eyebrow">Teacher portal</p>
      <h1 className="mt-1 text-3xl font-extrabold">Students & QR Cards</h1>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">
        Manage rosters for your assigned classes. Each student receives an offline QR card for instant app login.
      </p>

      {classrooms.length ? (
        <>
          <details className="panel mt-7 p-5">
            <summary className="cursor-pointer font-extrabold text-navy">Add a student</summary>
            <div className="mt-5">
              <StudentForm classes={classrooms} />
            </div>
          </details>

          {roster.length ? (
            <>
              <section className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {roster.map((student) => (
                  <article className="panel flex flex-col justify-between p-5 gap-4" key={student.id}>
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <EntityAvatar
                            src={student.avatar_url}
                            alt={label(student)}
                            kind="student"
                            size="md"
                            shape="circle"
                          />
                          <div className="min-w-0">
                            <h2 className="truncate font-extrabold text-base text-ink">{label(student)}</h2>
                            <p className="truncate text-xs text-muted">
                              {names.get(student.class_id ?? "") ?? "Unassigned"} · Grade {student.grade_level}
                            </p>
                          </div>
                        </div>
                        <Badge tone={student.is_active ? "green" : "slate"}>
                          {student.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                    </div>

                    <div className="space-y-2.5 border-t border-slate-100 pt-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {student.is_active ? (
                          <QrExportButton
                            type="student"
                            target={{
                              id: student.id,
                              label: label(student),
                              subtitle: `${names.get(student.class_id ?? "") ?? "Class"} · Grade ${student.grade_level}`
                            }}
                          />
                        ) : (
                          <span className="text-xs text-slate-400">Inactive card</span>
                        )}

                        {student.is_active && (
                          <form action={deactivateTeacherStudent}>
                            <input type="hidden" name="studentId" value={student.id} />
                            <SubmitButton className="h-7 rounded-md border border-rose-200 bg-rose-50 px-2.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100">
                              Deactivate
                            </SubmitButton>
                          </form>
                        )}
                      </div>

                      <details className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2">
                        <summary className="cursor-pointer text-xs font-semibold text-brand">Edit student</summary>
                        <div className="mt-3">
                          <StudentForm classes={classrooms} student={student} />
                        </div>
                      </details>
                    </div>
                  </article>
                ))}
              </section>

              <section className="panel mt-6 p-5">
                <h2 className="font-extrabold">Printable class QR card sheets</h2>
                <p className="mt-1 text-sm text-muted">Only active students in your assigned classes are included.</p>
                <div className="mt-4 flex flex-wrap gap-3">
                  {classrooms.map((classroom) => (
                    <BulkQrSheetButton
                      key={classroom.id}
                      type="student"
                      label={`${classroom.name} student QR cards`}
                      targets={roster
                        .filter((student) => student.class_id === classroom.id && student.is_active)
                        .map((student) => ({
                          id: student.id,
                          label: label(student),
                          subtitle: `${classroom.name} · Grade ${student.grade_level}`
                        }))}
                    />
                  ))}
                </div>
              </section>

              {missionProducts && missionProducts.length > 0 && (
                <section className="panel mt-6 p-5">
                  <h2 className="font-extrabold">Educational Product Barcodes ({missionProducts.length})</h2>
                  <p className="mt-1 text-sm text-muted">
                    Print or preview scannable Code128 barcodes for in-class learning or supermarket field trips.
                  </p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {missionProducts.map((p) => (
                      <BarcodeExportButton
                        key={p.id}
                        value={p.barcode!}
                        label={p.name}
                        subtitle="Mission Product · Code128"
                        symbology="CODE128"
                      />
                    ))}
                  </div>
                </section>
              )}
            </>
          ) : (
            <div className="mt-7">
              <EmptyState title="No students in your classes" description="Use Add a student to create the first authorized learner record." />
            </div>
          )}
        </>
      ) : (
        <div className="mt-7">
          <EmptyState title="No assigned classes" description="An administrator must assign a class before you can manage a roster." />
        </div>
      )}
    </main>
  );
}
