"use client";

import { useState } from "react";
import {
  Plus,
  Trash2,
  Edit2,
  CheckCircle2,
  Copy,
  Check,
  School,
  Building2,
  UsersRound,
  Trophy,
  Link2,
  Unlink,
  Clock,
  MapPin,
  Mail,
  UserCheck,
  GraduationCap,
  QrCode,
  Printer,
  Sparkles,
  Download,
  Phone,
  FileCheck2,
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
  X
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { QrExportButton, BulkQrSheetButton } from "@/components/shared/code-export";
import { ToastAlert, ConfirmDeleteModal } from "@/components/ui/dialog-alert";
import { TableToolbar, TablePagination } from "@/components/ui/table-controls";
import { ImageUploadField } from "@/components/shared/image-upload-field";
import { EntityAvatar } from "@/components/shared/entity-avatar";
import {
  createPortalUser,
  updatePortalUser,
  deletePortalUser,
  createAdminStudent,
  updateAdminStudent,
  deleteAdminStudent,
  createSchool,
  updateSchool,
  deleteSchool,
  createClass,
  updateClass,
  deleteClass,
  createStore,
  updateStore,
  deleteStore,
  rotateStoreCheckinCode,
  linkStudentToParent,
  unlinkStudentFromParent
} from "./admin-actions";

type Row = Record<string, any>;

function GradeLevelSelect({
  name = "gradeLevel",
  defaultValue = 0,
  label = "Grade Level"
}: {
  name?: string;
  defaultValue?: number | string;
  label?: string;
}) {
  const [isCustom, setIsCustom] = useState(
    Number(defaultValue) > 12 || (Number(defaultValue) < 0 && defaultValue !== "")
  );
  const [selectedVal, setSelectedVal] = useState<string>(String(defaultValue ?? 0));
  const [customVal, setCustomVal] = useState<string>(String(defaultValue ?? ""));

  const standardGrades = [
    { value: "0", label: "Kindergarten (Grade 0)" },
    { value: "1", label: "Grade 1" },
    { value: "2", label: "Grade 2" },
    { value: "3", label: "Grade 3" },
    { value: "4", label: "Grade 4" },
    { value: "5", label: "Grade 5" },
    { value: "6", label: "Grade 6" },
    { value: "7", label: "Grade 7" },
    { value: "8", label: "Grade 8" },
    { value: "9", label: "Grade 9" },
    { value: "10", label: "Grade 10" },
    { value: "11", label: "Grade 11" },
    { value: "12", label: "Grade 12" }
  ];

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-navy">{label}</span>
        {!isCustom ? (
          <button
            type="button"
            onClick={() => {
              setIsCustom(true);
              setCustomVal(selectedVal);
            }}
            className="text-[11px] font-bold text-brand hover:underline"
          >
            + Add New Grade
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              setIsCustom(false);
              const num = Number(customVal);
              if (num >= 0 && num <= 12) setSelectedVal(String(num));
              else setSelectedVal("0");
            }}
            className="text-[11px] font-bold text-muted hover:underline"
          >
            ← Select from list
          </button>
        )}
      </div>

      {!isCustom ? (
        <select
          name={name}
          value={selectedVal}
          onChange={(e) => {
            if (e.target.value === "custom") {
              setIsCustom(true);
              setCustomVal("");
            } else {
              setSelectedVal(e.target.value);
            }
          }}
          className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal text-slate-800"
        >
          {standardGrades.map((g) => (
            <option key={g.value} value={g.value}>
              {g.label}
            </option>
          ))}
          <option value="custom" className="font-bold text-brand">
            + Add New Grade Level...
          </option>
        </select>
      ) : (
        <div className="flex items-center gap-2">
          <input
            type="number"
            name={name}
            min={0}
            max={12}
            value={customVal}
            onChange={(e) => setCustomVal(e.target.value)}
            placeholder="Enter grade number (0 to 12)"
            autoFocus
            required
            className="mt-1 block h-10 w-full rounded-lg border-2 border-brand bg-white px-3 text-sm font-normal text-slate-800 focus:outline-hidden"
          />
        </div>
      )}
    </div>
  );
}

export function AdminManagementView({
  slug,
  profiles,
  students,
  schools,
  classes,
  stores,
  rewards
}: {
  slug: string;
  profiles: Row[];
  students: Row[];
  schools: Row[];
  classes: Row[];
  stores: Row[];
  rewards: Row[];
}) {
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [showCreateStudent, setShowCreateStudent] = useState(false);
  const [showCreateSchool, setShowCreateSchool] = useState(false);
  const [showCreateClass, setShowCreateClass] = useState(false);
  const [showCreateStore, setShowCreateStore] = useState(false);

  const [selectedRole, setSelectedRole] = useState<string>("teacher");
  const [selectedTeacherSchoolId, setSelectedTeacherSchoolId] = useState<string>("");
  const [editingUser, setEditingUser] = useState<Row | null>(null);
  const [editingStudent, setEditingStudent] = useState<Row | null>(null);
  const [editingSchool, setEditingSchool] = useState<Row | null>(null);
  const [editingClass, setEditingClass] = useState<Row | null>(null);
  const [editingStore, setEditingStore] = useState<Row | null>(null);
  const [linkingStudent, setLinkingStudent] = useState<Row | null>(null);

  // Dedicated Student QR Card Preview Modal state
  const [previewCardStudent, setPreviewCardStudent] = useState<Row | null>(null);

  // Delete Confirmation Modal state
  const [deleteConfirmation, setDeleteConfirmation] = useState<{
    isOpen: boolean;
    title: string;
    targetLabel: string;
    message?: string;
    onConfirm: () => Promise<void>;
  }>({
    isOpen: false,
    title: "",
    targetLabel: "",
    onConfirm: async () => {}
  });

  // Toast Notification state
  const [toast, setToast] = useState<{ type: "success" | "error" | "info"; title?: string; message: string } | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Table search, filter, and pagination state
  const [schoolSearch, setSchoolSearch] = useState("");
  const [schoolStatusFilter, setSchoolStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [schoolPage, setSchoolPage] = useState(1);
  const [schoolPageSize, setSchoolPageSize] = useState(10);

  const [classSearch, setClassSearch] = useState("");
  const [classSchoolFilter, setClassSchoolFilter] = useState("all");
  const [classGradeFilter, setClassGradeFilter] = useState("all");
  const [classPage, setClassPage] = useState(1);
  const [classPageSize, setClassPageSize] = useState(10);

  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState("all");
  const [userStatusFilter, setUserStatusFilter] = useState("all");
  const [userPage, setUserPage] = useState(1);
  const [userPageSize, setUserPageSize] = useState(10);

  const [studentSearch, setStudentSearch] = useState("");
  const [studentClassFilter, setStudentClassFilter] = useState("all");
  const [studentLinkFilter, setStudentLinkFilter] = useState<"all" | "linked" | "unlinked">("all");
  const [studentPage, setStudentPage] = useState(1);
  const [studentPageSize, setStudentPageSize] = useState(10);

  const [storeSearch, setStoreSearch] = useState("");
  const [storeStatusFilter, setStoreStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [storeSchoolFilter, setStoreSchoolFilter] = useState("all");
  const [storePage, setStorePage] = useState(1);
  const [storePageSize, setStorePageSize] = useState(10);
  const [selectedPosterStoreId, setSelectedPosterStoreId] = useState<string>("");

  const parentProfiles = profiles.filter((p) => p.role === "parent");
  const teacherClassOptions = selectedTeacherSchoolId
    ? classes.filter((classroom) => classroom.school_id === selectedTeacherSchoolId)
    : classes;

  const showToast = (message: string, type: "success" | "error" = "success", title?: string) => {
    setToast({ type, message, title });
    setTimeout(() => setToast(null), 4500);
  };

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    showToast(`Copied code to clipboard: ${code}`, "success", "Code Copied");
    setTimeout(() => setCopiedCode(null), 2000);
  };

  /* ========================================================================= */
  /* TAB: USERS                                                                */
  /* ========================================================================= */
  if (slug === "users") {
    const totalUsers = profiles.length;
    const teacherCount = profiles.filter((p) => p.role === "teacher").length;
    const parentCount = profiles.filter((p) => p.role === "parent").length;
    const adminAndStoreCount = profiles.filter((p) => p.role === "admin" || p.role === "store").length;

    const uq = userSearch.trim().toLowerCase();
    const filteredUsers = profiles.filter((p) => {
      if (userRoleFilter !== "all" && p.role !== userRoleFilter) return false;
      if (userStatusFilter !== "all" && p.account_status !== userStatusFilter) return false;
      if (!uq) return true;
      return (
        String(p.display_name ?? "").toLowerCase().includes(uq) ||
        String(p.role ?? "").toLowerCase().includes(uq) ||
        String(p.assignment_label ?? "").toLowerCase().includes(uq)
      );
    });
    const userTotalPages = Math.max(1, Math.ceil(filteredUsers.length / userPageSize));
    const safeUserPage = Math.min(userPage, userTotalPages);
    const pagedUsers = filteredUsers.slice(
      (safeUserPage - 1) * userPageSize,
      safeUserPage * userPageSize
    );

    return (
      <main className="page-shell space-y-5">
        {toast && <ToastAlert type={toast.type} title={toast.title} message={toast.message} onClose={() => setToast(null)} />}

        <ConfirmDeleteModal
          isOpen={deleteConfirmation.isOpen}
          title={deleteConfirmation.title}
          targetLabel={deleteConfirmation.targetLabel}
          message={deleteConfirmation.message}
          onConfirm={async () => {
            await deleteConfirmation.onConfirm();
            setDeleteConfirmation((prev) => ({ ...prev, isOpen: false }));
          }}
          onCancel={() => setDeleteConfirmation((prev) => ({ ...prev, isOpen: false }))}
        />

        {/* Header & Primary Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4">
          <div>
            <p className="eyebrow">A.L.M.A. administrator</p>
            <h1 className="mt-0.5 text-2xl font-black text-navy tracking-tight">User Management</h1>
            <p className="mt-0.5 text-sm text-muted">
              Configure authorized staff, partner store, and parent/guardian portal credentials.
            </p>
          </div>
          <Button onClick={() => setShowCreateUser(!showCreateUser)} className="h-9 bg-navy px-3.5 text-xs font-semibold text-white">
            <Plus className="mr-1.5 h-3.5 w-3.5" /> Add User Account
          </Button>
        </div>

        {/* Summary Metric Cards */}
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Accounts</span>
              <UsersRound className="h-4 w-4 text-brand" />
            </div>
            <p className="mt-2 text-2xl font-black text-navy">{totalUsers}</p>
            <p className="mt-0.5 text-xs text-slate-500">All portal accounts</p>
          </div>
          <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Teachers</span>
              <UserCheck className="h-4 w-4 text-blue-600" />
            </div>
            <p className="mt-2 text-2xl font-black text-navy">{teacherCount}</p>
            <p className="mt-0.5 text-xs text-slate-500">Classroom educators</p>
          </div>
          <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Parents &amp; Guardians</span>
              <Link2 className="h-4 w-4 text-teal-600" />
            </div>
            <p className="mt-2 text-2xl font-black text-navy">{parentCount}</p>
            <p className="mt-0.5 text-xs text-slate-500">Family portal accounts</p>
          </div>
          <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Admins &amp; Stores</span>
              <ShieldCheck className="h-4 w-4 text-purple-600" />
            </div>
            <p className="mt-2 text-2xl font-black text-navy">{adminAndStoreCount}</p>
            <p className="mt-0.5 text-xs text-slate-500">Organization &amp; retail staff</p>
          </div>
        </div>

        {/* Create User Form */}
        {showCreateUser && (
          <form
            action={async (fd) => {
              const res = await createPortalUser(fd);
              if (res && "error" in res && res.error) showToast(res.error, "error", "Account Creation Failed");
              else {
                setShowCreateUser(false);
                showToast("User account created successfully! Credentials ready for sign-in.", "success", "Account Created");
              }
            }}
            className="panel p-6 border-2 border-brand/30 bg-blue-50/20 space-y-4"
          >
            <div>
              <h3 className="text-lg font-black text-navy">Create New Authorized Account</h3>
              <p className="text-xs text-muted">Credentials will allow the user to sign in to their respective portal.</p>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <label className="text-xs font-bold">
                Email Address
                <input required type="email" name="email" placeholder="user@example.com" className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal" />
              </label>
              <label className="text-xs font-bold">
                Initial Password
                <input required type="text" name="password" defaultValue="12345678" className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal" />
              </label>
              <label className="text-xs font-bold">
                Full Display Name
                <input required type="text" name="displayName" placeholder="e.g. Jane Doe" className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal" />
              </label>
              <label className="text-xs font-bold">
                Assigned Role
                <select
                  name="role"
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                  className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal"
                >
                  <option value="parent">Parent</option>
                  <option value="teacher">Teacher</option>
                  <option value="store">Partner Store</option>
                  <option value="admin">A.L.M.A. Administrator</option>
                </select>
              </label>

              {selectedRole === "teacher" && (
                <>
                  <label className="text-xs font-bold">
                    Partner School
                    <select
                      required
                      name="schoolId"
                      value={selectedTeacherSchoolId}
                      onChange={(event) => setSelectedTeacherSchoolId(event.target.value)}
                      className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal"
                    >
                      <option value="">Select school...</option>
                      {schools.filter((school) => school.is_active).map((school) => (
                        <option key={school.id} value={school.id}>{school.name}</option>
                      ))}
                    </select>
                  </label>
                  <label className="text-xs font-bold">
                    Classroom Assignment
                    {(() => {
                      const activeTeacherClasses = teacherClassOptions.filter((classroom) => classroom.is_active);
                      const hasSchool = Boolean(selectedTeacherSchoolId);
                      const emptyForSchool = hasSchool && activeTeacherClasses.length === 0;
                      return (
                        <>
                          <select
                            required
                            name="classId"
                            disabled={!hasSchool || emptyForSchool}
                            className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal disabled:bg-slate-50 disabled:text-slate-500"
                          >
                            <option value="">
                              {!hasSchool
                                ? "Select a school first..."
                                : emptyForSchool
                                  ? "No classroom found for this school"
                                  : "Select classroom..."}
                            </option>
                            {activeTeacherClasses.map((classroom) => (
                              <option key={classroom.id} value={classroom.id}>
                                {classroom.name} (Grade {classroom.grade_level})
                              </option>
                            ))}
                          </select>
                          {emptyForSchool && (
                            <span className="mt-1 block text-[11px] font-medium text-amber-700">
                              No classrooms found for this school. Create a classroom under Classes first.
                            </span>
                          )}
                        </>
                      );
                    })()}
                  </label>
                </>
              )}

              {selectedRole === "store" && (
                <label className="text-xs font-bold">
                  Associated Store Branch
                  <select name="storeId" className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal">
                    <option value="">Select store...</option>
                    {stores.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </label>
              )}

              {selectedRole === "parent" && (
                <label className="text-xs font-bold">
                  Initial Child Link (Optional)
                  <select name="studentId" className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal">
                    <option value="">Select child...</option>
                    {students.map((st) => (
                      <option key={st.id} value={st.id}>{st.first_name} {st.last_initial ?? ""} ({st.class_name})</option>
                    ))}
                  </select>
                </label>
              )}

              <div className="md:col-span-2 lg:col-span-3">
                <ImageUploadField
                  label="Profile Picture (Optional)"
                  fileInputName="avatarFile"
                  urlInputName="avatarUrl"
                  helpText="Optional · Max 5MB (Upload file or paste web image link)"
                />
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="submit" className="bg-navy text-white font-bold h-9 px-4 text-xs">Create Account</Button>
              <Button type="button" variant="secondary" onClick={() => setShowCreateUser(false)} className="h-9 px-4 text-xs font-bold">Cancel</Button>
            </div>
          </form>
        )}

        {/* Portal Users Table */}
        <section>
          <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
            <TableToolbar
              search={userSearch}
              onSearchChange={(val) => {
                setUserSearch(val);
                setUserPage(1);
              }}
              searchPlaceholder="Search name, role, or assignment..."
              hasActiveFilters={Boolean(userSearch || userRoleFilter !== "all" || userStatusFilter !== "all")}
              onClearFilters={() => {
                setUserSearch("");
                setUserRoleFilter("all");
                setUserStatusFilter("all");
                setUserPage(1);
              }}
              resultCount={filteredUsers.length}
              totalCount={profiles.length}
            >
              <select
                value={userRoleFilter}
                onChange={(e) => {
                  setUserRoleFilter(e.target.value);
                  setUserPage(1);
                }}
                className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 focus:border-blue-600 focus:outline-none"
              >
                <option value="all">All Roles</option>
                <option value="admin">Admin</option>
                <option value="teacher">Teacher</option>
                <option value="parent">Parent</option>
                <option value="store">Store</option>
              </select>
              <select
                value={userStatusFilter}
                onChange={(e) => {
                  setUserStatusFilter(e.target.value);
                  setUserPage(1);
                }}
                className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 focus:border-blue-600 focus:outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="disabled">Disabled</option>
              </select>
            </TableToolbar>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13.5px]">
                <thead className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Account Name</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Assignment</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pagedUsers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-xs text-slate-500">
                        No user accounts match your search or filter.
                      </td>
                    </tr>
                  ) : (
                    pagedUsers.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-bold text-[#0F1F38]">
                          <div className="flex items-center gap-3">
                            <EntityAvatar src={p.avatar_url} alt={p.display_name} kind="user" size="md" shape="rounded" />
                            <span>{p.display_name}</span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <Badge tone={p.role === "admin" ? "purple" : p.role === "teacher" ? "blue" : p.role === "store" ? "amber" : "teal"}>
                            {p.role}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-xs font-medium text-slate-500">
                          {p.assignment_label}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <Badge tone={p.account_status === "active" ? "green" : "slate"}>
                            {p.account_status}
                          </Badge>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right space-x-1">
                          <Button variant="secondary" onClick={() => setEditingUser(p)} className="h-7 px-2.5 text-xs font-semibold">
                            <Edit2 className="h-3 w-3 mr-1" /> Edit
                          </Button>
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteConfirmation({
                                isOpen: true,
                                title: "Deactivate User Account",
                                targetLabel: p.display_name,
                                message: `Are you sure you want to deactivate the account for ${p.display_name}? This will revoke their portal sign-in credentials immediately.`,
                                onConfirm: async () => {
                                  const fd = new FormData();
                                  fd.append("userId", p.id);
                                  await deletePortalUser(fd);
                                  showToast(`Deactivated account for ${p.display_name}`, "success", "Account Deactivated");
                                }
                              });
                            }}
                            className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 hover:text-rose-700 transition"
                            title="Deactivate Account"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <TablePagination
              page={safeUserPage}
              pageSize={userPageSize}
              totalItems={filteredUsers.length}
              onPageChange={setUserPage}
              onPageSizeChange={setUserPageSize}
            />
          </div>
        </section>

        {/* Edit User Account Modal */}
        {editingUser && (
          <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-navy/70 p-4 sm:p-6 backdrop-blur-sm overflow-y-auto">
            <div className="w-full max-w-md max-h-[90vh] overflow-y-auto my-auto rounded-2xl bg-white p-6 shadow-2xl border space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="text-lg font-black text-navy">Edit Account: {editingUser.display_name}</h3>
                <button onClick={() => setEditingUser(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <form
                action={async (fd) => {
                  const res = await updatePortalUser(fd);
                  if ("error" in res && res.error) showToast(res.error, "error", "Update Failed");
                  else {
                    setEditingUser(null);
                    showToast(`Updated account for ${editingUser.display_name}`, "success", "Account Updated");
                  }
                }}
                className="space-y-4 text-xs font-bold"
              >
                <input type="hidden" name="userId" value={editingUser.id} />
                <input type="hidden" name="role" value={editingUser.role} />
                <label className="block">
                  Display Name
                  <input
                    required
                    type="text"
                    name="displayName"
                    defaultValue={editingUser.display_name}
                    className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal"
                  />
                </label>
                <label className="block">
                  Account Status
                  <select
                    name="accountStatus"
                    defaultValue={editingUser.account_status || "active"}
                    className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal"
                  >
                    <option value="active">Active</option>
                    <option value="disabled">Disabled</option>
                  </select>
                </label>
                {editingUser.role === "teacher" && (
                  <>
                    <label className="block">
                      Partner School
                      <select required name="schoolId" defaultValue={editingUser.assigned_school_id || ""} className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal">
                        <option value="">Select school...</option>
                        {schools.filter((school) => school.is_active).map((school) => (
                          <option key={school.id} value={school.id}>{school.name}</option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      Classroom assignment
                      <select
                        required
                        name="classId"
                        defaultValue={editingUser.assigned_class_id || ""}
                        disabled={classes.filter((classroom) => classroom.is_active).length === 0}
                        className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal disabled:bg-slate-50 disabled:text-slate-500"
                      >
                        <option value="">
                          {classes.filter((classroom) => classroom.is_active).length === 0
                            ? "No classroom found"
                            : "Select classroom..."}
                        </option>
                        {classes.filter((classroom) => classroom.is_active).map((classroom) => (
                          <option key={classroom.id} value={classroom.id}>{classroom.school_name} · {classroom.name}</option>
                        ))}
                      </select>
                    </label>
                    <p className="-mt-2 text-[11px] font-normal text-muted">The classroom must belong to the selected school.</p>
                  </>
                )}
                {editingUser.role === "store" && (
                  <label className="block">
                    Store branch
                    <select required name="storeId" defaultValue={editingUser.assigned_store_id || ""} className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal">
                      <option value="">Select store branch...</option>
                      {stores.filter((store) => store.is_active).map((store) => (
                        <option key={store.id} value={store.id}>{store.name}</option>
                      ))}
                    </select>
                  </label>
                )}
                {editingUser.role === "parent" && (
                  <p className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-[11px] font-normal text-blue-900">Manage this account&apos;s child links from the Students section in the sidebar.</p>
                )}
                <label className="block">
                  Set New Password (optional)
                  <input
                    type="password"
                    name="newPassword"
                    placeholder="Leave blank to keep unchanged"
                    className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal"
                  />
                </label>
                <ImageUploadField
                  label="Profile Picture"
                  fileInputName="avatarFile"
                  urlInputName="avatarUrl"
                  initialUrl={editingUser.avatar_url || null}
                  shape="circle"
                  helpText="Optional · Max 5MB (Upload file or paste web image link)"
                />
                <div className="flex justify-end gap-2 pt-2 border-t">
                  <Button type="button" variant="secondary" onClick={() => setEditingUser(null)} className="h-9 px-4 text-xs font-bold">
                    Cancel
                  </Button>
                  <Button type="submit" className="h-9 px-4 text-xs font-bold bg-navy text-white hover:bg-slate-800">
                    Save Changes
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    );
  }

  /* ========================================================================= */
  /* TAB: STUDENTS                                                             */
  /* ========================================================================= */
  if (slug === "students") {
    const enrolledStudents = students.filter((s) => s.is_active).length;
    const linkedStudents = students.filter((s) => s.linked_parent_id).length;
    const unlinkedStudents = Math.max(enrolledStudents - linkedStudents, 0);
    const linkagePct = enrolledStudents > 0 ? Math.round((linkedStudents / enrolledStudents) * 100) : 0;
    const activeClassrooms = classes.filter((c) => c.is_active).length;

    const stq = studentSearch.trim().toLowerCase();
    const filteredStudents = students.filter((st) => {
      if (studentClassFilter !== "all" && st.class_id !== studentClassFilter) return false;
      const isLinked = (st.linked_parents ?? []).length > 0;
      if (studentLinkFilter === "linked" && !isLinked) return false;
      if (studentLinkFilter === "unlinked" && isLinked) return false;
      if (!stq) return true;
      const parentNames = (st.linked_parents ?? [])
        .map((p: { parentName: string }) => p.parentName)
        .join(" ")
        .toLowerCase();
      return (
        `${st.first_name ?? ""} ${st.last_initial ?? ""}`.toLowerCase().includes(stq) ||
        String(st.class_name ?? "").toLowerCase().includes(stq) ||
        String(st.parent_invite_code ?? "").toLowerCase().includes(stq) ||
        parentNames.includes(stq)
      );
    });
    const studentTotalPages = Math.max(1, Math.ceil(filteredStudents.length / studentPageSize));
    const safeStudentPage = Math.min(studentPage, studentTotalPages);
    const pagedStudents = filteredStudents.slice(
      (safeStudentPage - 1) * studentPageSize,
      safeStudentPage * studentPageSize
    );

    return (
      <main className="page-shell space-y-5">
        {toast && <ToastAlert type={toast.type} title={toast.title} message={toast.message} onClose={() => setToast(null)} />}

        <ConfirmDeleteModal
          isOpen={deleteConfirmation.isOpen}
          title={deleteConfirmation.title}
          targetLabel={deleteConfirmation.targetLabel}
          message={deleteConfirmation.message}
          onConfirm={async () => {
            await deleteConfirmation.onConfirm();
            setDeleteConfirmation((prev) => ({ ...prev, isOpen: false }));
          }}
          onCancel={() => setDeleteConfirmation((prev) => ({ ...prev, isOpen: false }))}
        />

        {/* Header & Primary Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4">
          <div>
            <p className="eyebrow">A.L.M.A. administrator</p>
            <h1 className="mt-0.5 text-2xl font-black text-navy tracking-tight">Student Management</h1>
            <p className="mt-0.5 text-sm text-muted">
              Enroll learners, issue physical QR login cards, and manage parent/guardian links.
            </p>
          </div>
          <Button onClick={() => setShowCreateStudent(!showCreateStudent)} className="h-9 bg-navy px-3.5 text-xs font-semibold text-white">
            <Plus className="mr-1.5 h-3.5 w-3.5" /> Enroll Student
          </Button>
        </div>

        {/* Summary Metric Cards */}
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Enrolled Learners</span>
              <GraduationCap className="h-4 w-4 text-blue-600" />
            </div>
            <p className="mt-2 text-2xl font-black text-navy">{enrolledStudents}</p>
            <p className="mt-0.5 text-xs text-slate-500">Physical QR cards issued</p>
          </div>
          <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Family Linkage</span>
              <Link2 className="h-4 w-4 text-purple-600" />
            </div>
            <p className="mt-2 text-2xl font-black text-navy">{linkagePct}%</p>
            <p className="mt-0.5 text-xs text-slate-500">{linkedStudents} of {enrolledStudents} linked to parents</p>
          </div>
          <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Active Classrooms</span>
              <School className="h-4 w-4 text-teal-600" />
            </div>
            <p className="mt-2 text-2xl font-black text-navy">{activeClassrooms}</p>
            <p className="mt-0.5 text-xs text-slate-500">
              Across {schools.length} {schools.length === 1 ? "school" : "schools"}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Unlinked Learners</span>
              <Unlink className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-2 text-2xl font-black text-navy">{unlinkedStudents}</p>
            <p className="mt-0.5 text-xs text-slate-500">Awaiting guardian link</p>
          </div>
        </div>

        {/* Enroll Student Form */}
        {showCreateStudent && (
          <form
            action={async (fd) => {
              const res = await createAdminStudent(fd);
              if (res && "error" in res && res.error) showToast(res.error, "error", "Enrollment Failed");
              else {
                setShowCreateStudent(false);
                showToast("Learner enrolled successfully with QR Card and Parent Invite Code!", "success", "Student Enrolled");
              }
            }}
            className="panel p-6 border-2 border-brand/30 bg-blue-50/20 space-y-4"
          >
            <div>
              <h3 className="text-lg font-black text-navy">Enroll New Learner</h3>
              <p className="text-xs text-muted">
                Enrolling automatically generates a scannable student QR card (for zero-typing mobile login) and a parent invite code.
              </p>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <label className="text-xs font-bold">
                First Name
                <input required type="text" name="firstName" placeholder="e.g. Maya" className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal" />
              </label>
              <label className="text-xs font-bold">
                Last Initial
                <input maxLength={2} name="lastInitial" placeholder="e.g. C" className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal uppercase" />
              </label>
              <GradeLevelSelect name="gradeLevel" defaultValue="0" />
              <label className="text-xs font-bold">
                Classroom
                <select
                  required
                  name="classId"
                  disabled={classes.length === 0}
                  className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal disabled:bg-slate-50 disabled:text-slate-500"
                >
                  <option value="">
                    {classes.length === 0 ? "No classroom found" : "Select classroom..."}
                  </option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                {classes.length === 0 && (
                  <span className="mt-1 block text-[11px] font-medium text-amber-700">
                    No classrooms found yet. Add a school and classroom first.
                  </span>
                )}
              </label>
              <label className="text-xs font-bold">
                Parent / Guardian <span className="font-normal text-muted">(optional)</span>
                <select name="parentUserId" className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal">
                  <option value="">Link later</option>
                  {parentProfiles.filter((parent) => parent.account_status === "active").map((parent) => (
                    <option key={parent.id} value={parent.id}>{parent.display_name}</option>
                  ))}
                </select>
              </label>

              <div className="md:col-span-2 lg:col-span-4">
                <ImageUploadField
                  label="Learner Profile Photo (Optional)"
                  fileInputName="avatarFile"
                  urlInputName="avatarUrl"
                  shape="circle"
                  helpText="Optional · Max 5MB (Upload file or paste web image link)"
                />
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="submit" className="bg-navy text-white font-bold h-9 px-4 text-xs">Enroll Student</Button>
              <Button type="button" variant="secondary" onClick={() => setShowCreateStudent(false)} className="h-9 px-4 text-xs font-bold">Cancel</Button>
            </div>
          </form>
        )}

        {/* Student QR Login Card Preview Modal */}
        {previewCardStudent && (
          <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-black/60 backdrop-blur-sm p-4 sm:p-6 overflow-y-auto animate-in fade-in duration-200">
            <div className="w-full max-w-md max-h-[90vh] overflow-y-auto my-auto panel bg-white p-6 shadow-2xl border-2 border-brand/30 space-y-5">
              <div className="flex items-center justify-between border-b pb-3">
                <div className="flex items-center gap-2">
                  <QrCode className="h-5 w-5 text-brand" />
                  <h3 className="text-lg font-black text-navy">Student Login QR Card</h3>
                </div>
                <button
                  onClick={() => setPreviewCardStudent(null)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-ink"
                >
                  ✕
                </button>
              </div>

              {/* Physical Card Mockup */}
              <div className="rounded-2xl border-2 border-slate-200 bg-gradient-to-b from-blue-50/70 via-white to-slate-50 p-6 text-center shadow-md space-y-4">
                <div className="flex items-center justify-between border-b border-blue-100 pb-2">
                  <span className="text-[11px] font-black uppercase tracking-wider text-brand">Cart2Class Student Card</span>
                  <Badge tone="blue">Grade {previewCardStudent.grade_level === 0 ? "K" : previewCardStudent.grade_level}</Badge>
                </div>

                <div>
                  <h4 className="text-2xl font-black text-navy">
                    {previewCardStudent.first_name} {previewCardStudent.last_initial ?? ""}
                  </h4>
                  <p className="text-xs text-muted font-bold mt-0.5">
                    {previewCardStudent.class_name || "Kindergarten A"} · Room 12
                  </p>
                </div>

                {/* Scannable QR Code */}
                <div className="py-2 flex justify-center">
                  <QrExportButton
                    bare={true}
                    size={168}
                    compact={false}
                    autoIssue={true}
                    type="student"
                    target={{
                      id: previewCardStudent.id,
                      label: `${previewCardStudent.first_name} ${previewCardStudent.last_initial ?? ""}`.trim(),
                      subtitle: `${previewCardStudent.class_name || "Class"} · Grade ${previewCardStudent.grade_level}`
                    }}
                  />
                </div>

                <div className="rounded-xl bg-blue-50/80 p-3.5 text-xs text-blue-900 border border-blue-200 shadow-xs">
                  <p className="font-extrabold flex items-center justify-center gap-1.5 text-[13px]">
                    <Sparkles className="h-4 w-4 text-brand shrink-0" /> Zero-Typing Student Login
                  </p>
                  <p className="mt-1 text-[11px] text-blue-800 leading-relaxed text-center">
                    The student points their mobile tablet or phone camera at this QR code to sign in instantly.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between border-t pt-3">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => handleCopy(previewCardStudent.card_code || previewCardStudent.id)}
                  className="text-xs h-9 px-3 font-bold text-navy hover:bg-blue-50 border shadow-xs inline-flex items-center"
                >
                  <Copy className="h-3.5 w-3.5 mr-1.5" /> Copy Token
                </Button>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    onClick={() => window.print()}
                    className="bg-navy text-white text-xs font-bold h-9 px-4 hover:bg-navy/90 inline-flex items-center"
                  >
                    <Printer className="h-3.5 w-3.5 mr-1.5" /> Print Card
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setPreviewCardStudent(null)}
                    className="text-xs h-9 px-3 font-bold text-slate-700 hover:bg-slate-100 border shadow-xs"
                  >
                    Done
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Student Records Table */}
        <section>
          <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
            <TableToolbar
              search={studentSearch}
              onSearchChange={(val) => {
                setStudentSearch(val);
                setStudentPage(1);
              }}
              searchPlaceholder="Search student, class, invite code, parent..."
              hasActiveFilters={Boolean(studentSearch || studentClassFilter !== "all" || studentLinkFilter !== "all")}
              onClearFilters={() => {
                setStudentSearch("");
                setStudentClassFilter("all");
                setStudentLinkFilter("all");
                setStudentPage(1);
              }}
              resultCount={filteredStudents.length}
              totalCount={students.length}
            >
              <select
                value={studentClassFilter}
                onChange={(e) => {
                  setStudentClassFilter(e.target.value);
                  setStudentPage(1);
                }}
                className="h-8 max-w-[190px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 focus:border-blue-600 focus:outline-none"
              >
                <option value="all">All Classrooms</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <select
                value={studentLinkFilter}
                onChange={(e) => {
                  setStudentLinkFilter(e.target.value as "all" | "linked" | "unlinked");
                  setStudentPage(1);
                }}
                className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 focus:border-blue-600 focus:outline-none"
              >
                <option value="all">All Parents</option>
                <option value="linked">Linked Only</option>
                <option value="unlinked">Unlinked Only</option>
              </select>
              {filteredStudents.length > 0 && (() => {
                const selectedClass = classes.find((c) => c.id === studentClassFilter);
                const pdfLabel = selectedClass
                  ? `${selectedClass.name} QR Cards`
                  : "Export QR Cards";
                return (
                  <BulkQrSheetButton
                    type="student"
                    label={pdfLabel}
                    targets={filteredStudents.map((st) => ({
                      id: st.id,
                      label: `${st.first_name} ${st.last_initial ?? ""}`.trim(),
                      subtitle: `${st.class_name || "Class"} · Grade ${st.grade_level === 0 ? "K" : st.grade_level}`
                    }))}
                  />
                );
              })()}
            </TableToolbar>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13.5px]">
                <thead className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Classroom</th>
                    <th className="px-4 py-3">Parent Invite Code</th>
                    <th className="px-4 py-3">Linked Parent</th>
                    <th className="px-4 py-3">Student Login QR</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pagedStudents.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-xs text-slate-500">
                        No students match your search or filter.
                      </td>
                    </tr>
                  ) : (
                    pagedStudents.map((st) => (
                      <tr key={st.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <EntityAvatar src={st.avatar_url} alt={`${st.first_name} ${st.last_initial ?? ""}`} kind="student" size="md" shape="rounded" />
                            <div>
                              <span className="block font-bold text-[#0F1F38]">{st.first_name} {st.last_initial ?? ""}</span>
                              <span className="text-[11px] text-slate-400 font-mono">{st.id.slice(0, 8)}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="block font-semibold text-[#0F1F38]">{st.class_name || "Unassigned"}</span>
                          <span className="text-xs text-slate-500">Grade {st.grade_level === 0 ? "K" : st.grade_level}</span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          {st.parent_invite_code ? (
                            <div className="flex items-center gap-1.5">
                              <code className="rounded border bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-brand">
                                {st.parent_invite_code}
                              </code>
                              <button
                                onClick={() => handleCopy(st.parent_invite_code)}
                                className="p-1 text-slate-400 hover:text-brand"
                                title="Copy invite code"
                              >
                                {copiedCode === st.parent_invite_code ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {(st.linked_parents ?? []).length ? (
                            <div className="flex flex-wrap items-center gap-1.5">
                              {st.linked_parents.map((parent: { parentId: string; parentName: string }) => (
                                <span key={parent.parentId} className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800">
                                  <Link2 className="h-3 w-3 text-teal-600" /> {parent.parentName}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setDeleteConfirmation({
                                        isOpen: true,
                                        title: "Unlink Parent Guardian",
                                        targetLabel: `${parent.parentName} from ${st.first_name}`,
                                        message: `Are you sure you want to unlink ${parent.parentName} from ${st.first_name}? They will no longer have access to this learner's recordings.`,
                                        onConfirm: async () => {
                                          const fd = new FormData();
                                          fd.append("studentId", st.id);
                                          fd.append("parentUserId", parent.parentId);
                                          const result = await unlinkStudentFromParent(fd);
                                          showToast(result?.error || "Parent unlinked from learner.", result?.error ? "error" : "success", result?.error ? "Update Failed" : "Guardian Unlinked");
                                        }
                                      });
                                    }}
                                    title={`Unlink ${parent.parentName}`}
                                    className="ml-0.5 text-teal-700 hover:text-rose-700"
                                  >
                                    <Unlink className="h-3 w-3" />
                                  </button>
                                </span>
                              ))}
                              <button onClick={() => setLinkingStudent(st)} className="text-xs font-semibold text-brand hover:underline">
                                + Add
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setLinkingStudent(st)}
                              className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-brand transition hover:bg-blue-100"
                            >
                              <Plus className="h-3 w-3" /> Link Parent
                            </button>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <Button
                            variant="secondary"
                            onClick={() => setPreviewCardStudent(st)}
                            className="h-7 px-2.5 text-xs font-semibold inline-flex items-center gap-1.5 bg-blue-50/80 hover:bg-blue-100 text-brand border-blue-200"
                          >
                            <QrCode className="h-3.5 w-3.5 text-brand" /> View Card
                          </Button>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right space-x-1">
                          <Button variant="secondary" onClick={() => setEditingStudent(st)} className="h-7 px-2.5 text-xs font-semibold">
                            <Edit2 className="h-3 w-3 mr-1" /> Edit
                          </Button>
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteConfirmation({
                                isOpen: true,
                                title: "Deactivate Student",
                                targetLabel: `${st.first_name} ${st.last_initial ?? ""}`,
                                message: `Are you sure you want to deactivate learner ${st.first_name}? Their student QR card login credential will be revoked.`,
                                onConfirm: async () => {
                                  const fd = new FormData();
                                  fd.append("studentId", st.id);
                                  await deleteAdminStudent(fd);
                                  showToast(`Deactivated student ${st.first_name}`, "success", "Student Deactivated");
                                }
                              });
                            }}
                            className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 hover:text-rose-700 transition"
                            title="Deactivate Student"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <TablePagination
              page={safeStudentPage}
              pageSize={studentPageSize}
              totalItems={filteredStudents.length}
              onPageChange={setStudentPage}
              onPageSizeChange={setStudentPageSize}
            />
          </div>
        </section>

        {/* Parent / guardian relationship modal */}
        {linkingStudent && (
          <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-navy/70 p-4 backdrop-blur-sm sm:items-center sm:p-6">
            <div className="my-auto w-full max-w-md rounded-2xl border bg-white p-6 shadow-2xl">
              <div className="flex items-center justify-between border-b pb-3">
                <div>
                  <h3 className="text-lg font-black text-navy">Link parent or guardian</h3>
                  <p className="mt-1 text-xs text-muted">Give a verified parent account access to {linkingStudent.first_name}&apos;s learner record.</p>
                </div>
                <button type="button" onClick={() => setLinkingStudent(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <form
                className="mt-5 space-y-4 text-xs font-bold"
                action={async (fd) => {
                  const result = await linkStudentToParent(fd);
                  if ("error" in result) {
                    showToast(result.error, "error", "Could Not Link Guardian");
                    return;
                  }
                  setLinkingStudent(null);
                  showToast("Parent access linked to this learner.", "success", "Guardian Linked");
                }}
              >
                <input type="hidden" name="studentId" value={linkingStudent.id} />
                <label className="block">
                  Parent / guardian account
                  <select required name="parentUserId" className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal">
                    <option value="">Select a parent account...</option>
                    {parentProfiles
                      .filter((parent) => parent.account_status === "active" && !(linkingStudent.linked_parents ?? []).some((linked: { parentId: string }) => linked.parentId === parent.id))
                      .map((parent) => (
                        <option key={parent.id} value={parent.id}>{parent.display_name}</option>
                      ))}
                  </select>
                </label>
                <label className="block">
                  Relationship
                  <select name="relationshipLabel" defaultValue="Parent/Guardian" className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal">
                    <option>Parent/Guardian</option>
                    <option>Parent</option>
                    <option>Guardian</option>
                    <option>Caregiver</option>
                  </select>
                </label>
                <div className="flex justify-end gap-2 border-t pt-4">
                  <Button type="button" variant="secondary" onClick={() => setLinkingStudent(null)} className="h-9 px-4 text-xs font-bold">Cancel</Button>
                  <Button type="submit" className="h-9 bg-navy px-4 text-xs font-bold text-white">Link account</Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Edit Student Record Modal */}
        {editingStudent && (
          <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-navy/70 p-4 sm:p-6 backdrop-blur-sm overflow-y-auto">
            <div className="w-full max-w-md max-h-[90vh] overflow-y-auto my-auto rounded-2xl bg-white p-6 shadow-2xl border space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="text-lg font-black text-navy">Edit Learner: {editingStudent.first_name} {editingStudent.last_initial || ""}</h3>
                <button onClick={() => setEditingStudent(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <form
                action={async (fd) => {
                  const res = await updateAdminStudent(fd);
                  if ("error" in res && res.error) showToast(res.error, "error", "Update Failed");
                  else {
                    setEditingStudent(null);
                    showToast(`Updated student profile for ${editingStudent.first_name}`, "success", "Learner Updated");
                  }
                }}
                className="space-y-4 text-xs font-bold"
              >
                <input type="hidden" name="studentId" value={editingStudent.id} />
                <label className="block">
                  First Name
                  <input
                    required
                    type="text"
                    name="firstName"
                    defaultValue={editingStudent.first_name}
                    className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal"
                  />
                </label>
                <label className="block">
                  Last Initial (COPPA Privacy)
                  <input
                    type="text"
                    name="lastInitial"
                    defaultValue={editingStudent.last_initial || ""}
                    maxLength={1}
                    className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal uppercase"
                  />
                </label>
                <GradeLevelSelect name="gradeLevel" defaultValue={editingStudent.grade_level ?? 0} />
                <label className="block">
                  Assigned Classroom
                  <select
                    required
                    name="classId"
                    defaultValue={editingStudent.class_id}
                    className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal"
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </label>
                <ImageUploadField
                  label="Learner Profile Photo"
                  fileInputName="avatarFile"
                  urlInputName="avatarUrl"
                  initialUrl={editingStudent.avatar_url || null}
                  shape="circle"
                  helpText="Optional · Max 5MB (Upload file or paste web image link)"
                />
                <div className="flex justify-end gap-2 pt-2 border-t">
                  <Button type="button" variant="secondary" onClick={() => setEditingStudent(null)} className="h-9 px-4 text-xs font-bold">
                    Cancel
                  </Button>
                  <Button type="submit" className="h-9 px-4 text-xs font-bold bg-navy text-white hover:bg-slate-800">
                    Save Changes
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    );
  }

  /* ========================================================================= */
  /* TAB: SCHOOLS                                                              */
  /* ========================================================================= */
  if (slug === "schools") {
    const totalSchools = schools.length;
    const activeSchools = schools.filter((s) => s.is_active).length;
    const totalClasses = classes.length;
    const totalEnrolled = students.filter((s) => s.is_active).length;

    const sq = schoolSearch.trim().toLowerCase();
    const filteredSchools = schools.filter((s) => {
      if (schoolStatusFilter === "active" && !s.is_active) return false;
      if (schoolStatusFilter === "inactive" && s.is_active) return false;
      if (!sq) return true;
      return (
        String(s.name ?? "").toLowerCase().includes(sq) ||
        String(s.district_name ?? "").toLowerCase().includes(sq) ||
        String(s.nces_id ?? "").toLowerCase().includes(sq) ||
        String(s.principal_name ?? "").toLowerCase().includes(sq) ||
        String(s.contact_email ?? "").toLowerCase().includes(sq) ||
        String(s.address ?? "").toLowerCase().includes(sq)
      );
    });
    const schoolTotalPages = Math.max(1, Math.ceil(filteredSchools.length / schoolPageSize));
    const safeSchoolPage = Math.min(schoolPage, schoolTotalPages);
    const pagedSchools = filteredSchools.slice(
      (safeSchoolPage - 1) * schoolPageSize,
      safeSchoolPage * schoolPageSize
    );

    return (
      <main className="page-shell space-y-5">
        {toast && <ToastAlert type={toast.type} title={toast.title} message={toast.message} onClose={() => setToast(null)} />}

        <ConfirmDeleteModal
          isOpen={deleteConfirmation.isOpen}
          title={deleteConfirmation.title}
          targetLabel={deleteConfirmation.targetLabel}
          message={deleteConfirmation.message}
          onConfirm={async () => {
            await deleteConfirmation.onConfirm();
            setDeleteConfirmation((prev) => ({ ...prev, isOpen: false }));
          }}
          onCancel={() => setDeleteConfirmation((prev) => ({ ...prev, isOpen: false }))}
        />

        {/* Header & Primary Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4">
          <div>
            <p className="eyebrow">A.L.M.A. administrator</p>
            <h1 className="mt-0.5 text-2xl font-black text-navy tracking-tight">Partner Schools</h1>
            <p className="mt-0.5 text-sm text-muted">
              Manage verified pilot schools, legal claims, NCES IDs, and district details.
            </p>
          </div>
          <Button onClick={() => setShowCreateSchool(!showCreateSchool)} className="h-9 bg-navy px-3.5 text-xs font-semibold text-white">
            <Plus className="mr-1.5 h-3.5 w-3.5" /> Add Partner School
          </Button>
        </div>

        {/* Summary Metric Cards */}
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Partner Schools</span>
              <School className="h-4 w-4 text-brand" />
            </div>
            <p className="mt-2 text-2xl font-black text-navy">{totalSchools}</p>
            <p className="mt-0.5 text-xs text-slate-500">Registered institutions</p>
          </div>
          <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Verified Pilots</span>
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-black text-navy">{activeSchools}</p>
            <p className="mt-0.5 text-xs text-slate-500">Active partner schools</p>
          </div>
          <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Classrooms</span>
              <GraduationCap className="h-4 w-4 text-teal-600" />
            </div>
            <p className="mt-2 text-2xl font-black text-navy">{totalClasses}</p>
            <p className="mt-0.5 text-xs text-slate-500">Across partner schools</p>
          </div>
          <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Enrolled Students</span>
              <UsersRound className="h-4 w-4 text-blue-600" />
            </div>
            <p className="mt-2 text-2xl font-black text-navy">{totalEnrolled}</p>
            <p className="mt-0.5 text-xs text-slate-500">Active learners</p>
          </div>
        </div>

        {/* Create School Form (Comprehensive Legal School Claim) */}
        {showCreateSchool && (
          <form
            action={async (fd) => {
              const res = await createSchool(fd);
              if (res?.error) showToast(res.error, "error", "School Creation Failed");
              else {
                setShowCreateSchool(false);
                showToast("Partner school registered with verified educational claim!", "success", "School Registered");
              }
            }}
            className="panel p-6 border-2 border-brand/30 bg-blue-50/20 space-y-4"
          >
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-teal-600" />
              <h3 className="text-lg font-black text-navy">Register Verified Partner School (Legal Claim)</h3>
            </div>
            <p className="text-xs text-muted">
              Enter official educational institution details, district affiliation, and verification authority.
            </p>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <label className="text-xs font-bold">
                School Official Name
                <input required type="text" name="name" placeholder="e.g. Oak Grove Elementary" className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal" />
              </label>
              <label className="text-xs font-bold">
                School District / LEA
                <input type="text" name="districtName" placeholder="e.g. Jefferson County School District" className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal" />
              </label>
              <label className="text-xs font-bold">
                NCES School ID (12 digits)
                <input type="text" name="ncesId" placeholder="e.g. 010000500123" className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal" />
              </label>
              <label className="text-xs font-bold md:col-span-2">
                Street Address
                <input type="text" name="address" placeholder="e.g. 100 Learning Lane" className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal" />
              </label>
              <div className="grid grid-cols-3 gap-2">
                <label className="text-xs font-bold">
                  City
                  <input type="text" name="city" placeholder="City" className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal" />
                </label>
                <label className="text-xs font-bold">
                  State
                  <input type="text" name="state" placeholder="State" maxLength={2} className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal uppercase" />
                </label>
                <label className="text-xs font-bold">
                  Zip
                  <input type="text" name="zipCode" placeholder="ZIP" className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal" />
                </label>
              </div>
              <label className="text-xs font-bold">
                Principal / Administrator Name
                <input type="text" name="principalName" placeholder="e.g. Dr. Sarah Jenkins" className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal" />
              </label>
              <label className="text-xs font-bold">
                Official Institutional Email
                <input type="email" name="contactEmail" placeholder="principal@school.edu" className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal" />
              </label>
              <label className="text-xs font-bold">
                Official Contact Phone
                <input type="tel" name="contactPhone" placeholder="(205) 555-0192" className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal" />
              </label>

              <div className="md:col-span-2 lg:col-span-3">
                <ImageUploadField
                  label="School Logo / Insignia"
                  fileInputName="logoFile"
                  urlInputName="logoUrl"
                  shape="square"
                  helpText="Optional · Max 5MB (Upload file or paste web image link)"
                />
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="submit" className="bg-navy text-white font-bold h-9 px-4 text-xs">Verify & Save School</Button>
              <Button type="button" variant="secondary" onClick={() => setShowCreateSchool(false)} className="h-9 px-4 text-xs font-bold">Cancel</Button>
            </div>
          </form>
        )}

        {/* Schools Table */}
        <div className="min-w-0 overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <TableToolbar
            search={schoolSearch}
            onSearchChange={(val) => {
              setSchoolSearch(val);
              setSchoolPage(1);
            }}
            searchPlaceholder="Search school, district, NCES, principal..."
            hasActiveFilters={Boolean(schoolSearch || schoolStatusFilter !== "all")}
            onClearFilters={() => {
              setSchoolSearch("");
              setSchoolStatusFilter("all");
              setSchoolPage(1);
            }}
            resultCount={filteredSchools.length}
            totalCount={schools.length}
          >
            <select
              value={schoolStatusFilter}
              onChange={(e) => {
                setSchoolStatusFilter(e.target.value as "all" | "active" | "inactive");
                setSchoolPage(1);
              }}
              className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 focus:border-blue-600 focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="active">Verified Pilot</option>
              <option value="inactive">Inactive</option>
            </select>
          </TableToolbar>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13.5px]">
              <thead className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">School &amp; District</th>
                  <th className="px-4 py-3">Principal &amp; Contact</th>
                  <th className="px-4 py-3">Roster</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pagedSchools.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-xs text-slate-500">
                      No partner schools match your search or filter.
                    </td>
                  </tr>
                ) : (
                  pagedSchools.map((s) => {
                    const schoolClassCount = classes.filter((c) => c.school_id === s.id).length;
                    const schoolStudentCount = students.filter((st) => st.school_id === s.id && st.is_active).length;
                    return (
                      <tr key={s.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <EntityAvatar src={s.logo_url} alt={s.name} kind="school" size="md" shape="square" />
                            <div className="min-w-0">
                              <span className="block truncate font-bold text-[#0F1F38]">{s.name}</span>
                              <span className="block truncate text-xs text-slate-500">
                                {s.district_name || "District Partner"} · NCES: {s.nces_id || "—"}
                              </span>
                              {s.address && (
                                <span className="block truncate text-[11px] text-slate-400">{s.address}</span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500">
                          <span className="block font-semibold text-slate-700">{s.principal_name || "—"}</span>
                          <span className="block truncate">{s.contact_email || "—"}</span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">
                          <span className="font-semibold text-[#0F1F38]">{schoolClassCount}</span>{" "}
                          {schoolClassCount === 1 ? "class" : "classes"} ·{" "}
                          <span className="font-semibold text-[#0F1F38]">{schoolStudentCount}</span>{" "}
                          {schoolStudentCount === 1 ? "student" : "students"}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <Badge tone={s.is_active ? "green" : "slate"}>
                            {s.is_active ? "Verified Pilot" : "Inactive"}
                          </Badge>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right space-x-1">
                          <Button variant="secondary" onClick={() => setEditingSchool(s)} className="h-7 px-2.5 text-xs font-semibold">
                            <Edit2 className="h-3 w-3 mr-1" /> Edit
                          </Button>
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteConfirmation({
                                isOpen: true,
                                title: "Deactivate Partner School",
                                targetLabel: s.name,
                                message: `Are you sure you want to deactivate ${s.name}? All classrooms and enrolled student cards linked to this school will be suspended.`,
                                onConfirm: async () => {
                                  const fd = new FormData();
                                  fd.append("schoolId", s.id);
                                  await deleteSchool(fd);
                                  showToast(`Deactivated school ${s.name}`, "success", "School Deactivated");
                                }
                              });
                            }}
                            className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 hover:text-rose-700 transition"
                            title="Deactivate School"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <TablePagination
            page={safeSchoolPage}
            pageSize={schoolPageSize}
            totalItems={filteredSchools.length}
            onPageChange={setSchoolPage}
            onPageSizeChange={setSchoolPageSize}
          />
        </div>

        {/* Edit School Modal (Legal Claim Details) */}
        {editingSchool && (
          <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-navy/70 p-4 sm:p-6 backdrop-blur-sm overflow-y-auto">
            <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto my-auto rounded-2xl bg-white p-6 shadow-2xl border space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-teal-600" />
                  <h3 className="text-lg font-black text-navy">Edit Partner School (Legal Educational Claim)</h3>
                </div>
                <button onClick={() => setEditingSchool(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <form
                action={async (fd) => {
                  const res = await updateSchool(fd);
                  if ("error" in res && res.error) showToast(res.error, "error", "Update Failed");
                  else {
                    setEditingSchool(null);
                    showToast(`Updated verified details for ${editingSchool.name}`, "success", "School Updated");
                  }
                }}
                className="space-y-4 text-xs font-bold"
              >
                <input type="hidden" name="schoolId" value={editingSchool.id} />
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  <label className="block">
                    School Official Name
                    <input
                      required
                      type="text"
                      name="name"
                      defaultValue={editingSchool.name}
                      className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal"
                    />
                  </label>
                  <label className="block">
                    School District / LEA
                    <input
                      type="text"
                      name="districtName"
                      defaultValue={editingSchool.district_name || ""}
                      className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal"
                    />
                  </label>
                  <label className="block">
                    NCES ID (12 digits)
                    <input
                      type="text"
                      name="ncesId"
                      defaultValue={editingSchool.nces_id || ""}
                      className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal"
                    />
                  </label>
                  <label className="block md:col-span-2">
                    Street Address
                    <input
                      type="text"
                      name="address"
                      defaultValue={editingSchool.address || ""}
                      className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal"
                    />
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <label className="block">
                      City
                      <input
                        type="text"
                        name="city"
                        defaultValue={editingSchool.city || ""}
                        className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal"
                      />
                    </label>
                    <label className="block">
                      State
                      <input
                        type="text"
                        name="state"
                        defaultValue={editingSchool.state || ""}
                        maxLength={2}
                        className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal uppercase"
                      />
                    </label>
                    <label className="block">
                      Zip
                      <input
                        type="text"
                        name="zipCode"
                        defaultValue={editingSchool.zip_code || ""}
                        className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal"
                      />
                    </label>
                  </div>
                  <label className="block">
                    Principal / Administrator
                    <input
                      type="text"
                      name="principalName"
                      defaultValue={editingSchool.principal_name || ""}
                      className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal"
                    />
                  </label>
                  <label className="block">
                    Institutional Contact Email
                    <input
                      type="email"
                      name="contactEmail"
                      defaultValue={editingSchool.contact_email || ""}
                      className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal"
                    />
                  </label>
                  <label className="block">
                    Contact Phone
                    <input
                      type="tel"
                      name="contactPhone"
                      defaultValue={editingSchool.contact_phone || ""}
                      className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal"
                    />
                  </label>
                </div>

                <ImageUploadField
                  label="School Logo / Insignia"
                  fileInputName="logoFile"
                  urlInputName="logoUrl"
                  initialUrl={editingSchool.logo_url || null}
                  shape="square"
                  helpText="Optional · Max 5MB (Upload file or paste web image link)"
                />

                <div className="flex items-center gap-4 pt-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      name="isActive"
                      defaultChecked={editingSchool.is_active}
                      className="h-4 w-4 rounded border-line text-brand focus:ring-brand"
                    />
                    <span>Active Partner Status</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <span>Agreement Status:</span>
                    <select
                      name="agreementStatus"
                      defaultValue={editingSchool.agreement_status || "verified"}
                      className="h-8 rounded-lg border bg-white px-2 text-xs font-normal"
                    >
                      <option value="verified">Verified</option>
                      <option value="pending_review">Pending Review</option>
                      <option value="suspended">Suspended</option>
                    </select>
                  </label>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t">
                  <Button type="button" variant="secondary" onClick={() => setEditingSchool(null)} className="h-9 px-4 text-xs font-bold">
                    Cancel
                  </Button>
                  <Button type="submit" className="h-9 px-4 text-xs font-bold bg-navy text-white hover:bg-slate-800">
                    Save Verified School
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

      </main>
    );
  }

  /* ========================================================================= */
  /* TAB: CLASSROOMS                                                           */
  /* ========================================================================= */
  if (slug === "classes") {
    const totalClasses = classes.length;
    const activeClasses = classes.filter((c) => c.is_active).length;
    const totalEnrolled = students.filter((s) => s.is_active).length;
    const totalConfirmedStars = classes.reduce((sum, c) => sum + (c.confirmed_stars || 0), 0);

    const cq = classSearch.trim().toLowerCase();
    const filteredClasses = classes.filter((c) => {
      if (classSchoolFilter !== "all" && c.school_id !== classSchoolFilter) return false;
      if (classGradeFilter !== "all" && String(c.grade_level) !== classGradeFilter) return false;
      if (!cq) return true;
      return (
        String(c.name ?? "").toLowerCase().includes(cq) ||
        String(c.school_name ?? "").toLowerCase().includes(cq) ||
        String(c.assigned_teacher ?? "").toLowerCase().includes(cq) ||
        String(c.reward_title ?? "").toLowerCase().includes(cq)
      );
    });
    const classTotalPages = Math.max(1, Math.ceil(filteredClasses.length / classPageSize));
    const safeClassPage = Math.min(classPage, classTotalPages);
    const pagedClasses = filteredClasses.slice(
      (safeClassPage - 1) * classPageSize,
      safeClassPage * classPageSize
    );

    return (
      <main className="page-shell space-y-5">
        {toast && <ToastAlert type={toast.type} title={toast.title} message={toast.message} onClose={() => setToast(null)} />}

        <ConfirmDeleteModal
          isOpen={deleteConfirmation.isOpen}
          title={deleteConfirmation.title}
          targetLabel={deleteConfirmation.targetLabel}
          message={deleteConfirmation.message}
          onConfirm={async () => {
            await deleteConfirmation.onConfirm();
            setDeleteConfirmation((prev) => ({ ...prev, isOpen: false }));
          }}
          onCancel={() => setDeleteConfirmation((prev) => ({ ...prev, isOpen: false }))}
        />

        {/* Header & Primary Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4">
          <div>
            <p className="eyebrow">A.L.M.A. administrator</p>
            <h1 className="mt-0.5 text-2xl font-black text-navy tracking-tight">Classrooms</h1>
            <p className="mt-0.5 text-sm text-muted">
              Manage grade-level classrooms, school assignments, teachers, and star reward goals.
            </p>
          </div>
          <Button onClick={() => setShowCreateClass(!showCreateClass)} className="h-9 bg-navy px-3.5 text-xs font-semibold text-white">
            <Plus className="mr-1.5 h-3.5 w-3.5" /> Add Class
          </Button>
        </div>

        {/* Summary Metric Cards */}
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Classrooms</span>
              <GraduationCap className="h-4 w-4 text-teal-600" />
            </div>
            <p className="mt-2 text-2xl font-black text-navy">{totalClasses}</p>
            <p className="mt-0.5 text-xs text-slate-500">Grade learning groups</p>
          </div>
          <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Active Classes</span>
              <School className="h-4 w-4 text-brand" />
            </div>
            <p className="mt-2 text-2xl font-black text-navy">{activeClasses}</p>
            <p className="mt-0.5 text-xs text-slate-500">Across {schools.length} partner schools</p>
          </div>
          <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Enrolled Students</span>
              <UsersRound className="h-4 w-4 text-blue-600" />
            </div>
            <p className="mt-2 text-2xl font-black text-navy">{totalEnrolled}</p>
            <p className="mt-0.5 text-xs text-slate-500">Across all classrooms</p>
          </div>
          <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Goal Stars</span>
              <Trophy className="h-4 w-4 text-amber-500" />
            </div>
            <p className="mt-2 text-2xl font-black text-navy">{totalConfirmedStars} ★</p>
            <p className="mt-0.5 text-xs text-slate-500">Earned toward rewards</p>
          </div>
        </div>

        {/* Create Classroom Form */}
        {showCreateClass && (
          <form
            action={async (fd) => {
              const res = await createClass(fd);
              if (res?.error) showToast(res.error, "error", "Classroom Creation Failed");
              else {
                setShowCreateClass(false);
                showToast("Classroom created successfully!", "success", "Classroom Added");
              }
            }}
            className="panel p-6 border-2 border-teal/30 bg-teal-50/20 space-y-4"
          >
            <h3 className="text-lg font-black text-navy">Add Classroom</h3>
            <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <label className="text-xs font-bold">
                School
                <select required name="schoolId" className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal">
                  <option value="">Select school...</option>
                  {schools.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-bold">
                Classroom Name
                <input required type="text" name="name" placeholder="e.g. Kindergarten A" className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal" />
              </label>
              <GradeLevelSelect name="gradeLevel" defaultValue="0" />
              <label className="text-xs font-bold">
                School Year
                <input required type="text" name="schoolYear" defaultValue="2026-2027" className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal" />
              </label>
              <label className="text-xs font-bold">
                Class Reward Goal Title
                <input type="text" name="rewardTitle" defaultValue="Pizza party" className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal" />
              </label>
              <label className="text-xs font-bold">
                Target Stars
                <input type="number" name="targetStars" defaultValue={100} min={10} max={1000} className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal" />
              </label>
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="submit" className="bg-navy text-white font-bold h-9 px-4 text-xs">Save Classroom</Button>
              <Button type="button" variant="secondary" onClick={() => setShowCreateClass(false)} className="h-9 px-4 text-xs font-bold">Cancel</Button>
            </div>
          </form>
        )}

        {/* Classrooms Table */}
        <div className="min-w-0 overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <TableToolbar
            search={classSearch}
            onSearchChange={(val) => {
              setClassSearch(val);
              setClassPage(1);
            }}
            searchPlaceholder="Search class, school, teacher, reward..."
            hasActiveFilters={Boolean(classSearch || classSchoolFilter !== "all" || classGradeFilter !== "all")}
            onClearFilters={() => {
              setClassSearch("");
              setClassSchoolFilter("all");
              setClassGradeFilter("all");
              setClassPage(1);
            }}
            resultCount={filteredClasses.length}
            totalCount={classes.length}
          >
            <select
              value={classSchoolFilter}
              onChange={(e) => {
                setClassSchoolFilter(e.target.value);
                setClassPage(1);
              }}
              className="h-8 max-w-[200px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 focus:border-blue-600 focus:outline-none"
            >
              <option value="all">All Schools</option>
              {schools.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <select
              value={classGradeFilter}
              onChange={(e) => {
                setClassGradeFilter(e.target.value);
                setClassPage(1);
              }}
              className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 focus:border-blue-600 focus:outline-none"
            >
              <option value="all">All Grades</option>
              <option value="0">Grade K</option>
              <option value="1">Grade 1</option>
              <option value="2">Grade 2</option>
              <option value="3">Grade 3</option>
              <option value="4">Grade 4</option>
              <option value="5">Grade 5</option>
            </select>
          </TableToolbar>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13.5px]">
              <thead className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Class</th>
                  <th className="px-4 py-3">School</th>
                  <th className="px-4 py-3">Grade</th>
                  <th className="px-4 py-3">Teacher</th>
                  <th className="px-4 py-3">Reward Goal</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pagedClasses.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-xs text-slate-500">
                      No classrooms match your search or filter.
                    </td>
                  </tr>
                ) : (
                  pagedClasses.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <span className="block font-bold text-[#0F1F38]">{c.name}</span>
                        <span className="text-xs text-slate-500">{c.enrolled_count ?? 0} active learners</span>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-slate-700">{c.school_name || "School"}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-slate-700">
                        Grade {c.grade_level === 0 ? "K" : c.grade_level}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">{c.assigned_teacher}</td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        <span className="block font-semibold text-[#0F1F38]">{c.reward_title || "Pizza party"}</span>
                        <span className="font-bold text-brand">{c.confirmed_stars ?? 0} / {c.target_stars ?? 100} ★</span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right space-x-1">
                        <Button variant="secondary" onClick={() => setEditingClass(c)} className="h-7 px-2.5 text-xs font-semibold">
                          <Edit2 className="h-3 w-3 mr-1" /> Edit
                        </Button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteConfirmation({
                              isOpen: true,
                              title: "Deactivate Classroom",
                              targetLabel: c.name,
                              message: `Are you sure you want to deactivate classroom ${c.name}?`,
                              onConfirm: async () => {
                                const fd = new FormData();
                                fd.append("classId", c.id);
                                await deleteClass(fd);
                                showToast(`Deactivated class ${c.name}`, "success", "Class Deactivated");
                              }
                            });
                          }}
                          className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 hover:text-rose-700 transition"
                          title="Deactivate Classroom"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <TablePagination
            page={safeClassPage}
            pageSize={classPageSize}
            totalItems={filteredClasses.length}
            onPageChange={setClassPage}
            onPageSizeChange={setClassPageSize}
          />
        </div>

        {/* Edit Classroom Modal */}
        {editingClass && (
          <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-navy/70 p-4 sm:p-6 backdrop-blur-sm overflow-y-auto">
            <div className="w-full max-w-md max-h-[90vh] overflow-y-auto my-auto rounded-2xl bg-white p-6 shadow-2xl border space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="text-lg font-black text-navy">Edit Classroom: {editingClass.name}</h3>
                <button onClick={() => setEditingClass(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <form
                action={async (fd) => {
                  const res = await updateClass(fd);
                  if (res?.error) showToast(res.error, "error", "Update Failed");
                  else {
                    setEditingClass(null);
                    showToast(`Updated classroom ${editingClass.name}`, "success", "Classroom Updated");
                  }
                }}
                className="space-y-4 text-xs font-bold"
              >
                <input type="hidden" name="classId" value={editingClass.id} />
                <label className="block">
                  Classroom Name
                  <input
                    required
                    type="text"
                    name="name"
                    defaultValue={editingClass.name}
                    className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal"
                  />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <GradeLevelSelect name="gradeLevel" defaultValue={editingClass.grade_level ?? 0} />
                  <label className="block">
                    School Year
                    <input
                      required
                      type="text"
                      name="schoolYear"
                      defaultValue={editingClass.school_year || "2026-2027"}
                      className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    Class Reward Title
                    <input
                      type="text"
                      name="rewardTitle"
                      defaultValue={editingClass.reward_title || "Pizza party"}
                      className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal"
                    />
                  </label>
                  <label className="block">
                    Target Stars
                    <input
                      type="number"
                      name="targetStars"
                      defaultValue={editingClass.target_stars || 100}
                      min={10}
                      max={1000}
                      className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal"
                    />
                  </label>
                </div>
                <label className="flex items-center gap-2 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    name="isActive"
                    defaultChecked={editingClass.is_active}
                    className="h-4 w-4 rounded border-line text-brand focus:ring-brand"
                  />
                  <span>Active Classroom Status</span>
                </label>
                <div className="flex justify-end gap-2 pt-2 border-t">
                  <Button type="button" variant="secondary" onClick={() => setEditingClass(null)} className="h-9 px-4 text-xs font-bold">
                    Cancel
                  </Button>
                  <Button type="submit" className="h-9 px-4 text-xs font-bold bg-navy text-white hover:bg-slate-800">
                    Save Changes
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    );
  }

  /* ========================================================================= */
  /* TAB: PARTNER STORES                                                       */
  /* ========================================================================= */
  if (slug === "stores") {
    const totalStores = stores.length;
    const activeStoresList = stores.filter((s) => s.is_active);
    const activeStores = activeStoresList.length;
    const activeRewards = rewards.length;
    const totalVisits = rewards.reduce((sum, r) => sum + (r.current_stars || 0), 0);

    const stq = storeSearch.trim().toLowerCase();
    const filteredStores = stores.filter((s) => {
      if (storeStatusFilter === "active" && !s.is_active) return false;
      if (storeStatusFilter === "inactive" && s.is_active) return false;
      if (
        storeSchoolFilter !== "all" &&
        !(s.partner_school_ids ?? []).includes(storeSchoolFilter)
      ) {
        return false;
      }
      if (!stq) return true;
      const schoolNames = (s.partner_school_names ?? []).join(" ").toLowerCase();
      return (
        String(s.name ?? "").toLowerCase().includes(stq) ||
        String(s.representative_name ?? "").toLowerCase().includes(stq) ||
        String(s.address ?? "").toLowerCase().includes(stq) ||
        String(s.contact_email ?? "").toLowerCase().includes(stq) ||
        schoolNames.includes(stq)
      );
    });
    const storeTotalPages = Math.max(1, Math.ceil(filteredStores.length / storePageSize));
    const safeStorePage = Math.min(storePage, storeTotalPages);
    const pagedStores = filteredStores.slice(
      (safeStorePage - 1) * storePageSize,
      safeStorePage * storePageSize
    );

    const posterStore =
      activeStoresList.find((s) => s.id === selectedPosterStoreId) ??
      activeStoresList[0] ??
      null;

    return (
      <main className="page-shell space-y-5">
        {toast && <ToastAlert type={toast.type} title={toast.title} message={toast.message} onClose={() => setToast(null)} />}

        <ConfirmDeleteModal
          isOpen={deleteConfirmation.isOpen}
          title={deleteConfirmation.title}
          targetLabel={deleteConfirmation.targetLabel}
          message={deleteConfirmation.message}
          onConfirm={async () => {
            await deleteConfirmation.onConfirm();
            setDeleteConfirmation((prev) => ({ ...prev, isOpen: false }));
          }}
          onCancel={() => setDeleteConfirmation((prev) => ({ ...prev, isOpen: false }))}
        />

        {/* Header & Primary Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4">
          <div>
            <p className="eyebrow">A.L.M.A. administrator</p>
            <h1 className="mt-0.5 text-2xl font-black text-navy tracking-tight">Partner Stores &amp; Check-In Signs</h1>
            <p className="mt-0.5 text-sm text-muted">Manage participating grocery store branches, entrance signs, and reward sponsorships.</p>
          </div>
          <Button onClick={() => setShowCreateStore(!showCreateStore)} className="h-9 bg-navy px-3.5 text-xs font-semibold text-white">
            <Plus className="mr-1.5 h-3.5 w-3.5" /> Add Partner Store
          </Button>
        </div>

        {/* Summary Metric Cards */}
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Partner Stores</span>
              <Building2 className="h-4 w-4 text-blue-700" />
            </div>
            <p className="mt-2 text-2xl font-black text-navy">{totalStores}</p>
            <p className="mt-0.5 text-xs text-slate-500">Participating locations</p>
          </div>
          <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Active Signs</span>
              <QrCode className="h-4 w-4 text-emerald-700" />
            </div>
            <p className="mt-2 text-2xl font-black text-navy">{activeStores}</p>
            <p className="mt-0.5 text-xs text-slate-500">Entrance QR codes active</p>
          </div>
          <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">In-Store Stars</span>
              <Trophy className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-2 text-2xl font-black text-navy">{totalVisits} ★</p>
            <p className="mt-0.5 text-xs text-slate-500">Scans accumulated in store</p>
          </div>
          <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Reward Goals</span>
              <CheckCircle2 className="h-4 w-4 text-violet-700" />
            </div>
            <p className="mt-2 text-2xl font-black text-navy">{activeRewards}</p>
            <p className="mt-0.5 text-xs text-slate-500">Class goals sponsored</p>
          </div>
        </div>

        {/* Create Store Form */}
        {showCreateStore && (
          <form
            action={async (fd) => {
              const res = await createStore(fd);
              if (res && "error" in res && res.error) showToast(res.error, "error", "Store Creation Failed");
              else {
                setShowCreateStore(false);
                showToast("Partner grocery store added successfully!", "success", "Store Added");
              }
            }}
            className="panel p-6 border-2 border-brand/30 bg-blue-50/20 space-y-4"
          >
            <h3 className="text-lg font-black text-navy">Add Partner Grocery Store</h3>
            <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <label className="text-xs font-bold">
                Store Name
                <input required type="text" name="name" placeholder="e.g. Green Basket Market" className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal" />
              </label>
              <label className="text-xs font-bold">
                Contact Email
                <input type="email" name="contactEmail" placeholder="partner@store.com" className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal" />
              </label>
              <label className="text-xs font-bold">
                Representative Name
                <input type="text" name="representativeName" placeholder="e.g. John Doe (Manager)" className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal" />
              </label>
              <label className="text-xs font-bold md:col-span-2">
                Branch Address
                <input type="text" name="address" placeholder="e.g. 20 Community Way, Alabama" className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal" />
              </label>
              <label className="text-xs font-bold">
                Business Hours
                <input type="text" name="businessHours" placeholder="e.g. 8:00 AM - 9:00 PM" className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal" />
              </label>
              <div className="md:col-span-2 lg:col-span-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-ink">Partner Schools <span className="font-normal text-muted">(optional)</span></span>
                  {schools.filter((s) => s.is_active).length > 0 && (
                    <span className="text-[11px] text-muted">Click schools to link them with this store</span>
                  )}
                </div>
                {schools.filter((school) => school.is_active).length > 0 ? (
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 rounded-xl border border-slate-200 bg-white p-3 max-h-44 overflow-y-auto">
                    {schools.filter((school) => school.is_active).map((school) => (
                      <label
                        key={school.id}
                        className="flex items-center gap-2.5 rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-xs font-semibold text-ink cursor-pointer transition hover:border-brand/50 hover:bg-blue-50/50 has-[:checked]:border-brand has-[:checked]:bg-blue-50/70"
                      >
                        <input
                          type="checkbox"
                          name="schoolIds"
                          value={school.id}
                          className="h-4 w-4 rounded border-slate-300 text-brand focus:ring-brand"
                        />
                        <span className="truncate">{school.name}</span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs font-medium text-amber-800">
                    No partner schools found yet. You can save this store now and link schools later once schools are added.
                  </div>
                )}
              </div>

              <div className="md:col-span-2 lg:col-span-3">
                <ImageUploadField
                  label="Store Logo / Front Image"
                  fileInputName="logoFile"
                  urlInputName="logoUrl"
                  shape="square"
                  helpText="Optional · Max 5MB (Upload file or paste web image link)"
                />
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="submit" className="bg-navy text-white font-bold h-9 px-4 text-xs">Save Store</Button>
              <Button type="button" variant="secondary" onClick={() => setShowCreateStore(false)} className="h-9 px-4 text-xs font-bold">Cancel</Button>
            </div>
          </form>
        )}

        {/* Stores Table */}
        <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <TableToolbar
            search={storeSearch}
            onSearchChange={(val) => {
              setStoreSearch(val);
              setStorePage(1);
            }}
            searchPlaceholder="Search store, school, manager, address..."
            hasActiveFilters={Boolean(storeSearch || storeStatusFilter !== "all" || storeSchoolFilter !== "all")}
            onClearFilters={() => {
              setStoreSearch("");
              setStoreStatusFilter("all");
              setStoreSchoolFilter("all");
              setStorePage(1);
            }}
            resultCount={filteredStores.length}
            totalCount={stores.length}
          >
            <select
              value={storeSchoolFilter}
              onChange={(e) => {
                setStoreSchoolFilter(e.target.value);
                setStorePage(1);
              }}
              className="h-8 max-w-[190px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 focus:border-blue-600 focus:outline-none"
            >
              <option value="all">All Schools</option>
              {schools.map((school) => (
                <option key={school.id} value={school.id}>{school.name}</option>
              ))}
            </select>
            <select
              value={storeStatusFilter}
              onChange={(e) => {
                setStoreStatusFilter(e.target.value as "all" | "active" | "inactive");
                setStorePage(1);
              }}
              className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 focus:border-blue-600 focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </TableToolbar>

          <div className="w-full overflow-x-auto">
            <table className="w-full table-fixed text-left text-[13px]">
              <thead className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="w-[27%] px-4 py-3">Store</th>
                  <th className="w-[22%] px-3 py-3">Partner Schools</th>
                  <th className="w-[24%] px-3 py-3">Contact &amp; Location</th>
                  <th className="w-[12%] px-3 py-3">Entrance QR</th>
                  <th className="w-[15%] px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pagedStores.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-xs text-slate-500">
                      No partner stores match your search or filter.
                    </td>
                  </tr>
                ) : (
                  pagedStores.map((s) => {
                    const linkedSchoolNames: string[] = s.partner_school_names ?? [];
                    const visibleSchools = linkedSchoolNames.slice(0, 1);
                    const extraSchoolCount = Math.max(linkedSchoolNames.length - 1, 0);
                    return (
                      <tr key={s.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <EntityAvatar src={s.logo_url} alt={s.name} kind="store" size="md" shape="square" />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="truncate font-bold text-[#0F1F38]">{s.name}</span>
                                <span
                                  className={`inline-block h-2 w-2 shrink-0 rounded-full ${
                                    s.is_active ? "bg-emerald-500" : "bg-slate-300"
                                  }`}
                                  title={s.is_active ? "Active" : "Inactive"}
                                />
                              </div>
                              <span className="block truncate text-[11px] text-slate-400">
                                {s.representative_name || "Manager"}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3 text-xs">
                          {visibleSchools.length ? (
                            <div className="flex items-center gap-1 min-w-0">
                              <span
                                title={visibleSchools[0]}
                                className="inline-flex max-w-full items-center gap-1.5 truncate rounded-full border border-blue-200/80 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-800"
                              >
                                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" />
                                <span className="truncate">{visibleSchools[0]}</span>
                              </span>
                              {extraSchoolCount > 0 && (
                                <span className="shrink-0 rounded-full bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600">
                                  +{extraSchoolCount}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200/80">
                              Unlinked
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-3 text-xs text-slate-500">
                          <span className="flex items-center gap-1.5 font-medium text-slate-700 min-w-0">
                            <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
                            <span className="truncate">{s.address || "—"}</span>
                          </span>
                          <span className="mt-0.5 flex items-center gap-1.5 min-w-0">
                            <Mail className="h-3 w-3 shrink-0 text-slate-400" />
                            <span className="truncate">{s.contact_email || "—"}</span>
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <QrExportButton
                            compact
                            type="store"
                            target={{
                              id: s.id,
                              label: s.name,
                              subtitle: "Store check-in · Scan to begin a Cart2Class mission"
                            }}
                          />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <Button variant="secondary" onClick={() => setEditingStore(s)} className="h-7 px-2 text-xs font-semibold">
                              <Edit2 className="h-3 w-3 mr-1" /> Edit
                            </Button>
                            <form action={async (fd) => { await rotateStoreCheckinCode(fd); }} className="inline-flex">
                              <input type="hidden" name="storeId" value={s.id} />
                              <button
                                type="submit"
                                title="Rotate Check-In QR"
                                className="rounded-lg border border-slate-200/90 bg-white p-1.5 text-slate-600 transition hover:bg-slate-50 hover:text-[#0F1F38]"
                              >
                                <RefreshCw className="h-3.5 w-3.5" />
                              </button>
                            </form>
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteConfirmation({
                                  isOpen: true,
                                  title: "Deactivate Partner Store",
                                  targetLabel: s.name,
                                  message: `Are you sure you want to deactivate ${s.name}? Its entrance check-in sign will be revoked immediately.`,
                                  onConfirm: async () => {
                                    const fd = new FormData();
                                    fd.append("storeId", s.id);
                                    await deleteStore(fd);
                                    showToast(`Deactivated store ${s.name}`, "success", "Store Deactivated");
                                  }
                                });
                              }}
                              className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 hover:text-rose-700 transition"
                              title="Deactivate Store"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <TablePagination
            page={safeStorePage}
            pageSize={storePageSize}
            totalItems={filteredStores.length}
            onPageChange={setStorePage}
            onPageSizeChange={setStorePageSize}
          />
        </div>

        {/* Lower Screen Enrichment: Storefront Check-in Poster Preview + Rewards */}
        <div className="grid gap-5 lg:grid-cols-2 items-start">
          {/* Printable Entrance Sign Card (Single scalable preview with store selector) */}
          <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
              <div>
                <h3 className="font-bold text-[#0F1F38] text-sm">Storefront Check-In Poster Preview</h3>
                <p className="text-xs text-slate-500 mt-0.5">Select any active store to preview or print its entrance sign.</p>
              </div>
              {activeStoresList.length > 0 && (
                <select
                  value={posterStore?.id ?? ""}
                  onChange={(e) => setSelectedPosterStoreId(e.target.value)}
                  className="h-8 max-w-[200px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 focus:border-blue-600 focus:outline-none"
                >
                  {activeStoresList.map((st) => (
                    <option key={st.id} value={st.id}>{st.name}</option>
                  ))}
                </select>
              )}
            </div>

            {posterStore ? (
              <div className="flex flex-col items-center justify-between rounded-xl border border-slate-200/90 bg-[#FAFBFD] p-5 text-center">
                <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-blue-700 ring-1 ring-blue-200/70">
                  Store Check-In Sign · A4 / Letter
                </span>
                <div className="mt-3 flex flex-col items-center justify-center gap-2">
                  <EntityAvatar src={posterStore.logo_url} alt={posterStore.name} kind="store" size="md" shape="square" />
                  <h4 className="text-base font-bold text-[#0F1F38] leading-snug">{posterStore.name}</h4>
                </div>
                <p className="mx-auto mt-1 max-w-[240px] text-xs leading-5 text-slate-500">
                  Students scan this sign to check in and begin an aisle mission.
                </p>
                <div className="py-3">
                  <QrExportButton
                    bare
                    autoIssue
                    size={140}
                    type="store"
                    target={{ id: posterStore.id, label: posterStore.name, subtitle: "Store check-in · Scan to begin a Cart2Class mission" }}
                  />
                </div>
                <p className="text-[11px] text-slate-400">
                  Place at child eye-level near the entrance or produce aisle.
                </p>
              </div>
            ) : (
              <p className="py-8 text-center text-xs text-slate-500">No active store check-in signs are available.</p>
            )}
          </div>

          {/* Sponsored Classroom Rewards */}
          <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-3.5">
              <div>
                <h3 className="font-bold text-[#0F1F38] text-sm">Sponsored Classroom Rewards ({rewards.length})</h3>
                <p className="text-xs text-slate-500 mt-0.5">Class goals backed by partner grocery stores</p>
              </div>
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-amber-50 text-amber-600">
                <Trophy className="h-4 w-4" />
              </span>
            </div>

            {rewards.length > 0 ? (
              <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
                {rewards.map((rw) => {
                  const pct = Math.round(
                    Math.min(100, ((rw.current_stars || 0) / (rw.target_stars || 100)) * 100)
                  );
                  return (
                    <div key={rw.id} className="rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="font-bold text-[#0F1F38] text-sm block">{rw.title}</span>
                          <span className="text-xs text-slate-500">{pct}% of class star goal reached</span>
                        </div>
                        <Badge tone={rw.status === "ready" ? "green" : "amber"}>
                          {rw.status.replace("_", " ")}
                        </Badge>
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs font-semibold">
                          <span className="text-slate-500">Progress</span>
                          <span className="text-blue-700 font-bold">{rw.current_stars} / {rw.target_stars} ★</span>
                        </div>
                        <div className="w-full bg-slate-200/80 rounded-full h-2.5 overflow-hidden">
                          <div
                            className="bg-blue-600 h-2.5 rounded-full transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-500">No reward goals currently connected to this store.</p>
            )}
          </div>
        </div>

        {/* Edit Store Partner Modal */}
        {editingStore && (
          <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-navy/70 p-4 sm:p-6 backdrop-blur-sm overflow-y-auto">
            <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto my-auto rounded-2xl bg-white p-6 shadow-2xl border space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="text-lg font-black text-navy">Edit Store: {editingStore.name}</h3>
                <button onClick={() => setEditingStore(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <form
                action={async (fd) => {
                  const res = await updateStore(fd);
                  if ("error" in res) showToast(res.error, "error", "Update Failed");
                  else {
                    setEditingStore(null);
                    showToast(`Updated partner store details for ${editingStore.name}`, "success", "Store Updated");
                  }
                }}
                className="space-y-4 text-xs font-bold"
              >
                <input type="hidden" name="storeId" value={editingStore.id} />
                <label className="block">
                  Store Official Name
                  <input
                    required
                    type="text"
                    name="name"
                    defaultValue={editingStore.name}
                    className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal"
                  />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    Store Manager / Representative
                    <input
                      type="text"
                      name="representativeName"
                      defaultValue={editingStore.representative_name || ""}
                      className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal"
                    />
                  </label>
                  <label className="block">
                    Contact Email
                    <input
                      type="email"
                      name="contactEmail"
                      defaultValue={editingStore.contact_email || ""}
                      className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal"
                    />
                  </label>
                </div>
                <label className="block">
                  Business Hours
                  <input
                    type="text"
                    name="businessHours"
                    defaultValue={editingStore.business_hours || ""}
                    placeholder="e.g. Mon–Sun: 7am–10pm"
                    className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal"
                  />
                </label>
                <label className="block">
                  Store Street Address
                  <input
                    type="text"
                    name="address"
                    defaultValue={editingStore.address || ""}
                    className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal"
                  />
                </label>
                <div className="space-y-1.5">
                  <span className="block text-xs font-bold text-ink">Partner Schools <span className="font-normal text-muted">(optional)</span></span>
                  {schools.filter((school) => school.is_active).length > 0 ? (
                    <div className="grid gap-2 sm:grid-cols-2 rounded-xl border border-slate-200 bg-white p-2.5 max-h-40 overflow-y-auto">
                      {schools.filter((school) => school.is_active).map((school) => (
                        <label
                          key={school.id}
                          className="flex items-center gap-2 rounded-lg border border-slate-200/80 bg-slate-50/70 px-2.5 py-1.5 text-xs font-semibold text-ink cursor-pointer transition hover:border-brand/50 hover:bg-blue-50/50 has-[:checked]:border-brand has-[:checked]:bg-blue-50/70"
                        >
                          <input
                            type="checkbox"
                            name="schoolIds"
                            value={school.id}
                            defaultChecked={(editingStore.partner_school_ids ?? []).includes(school.id)}
                            className="h-4 w-4 rounded border-slate-300 text-brand focus:ring-brand"
                          />
                          <span className="truncate">{school.name}</span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs font-medium text-amber-800">
                      No active schools found yet. Add a school first to link it here.
                    </div>
                  )}
                </div>
                <ImageUploadField
                  label="Store Logo / Front Image"
                  fileInputName="logoFile"
                  urlInputName="logoUrl"
                  initialUrl={editingStore.logo_url || null}
                  shape="square"
                  helpText="Optional · Max 5MB (Upload file or paste web image link)"
                />
                <label className="flex items-center gap-2 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    name="isActive"
                    defaultChecked={editingStore.is_active}
                    className="h-4 w-4 rounded border-line text-brand focus:ring-brand"
                  />
                  <span>Active Partner Store Status</span>
                </label>
                <div className="flex justify-end gap-2 pt-2 border-t">
                  <Button type="button" variant="secondary" onClick={() => setEditingStore(null)} className="h-9 px-4 text-xs font-bold">
                    Cancel
                  </Button>
                  <Button type="submit" className="h-9 px-4 text-xs font-bold bg-navy text-white hover:bg-slate-800">
                    Save Store Details
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    );
  }

  return null;
}
