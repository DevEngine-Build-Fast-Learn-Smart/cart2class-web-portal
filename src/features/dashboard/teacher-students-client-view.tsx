"use client";

import { useState } from "react";
import { Edit2, Plus, Trash2, UsersRound, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, SubmitButton } from "@/components/ui/button";
import { TableToolbar, TablePagination } from "@/components/ui/table-controls";
import { BulkQrSheetButton, QrExportButton } from "@/components/shared/code-export";
import { ImageUploadField } from "@/components/shared/image-upload-field";
import { EntityAvatar } from "@/components/shared/entity-avatar";
import { deactivateTeacherStudent, saveTeacherStudent } from "./workflow-actions";
import { LearningActivitiesReport } from "@/features/missions/activity-results";
import { EMPTY_ACTIVITY_RESULTS, type ActivityResults } from "@/lib/activity-results";

export type TeacherStudent = {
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

export type TeacherClassroom = {
  id: string;
  name: string;
  grade_level: number;
};

const studentLabel = (student: TeacherStudent) =>
  `${student.first_name} ${student.last_initial ?? ""}`.trim();

const formatGrade = (grade: number) => (grade === 0 ? "Grade K" : `Grade ${grade}`);

function StudentFormFields({
  classes,
  student,
  onCancel,
  onSaved,
}: {
  classes: TeacherClassroom[];
  student?: TeacherStudent;
  onCancel: () => void;
  onSaved: () => void;
}) {
  return (
    <form
      action={async (fd) => {
        await saveTeacherStudent(fd);
        onSaved();
      }}
      className="grid gap-3 sm:grid-cols-2"
    >
      <input type="hidden" name="studentId" value={student?.id ?? ""} />
      <label className="text-xs font-semibold text-slate-700">
        First Name
        <input
          required
          name="firstName"
          defaultValue={student?.first_name ?? ""}
          className="mt-1 block h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-normal"
        />
      </label>
      <label className="text-xs font-semibold text-slate-700">
        Last Name / Initial
        <input
          name="lastInitial"
          maxLength={50}
          defaultValue={student?.last_initial ?? ""}
          placeholder="e.g. S"
          className="mt-1 block h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-normal"
        />
      </label>
      <label className="text-xs font-semibold text-slate-700">
        Class
        <select
          required
          name="classId"
          defaultValue={student?.class_id ?? classes[0]?.id ?? ""}
          className="mt-1 block h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-normal"
        >
          {classes.map((classroom) => (
            <option key={classroom.id} value={classroom.id}>
              {classroom.name}
            </option>
          ))}
        </select>
      </label>
      <label className="text-xs font-semibold text-slate-700">
        Grade
        <select
          name="gradeLevel"
          defaultValue={String(student?.grade_level ?? classes[0]?.grade_level ?? 0)}
          className="mt-1 block h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-normal"
        >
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
      <div className="flex justify-end gap-2 border-t border-slate-200/80 pt-3 sm:col-span-2">
        <Button type="button" variant="secondary" onClick={onCancel} className="h-8 px-3 text-xs">
          Cancel
        </Button>
        <SubmitButton className="h-8 rounded-lg bg-[#0F2440] px-3.5 text-xs font-semibold text-white hover:bg-slate-800">
          {student ? "Save Changes" : "Add Student"}
        </SubmitButton>
      </div>
    </form>
  );
}

export function TeacherStudentsClientView({
  roster,
  classrooms,
  activityResults = EMPTY_ACTIVITY_RESULTS,
}: {
  roster: TeacherStudent[];
  classrooms: TeacherClassroom[];
  activityResults?: ActivityResults;
}) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingStudent, setEditingStudent] = useState<TeacherStudent | null>(null);
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const classNameById = new Map(classrooms.map((c) => [c.id, c.name]));

  const q = search.trim().toLowerCase();
  const filtered = roster.filter((student) => {
    if (classFilter !== "all" && student.class_id !== classFilter) return false;
    if (statusFilter === "active" && !student.is_active) return false;
    if (statusFilter === "inactive" && student.is_active) return false;
    if (!q) return true;
    const className = classNameById.get(student.class_id ?? "") ?? "";
    return (
      studentLabel(student).toLowerCase().includes(q) ||
      className.toLowerCase().includes(q)
    );
  });

  const activeForExport = filtered.filter((s) => s.is_active);
  const selectedClass = classrooms.find((c) => c.id === classFilter);
  const pdfLabel = selectedClass ? `${selectedClass.name} QR Cards` : "Export QR Cards";

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <main className="page-shell space-y-5">
      {/* Compact Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4">
        <div>
          <p className="eyebrow">Teacher portal</p>
          <h1 className="mt-0.5 text-2xl font-black tracking-tight text-navy">Students &amp; QR Cards</h1>
          <p className="mt-0.5 text-sm text-muted">
            Manage class rosters and printable QR login cards.
          </p>
        </div>
        {classrooms.length > 0 && (
          <Button
            onClick={() => setShowAddForm((prev) => !prev)}
            className="h-9 bg-[#0F2440] px-3.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" /> Add Student
          </Button>
        )}
      </div>

      {/* Add Student Form */}
      {showAddForm && classrooms.length > 0 && (
        <div className="rounded-xl border border-blue-200 bg-blue-50/30 p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-200/80 pb-2.5">
            <h2 className="text-sm font-bold text-navy">Add Student</h2>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-white hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <StudentFormFields
            classes={classrooms}
            onCancel={() => setShowAddForm(false)}
            onSaved={() => setShowAddForm(false)}
          />
        </div>
      )}

      {classrooms.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <UsersRound className="mx-auto h-8 w-8 text-slate-300" />
          <h2 className="mt-2.5 text-sm font-bold text-navy">No assigned classes</h2>
          <p className="mt-1 text-xs text-muted">
            An administrator must assign a class before you can manage students.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <TableToolbar
            search={search}
            onSearchChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            searchPlaceholder="Search student or class..."
            hasActiveFilters={Boolean(search || classFilter !== "all" || statusFilter !== "all")}
            onClearFilters={() => {
              setSearch("");
              setClassFilter("all");
              setStatusFilter("all");
              setPage(1);
            }}
            resultCount={filtered.length}
            totalCount={roster.length}
          >
            <select
              value={classFilter}
              onChange={(e) => {
                setClassFilter(e.target.value);
                setPage(1);
              }}
              className="h-8 max-w-[180px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 focus:border-blue-600 focus:outline-none"
            >
              <option value="all">All Classes</option>
              {classrooms.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as "all" | "active" | "inactive");
                setPage(1);
              }}
              className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 focus:border-blue-600 focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            {activeForExport.length > 0 && (
              <BulkQrSheetButton
                type="student"
                label={pdfLabel}
                targets={activeForExport.map((s) => ({
                  id: s.id,
                  label: studentLabel(s),
                  subtitle: `${classNameById.get(s.class_id ?? "") ?? "Class"} · ${formatGrade(s.grade_level)}`,
                }))}
              />
            )}
          </TableToolbar>

          <div className="w-full overflow-x-auto">
            <table className="w-full table-fixed text-left text-[13px]">
              <thead className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="w-[30%] px-4 py-3">Student</th>
                  <th className="w-[24%] px-3 py-3">Class &amp; Grade</th>
                  <th className="w-[14%] px-3 py-3">Status</th>
                  <th className="w-[16%] px-3 py-3">Login QR</th>
                  <th className="w-[16%] px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paged.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-xs text-slate-500">
                      {roster.length === 0
                        ? "No students yet. Click Add Student to enroll a learner."
                        : "No students match your search or filter."}
                    </td>
                  </tr>
                ) : (
                  paged.map((student) => (
                    <tr key={student.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <EntityAvatar
                            src={student.avatar_url}
                            alt={studentLabel(student)}
                            kind="student"
                            size="md"
                            shape="circle"
                          />
                          <span className="truncate font-bold text-[#0F1F38]">
                            {studentLabel(student)}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <span className="block truncate font-semibold text-slate-700">
                          {classNameById.get(student.class_id ?? "") ?? "Unassigned"}
                        </span>
                        <span className="text-xs text-slate-500">{formatGrade(student.grade_level)}</span>
                      </td>
                      <td className="px-3 py-3">
                        <Badge tone={student.is_active ? "green" : "slate"}>
                          {student.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </td>
                      <td className="px-3 py-3">
                        {student.is_active ? (
                          <QrExportButton
                            compact
                            type="student"
                            target={{
                              id: student.id,
                              label: studentLabel(student),
                              subtitle: `${classNameById.get(student.class_id ?? "") ?? "Class"} · ${formatGrade(student.grade_level)}`,
                            }}
                          />
                        ) : (
                          <span className="text-xs text-slate-400">Revoked</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="secondary"
                            onClick={() => setEditingStudent(student)}
                            className="h-7 px-2 text-xs font-semibold"
                          >
                            <Edit2 className="mr-1 h-3 w-3" /> Edit
                          </Button>
                          {student.is_active && (
                            <form action={deactivateTeacherStudent}>
                              <input type="hidden" name="studentId" value={student.id} />
                              <button
                                type="submit"
                                title="Deactivate student"
                                className="rounded-lg p-1.5 text-rose-600 transition hover:bg-rose-50 hover:text-rose-700"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </form>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <TablePagination
            page={safePage}
            pageSize={pageSize}
            totalItems={filtered.length}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </div>
      )}

      {/* Money Matters & Sight Word Market results for the selected class */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        {(() => {
          const inClass = new Set(
            roster.filter((st) => classFilter === "all" || st.class_id === classFilter).map((st) => st.id)
          );
          const scoped: ActivityResults = {
            budget: activityResults.budget.filter((r) => inClass.has(r.studentId)),
            sight: activityResults.sight.filter((r) => inClass.has(r.studentId)),
            words: activityResults.words,
            error: activityResults.error,
          };
          return (
            <LearningActivitiesReport
              data={scoped}
              title={
                classFilter === "all"
                  ? "Learning activities · all my classes"
                  : `Learning activities · ${classNameById.get(classFilter) ?? "class"}`
              }
            />
          );
        })()}
      </section>

      {/* Edit Student Modal */}
      {editingStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border bg-white p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-sm font-bold text-navy">Edit {studentLabel(editingStudent)}</h3>
              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <StudentFormFields
              classes={classrooms}
              student={editingStudent}
              onCancel={() => setEditingStudent(null)}
              onSaved={() => setEditingStudent(null)}
            />
          </div>
        </div>
      )}
    </main>
  );
}
