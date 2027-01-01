import { notFound, redirect } from "next/navigation";
import { roles, type Role } from "@/types/domain";
import { getAuthenticatedContext } from "@/lib/permissions/access";
import { createAdminClient } from "@/lib/supabase/admin";
import { roleLoginUrls } from "@/lib/constants/roles";
import { RoleLoginView } from "@/features/authentication/role-login-view";
import { RoleAccountSwitchView } from "@/features/authentication/role-account-switch-view";
import { DashboardView } from "@/features/dashboard/dashboard-view";
import { getDashboardData } from "@/features/dashboard/service";
import { SectionView } from "@/features/dashboard/section-view";
import { AdminSectionView } from "@/features/dashboard/admin-section-view";
import { AdminManagementView } from "@/features/dashboard/admin-management-view";
import { AdminReportsView } from "@/features/dashboard/admin-reports-view";
import { loadActivityResultsFor } from "@/lib/activity-results";
import { AdminSettingsView } from "@/features/dashboard/admin-settings-view";
import { PushNotificationsView } from "@/features/dashboard/push-notifications-view";
import { StoreCheckinView } from "@/features/dashboard/store-checkin-view";
import { AdminLegalView } from "@/features/legal/admin-legal-view";
import { RoleSectionView } from "@/features/dashboard/role-section-view";
import { StoreOperationsView } from "@/features/dashboard/store-operations-view";
import { StoreProductsView } from "@/features/dashboard/store-products-view";
import { TeacherStudentManageView } from "@/features/dashboard/teacher-student-manage-view";
import { TeacherClassesView } from "@/features/dashboard/teacher-classes-view";
import { ParentPortalView } from "@/features/dashboard/parent-portal-view";
import { MissionBuilderView } from "@/features/missions/mission-builder-view";
import { getStoreCatalog } from "@/features/missions/store-catalog";
import { MissionBuilderStartView } from "@/features/missions/mission-builder-start-view";
import { MissionLibraryView } from "@/features/missions/mission-library-view";
import { QrBarcodeManagementView } from "@/features/dashboard/qr-barcode-management-view";
import { AssetLibraryView } from "@/features/dashboard/asset-library-view";
import { LeaderboardManagementView } from "@/features/dashboard/leaderboard-management-view";

type Row = Record<string, any>;

export default async function PortalPage({
  params,
  searchParams,
}: {
  params: Promise<{ role: string; slug?: string[] }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { role: inputRole, slug = [] } = await params;
  const query = searchParams ? await searchParams : {};
  const requestedMissionId =
    typeof query.id === "string" ? query.id : undefined;
  if (!roles.includes(inputRole as Role)) notFound();
  const role = inputRole as Role;

  const ctx = await getAuthenticatedContext();

  if (ctx.unavailable || !ctx.supabase) {
    return (
      <main className="grid min-h-screen place-items-center p-5">
        <section className="panel max-w-lg p-7">
          <h1 className="text-2xl font-extrabold">
            Supabase needs configuration
          </h1>
          <p className="mt-3 text-sm leading-6 text-muted">
            Add the project URL and publishable key to a local{" "}
            <code>.env.local</code> file, apply the repository migrations, and
            restart the app.
          </p>
        </section>
      </main>
    );
  }

  if (!ctx.user) {
    if (slug.length === 0) {
      return <RoleLoginView role={role} />;
    }
    redirect(`/${role}` as never);
  }

  const currentRoles = ctx.memberships.map((m) => m.role as Role);
  if (!currentRoles.includes(role)) {
    if (slug.length === 0) {
      return (
        <RoleAccountSwitchView
          targetRole={role}
          currentRoles={currentRoles}
          email={ctx.user.email}
        />
      );
    }
    redirect(`${roleLoginUrls[role]}?switch-account=1` as never);
  }

  if (!ctx.profile || ctx.profile.account_status !== "active") {
    redirect("/unauthorized?reason=disabled");
  }

  const access = {
    profile: ctx.profile,
    memberships: ctx.memberships,
    supabase: ctx.supabase,
  };

  const supabase = access.supabase;
  const currentSlug = slug[0];

  let content: React.ReactNode = null;

  if (!currentSlug) {
    // Overview Dashboard
    const data = await getDashboardData(supabase, role, access.profile.id);
    content = (
      <DashboardView
        role={role}
        displayName={access.profile.display_name}
        {...data}
      />
    );
  } else if (
    currentSlug === "leaderboard" &&
    (role === "admin" || role === "teacher")
  ) {
    let myClassIds: string[] | null = null;
    if (role === "teacher") {
      const { data: tLinks } = await supabase
        .from("teacher_class_assignments")
        .select("class_id")
        .eq("teacher_user_id", access.profile.id)
        .eq("is_active", true);
      myClassIds = (tLinks ?? []).map((t) => t.class_id);
    }

    const [
      { data: classes },
      { data: students },
      { data: missions },
      { data: assignments },
      { data: attempts },
      { data: rewardGoals },
    ] = await Promise.all([
      role === "teacher"
        ? myClassIds && myClassIds.length > 0
          ? supabase.from("classes").select("id,name,grade_level").in("id", myClassIds).order("name")
          : Promise.resolve({ data: [] as Row[] })
        : supabase.from("classes").select("id,name,grade_level").order("name"),
      role === "teacher"
        ? myClassIds && myClassIds.length > 0
          ? supabase
              .from("students")
              .select("id,first_name,last_initial,grade_level,class_id,avatar_url,is_active")
              .in("class_id", myClassIds)
              .eq("is_active", true)
              .order("first_name")
          : Promise.resolve({ data: [] as Row[] })
        : supabase
            .from("students")
            .select("id,first_name,last_initial,grade_level,class_id,avatar_url,is_active")
            .eq("is_active", true)
            .order("first_name"),
      role === "teacher"
        ? supabase
            .from("missions")
            .select("id,title")
            .eq("creator_user_id", access.profile.id)
            .order("title")
        : supabase.from("missions").select("id,title").order("title"),
      role === "teacher"
        ? myClassIds && myClassIds.length > 0
          ? supabase.from("mission_assignments").select("id,mission_id,class_id").in("class_id", myClassIds)
          : Promise.resolve({ data: [] as Row[] })
        : supabase.from("mission_assignments").select("id,mission_id,class_id"),
      supabase
        .from("mission_attempts")
        .select("id,student_id,assignment_id,status,stars_earned,started_at,completed_at")
        .order("started_at", { ascending: false }),
      role === "teacher"
        ? myClassIds && myClassIds.length > 0
          ? supabase.from("reward_goals").select("id,class_id,title,current_stars,target_stars,status").in("class_id", myClassIds)
          : Promise.resolve({ data: [] as Row[] })
        : supabase.from("reward_goals").select("id,class_id,title,current_stars,target_stars,status"),
    ]);

    const allowedStudentIds = new Set((students ?? []).map((s) => s.id));
    const scopedAttempts =
      role === "teacher"
        ? (attempts ?? []).filter((a) => allowedStudentIds.has(a.student_id))
        : (attempts ?? []);

    content = (
      <LeaderboardManagementView
        role={role}
        classes={classes ?? []}
        students={students ?? []}
        missions={missions ?? []}
        assignments={assignments ?? []}
        attempts={scopedAttempts}
        rewardGoals={rewardGoals ?? []}
      />
    );
  } else if (
    currentSlug === "assets" &&
    (role === "admin" || role === "teacher" || role === "store")
  ) {
    content = <AssetLibraryView role={role} />;
  } else if (currentSlug === "barcodes" && role !== "admin" && role !== "teacher") {
    // Mission QR codes and the barcode registry are for admins and teachers only.
    // Store managers manage their own product barcodes from the Products page.
    redirect(`/${role}${role === "store" ? "/products" : ""}` as never);
  } else if (currentSlug === "barcodes") {
    let scopedClassIds: string[] | null = null;
    let scopedStoreIds: string[] | null = null;
    if (role === "teacher") {
      const { data: tLinks } = await supabase
        .from("teacher_class_assignments")
        .select("class_id")
        .eq("teacher_user_id", access.profile.id)
        .eq("is_active", true);
      scopedClassIds = (tLinks ?? []).map((t) => t.class_id);
    } else if (role === "store") {
      const { data: sLinks } = await supabase
        .from("store_memberships")
        .select("store_id")
        .eq("user_id", access.profile.id)
        .eq("is_active", true);
      scopedStoreIds = (sLinks ?? []).map((s) => s.store_id);
    }

    const missionsQuery =
      role === "teacher"
        ? supabase
            .from("missions")
            .select(
              "id,title,mission_number,current_version,status,estimated_minutes",
            )
            .eq("creator_user_id", access.profile.id)
            .order("updated_at", { ascending: false })
        : supabase
            .from("missions")
            .select(
              "id,title,mission_number,current_version,status,estimated_minutes",
            )
            .order("updated_at", { ascending: false });

    const studentsQuery =
      role === "teacher"
        ? scopedClassIds && scopedClassIds.length > 0
          ? supabase
              .from("students")
              .select("id,first_name,last_initial,grade_level,class_id,is_active")
              .in("class_id", scopedClassIds)
              .order("first_name")
          : Promise.resolve({ data: [] as any[] })
        : role === "store"
          ? Promise.resolve({ data: [] as any[] })
          : supabase
              .from("students")
              .select("id,first_name,last_initial,grade_level,class_id,is_active")
              .order("first_name");

    const classesQuery =
      role === "teacher"
        ? scopedClassIds && scopedClassIds.length > 0
          ? supabase.from("classes").select("id,name").in("id", scopedClassIds)
          : Promise.resolve({ data: [] as any[] })
        : role === "store"
          ? Promise.resolve({ data: [] as any[] })
          : supabase.from("classes").select("id,name");

    const storesQuery =
      role === "store"
        ? scopedStoreIds && scopedStoreIds.length > 0
          ? supabase
              .from("stores")
              .select("id,name,is_active")
              .in("id", scopedStoreIds)
              .order("name")
          : Promise.resolve({ data: [] as any[] })
        : supabase.from("stores").select("id,name,is_active").order("name");

    const metricsClient = createAdminClient();
    const [
      { data: products },
      { data: rawMissionProducts },
      { data: missions },
      { data: students },
      { data: classes },
      { data: stores },
      { data: sessions },
      { data: checkins },
      { data: attempts },
      { data: assignments },
      { data: runs },
      { data: auditLogs },
    ] = await Promise.all([
      role === "teacher"
        ? Promise.resolve({ data: [] as any[] })
        : supabase
            .from("products")
            .select("id,name,barcode,price,weight_text,category,barcode_symbology")
            .not("barcode", "is", null)
            .order("name"),
      supabase
        .from("mission_products")
        .select("id,name,barcode,price_cents,package_size,mission_id")
        .not("barcode", "is", null)
        .order("name"),
      missionsQuery,
      studentsQuery,
      classesQuery,
      storesQuery,
      metricsClient.from("student_device_sessions").select("student_id,created_at"),
      metricsClient.from("store_checkin_events").select("store_id,occurred_at"),
      supabase
        .from("mission_attempts")
        .select("id,assignment_id,started_at,status"),
      supabase.from("mission_assignments").select("id,mission_id"),
      metricsClient
        .from("mission_runs")
        .select("mission_id,products_scanned,updated_at"),
      metricsClient
        .from("audit_logs")
        .select("action,entity_id,metadata,created_at")
        .in("action", [
          "barcode.scanned",
          "student.login",
          "student.mission_activity",
          "student.mission_completed",
        ]),
    ]);

    const allowedMissionIds = new Set((missions ?? []).map((m) => m.id));
    const missionProducts =
      role === "teacher"
        ? (rawMissionProducts ?? []).filter((mp) => allowedMissionIds.has(mp.mission_id))
        : (rawMissionProducts ?? []);

    const classNameById = new Map((classes ?? []).map((c) => [c.id, c.name]));
    const missionTitleById = new Map(
      (missions ?? []).map((m) => [m.id, m.title]),
    );
    const missionIdByAssignment = new Map(
      (assignments ?? []).map((a) => [a.id, a.mission_id]),
    );

    // 1. Student QR Card usage map (logins)
    const studentUsageMap = new Map<
      string,
      { count: number; lastUsedAt: string | null }
    >();
    for (const sess of sessions ?? []) {
      if (sess.student_id) {
        const prev = studentUsageMap.get(sess.student_id) ?? {
          count: 0,
          lastUsedAt: null,
        };
        studentUsageMap.set(sess.student_id, {
          count: prev.count + 1,
          lastUsedAt: prev.lastUsedAt || sess.created_at || null,
        });
      }
    }
    for (const log of auditLogs ?? []) {
      if (log.action === "student.login" && log.entity_id) {
        const prev = studentUsageMap.get(log.entity_id) ?? {
          count: 0,
          lastUsedAt: null,
        };
        studentUsageMap.set(log.entity_id, {
          count: prev.count + 1,
          lastUsedAt: prev.lastUsedAt || log.created_at || null,
        });
      }
    }

    // 2. Store Check-in QR usage map
    const storeUsageMap = new Map<
      string,
      { count: number; lastUsedAt: string | null }
    >();
    for (const chk of checkins ?? []) {
      if (chk.store_id) {
        const prev = storeUsageMap.get(chk.store_id) ?? {
          count: 0,
          lastUsedAt: null,
        };
        storeUsageMap.set(chk.store_id, {
          count: prev.count + 1,
          lastUsedAt: prev.lastUsedAt || chk.occurred_at || null,
        });
      }
    }

    // 3. Mission QR usage map (launches / attempts)
    const missionUsageMap = new Map<
      string,
      { count: number; lastUsedAt: string | null }
    >();
    for (const att of attempts ?? []) {
      const mid = att.assignment_id
        ? missionIdByAssignment.get(att.assignment_id)
        : null;
      if (mid) {
        const prev = missionUsageMap.get(mid) ?? { count: 0, lastUsedAt: null };
        missionUsageMap.set(mid, {
          count: prev.count + 1,
          lastUsedAt: prev.lastUsedAt || att.started_at || null,
        });
      }
    }
    for (const run of runs ?? []) {
      if (run.mission_id) {
        const prev = missionUsageMap.get(run.mission_id) ?? {
          count: 0,
          lastUsedAt: null,
        };
        missionUsageMap.set(run.mission_id, {
          count: prev.count + 1,
          lastUsedAt: prev.lastUsedAt || run.updated_at || null,
        });
      }
    }
    for (const log of auditLogs ?? []) {
      if (
        (log.action === "student.mission_activity" ||
          log.action === "student.mission_completed") &&
        log.entity_id
      ) {
        const prev = missionUsageMap.get(log.entity_id) ?? {
          count: 0,
          lastUsedAt: null,
        };
        missionUsageMap.set(log.entity_id, {
          count: prev.count + 1,
          lastUsedAt: prev.lastUsedAt || log.created_at || null,
        });
      }
    }

    // 4. Product Barcode usage map (aisle camera scans)
    const barcodeUsageMap = new Map<
      string,
      { count: number; lastUsedAt: string | null }
    >();
    for (const log of auditLogs ?? []) {
      if (log.action === "barcode.scanned") {
        const b = log.entity_id || (log.metadata as any)?.barcode;
        if (b) {
          const prev = barcodeUsageMap.get(b) ?? { count: 0, lastUsedAt: null };
          barcodeUsageMap.set(b, {
            count: prev.count + 1,
            lastUsedAt: prev.lastUsedAt || log.created_at || null,
          });
        }
      }
    }
    for (const run of runs ?? []) {
      if (Array.isArray(run.products_scanned)) {
        for (const scanned of run.products_scanned) {
          if (scanned && typeof scanned === "string") {
            const prev = barcodeUsageMap.get(scanned) ?? {
              count: 0,
              lastUsedAt: null,
            };
            barcodeUsageMap.set(scanned, {
              count: prev.count + 1,
              lastUsedAt: prev.lastUsedAt || run.updated_at || null,
            });
          }
        }
      }
    }

    // Merge and deduplicate product barcodes with real usage metrics
    const barcodeMap = new Map<string, any>();
    for (const p of products ?? []) {
      if (p.barcode) {
        const usage = barcodeUsageMap.get(p.barcode) ||
          barcodeUsageMap.get(p.id) || { count: 0, lastUsedAt: null };
        barcodeMap.set(p.barcode, {
          id: p.id,
          name: p.name,
          barcode: p.barcode,
          price: p.price,
          package_size: p.weight_text,
          category: p.category || "Produce",
          mission_product_id: null,
          usage_count: usage.count,
          last_used_at: usage.lastUsedAt,
        });
      }
    }
    for (const mp of missionProducts ?? []) {
      if (mp.barcode) {
        const prev = barcodeMap.get(mp.barcode);
        const usage = barcodeUsageMap.get(mp.barcode) ||
          barcodeUsageMap.get(mp.id) || { count: 0, lastUsedAt: null };
        barcodeMap.set(mp.barcode, {
          id: prev?.id || mp.id,
          name: mp.name,
          barcode: mp.barcode,
          price: mp.price_cents ? mp.price_cents / 100 : (prev?.price ?? 1.0),
          package_size: mp.package_size || prev?.package_size || "1 each",
          category: prev?.category || "Mission Produce",
          mission_id: mp.mission_id,
          mission_title:
            missionTitleById.get(mp.mission_id) || "Assigned Mission",
          mission_product_id: mp.id,
          usage_count: Math.max(prev?.usage_count || 0, usage.count),
          last_used_at: prev?.last_used_at || usage.lastUsedAt,
        });
      }
    }

    content = (
      <QrBarcodeManagementView
        role={role as "admin" | "teacher" | "store"}
        products={Array.from(barcodeMap.values())}
        missions={(missions ?? []).map((m) => {
          const usage = missionUsageMap.get(m.id) || {
            count: 0,
            lastUsedAt: null,
          };
          return {
            id: m.id,
            title: m.title,
            number: m.mission_number ?? 1,
            version: m.current_version ?? 1,
            status: m.status,
            minutes: m.estimated_minutes ?? 12,
            usage_count: usage.count,
            last_used_at: usage.lastUsedAt,
          };
        })}
        students={(students ?? []).map((s) => {
          const usage = studentUsageMap.get(s.id) || {
            count: 0,
            lastUsedAt: null,
          };
          return {
            id: s.id,
            name: `${s.first_name} ${s.last_initial ?? ""}`.trim(),
            room: classNameById.get(s.class_id) ?? "Kindergarten",
            grade: s.grade_level,
            active: s.is_active,
            usage_count: usage.count,
            last_used_at: usage.lastUsedAt,
          };
        })}
        stores={(stores ?? []).map((st) => {
          const usage = storeUsageMap.get(st.id) || {
            count: 0,
            lastUsedAt: null,
          };
          return {
            id: st.id,
            name: st.name,
            active: st.is_active,
            usage_count: usage.count,
            last_used_at: usage.lastUsedAt,
          };
        })}
      />
    );
  } else if (role === "admin") {
    if (["users", "students", "schools", "classes", "stores", "reports"].includes(currentSlug)) {
      const [
        { data: profiles },
        { data: memberships },
        { data: students },
        { data: schools },
        { data: classes },
        { data: stores },
        { data: rewards },
        { data: parentLinks },
        { data: teacherLinks },
        { data: storeLinks },
        { data: schoolStoreLinks },
      ] = await Promise.all([
        supabase
          .from("profiles")
          .select("id,display_name,account_status,avatar_url")
          .order("display_name"),
        supabase.from("role_memberships").select("user_id,role"),
        supabase
          .from("students")
          .select(
            "id,first_name,last_initial,grade_level,school_id,class_id,parent_invite_code,card_code,is_active,avatar_url",
          )
          .order("first_name"),
        supabase.from("schools").select("*").order("name"),
        supabase
          .from("classes")
          .select(
            "id,school_id,name,grade_level,school_year,reward_title,confirmed_stars,target_stars,is_active",
          )
          .order("grade_level"),
        supabase
          .from("stores")
          .select(
            "id,name,contact_email,address,representative_name,business_hours,is_active,logo_url",
          )
          .order("name"),
        supabase
          .from("reward_goals")
          .select(
            "id,title,current_stars,target_stars,status,class_id,store_id",
          )
          .order("created_at", { ascending: false }),
        supabase
          .from("parent_student_relationships")
          .select("parent_user_id,student_id,is_active"),
        supabase
          .from("teacher_class_assignments")
          .select("teacher_user_id,class_id,is_active"),
        supabase
          .from("store_memberships")
          .select("user_id,store_id,is_active"),
        supabase
          .from("school_store_partnerships")
          .select("school_id,store_id,is_active"),
      ]);

      let resolvedProfiles: Row[] | null = profiles as Row[] | null;
      if (!resolvedProfiles) {
        const { data: fb } = await supabase
          .from("profiles")
          .select("id,display_name,account_status")
          .order("display_name");
        resolvedProfiles = fb as Row[] | null;
      }
      let resolvedStudents: Row[] | null = students as Row[] | null;
      if (!resolvedStudents) {
        const { data: fb } = await supabase
          .from("students")
          .select(
            "id,first_name,last_initial,grade_level,school_id,class_id,parent_invite_code,card_code,is_active",
          )
          .order("first_name");
        resolvedStudents = fb as Row[] | null;
      }
      let resolvedStores: Row[] | null = stores as Row[] | null;
      if (!resolvedStores) {
        const { data: fb } = await supabase
          .from("stores")
          .select(
            "id,name,contact_email,address,representative_name,business_hours,is_active",
          )
          .order("name");
        resolvedStores = fb as Row[] | null;
      }

      const roleByUser = new Map(
        (memberships ?? []).map((m) => [m.user_id, m.role]),
      );
      const className = new Map((classes ?? []).map((c) => [c.id, c.name]));
      const classById = new Map((classes ?? []).map((c) => [c.id, c]));
      const schoolNameById = new Map((schools ?? []).map((school) => [school.id, school.name]));
      const profileNameById = new Map(
        (resolvedProfiles ?? []).map((p) => [p.id, p.display_name]),
      );

      // Active parent link lookup
      const parentMap = new Map<string, { parentId: string; parentName: string }[]>();
      for (const link of parentLinks ?? []) {
        if (link.is_active && link.student_id) {
          const studentParents = parentMap.get(link.student_id) ?? [];
          studentParents.push({
            parentId: link.parent_user_id,
            parentName:
              profileNameById.get(link.parent_user_id) ?? "Linked Parent",
          });
          parentMap.set(link.student_id, studentParents);
        }
      }

      // Teacher assignment lookup
      const teacherMap = new Map<string, string>();
      for (const link of teacherLinks ?? []) {
        if (link.is_active && link.class_id) {
          teacherMap.set(
            link.class_id,
            profileNameById.get(link.teacher_user_id) ?? "Assigned Teacher",
          );
        }
      }

      const teacherAssignmentByUser = new Map<string, string>();
      for (const link of teacherLinks ?? []) {
        if (link.is_active && link.teacher_user_id && !teacherAssignmentByUser.has(link.teacher_user_id)) {
          teacherAssignmentByUser.set(link.teacher_user_id, link.class_id);
        }
      }
      const storeAssignmentByUser = new Map<string, string>();
      for (const link of storeLinks ?? []) {
        if (link.is_active && link.user_id && !storeAssignmentByUser.has(link.user_id)) {
          storeAssignmentByUser.set(link.user_id, link.store_id);
        }
      }
      const schoolsByStore = new Map<string, string[]>();
      for (const link of schoolStoreLinks ?? []) {
        if (link.is_active && link.store_id && link.school_id) {
          const linkedSchools = schoolsByStore.get(link.store_id) ?? [];
          linkedSchools.push(link.school_id);
          schoolsByStore.set(link.store_id, linkedSchools);
        }
      }

      const enrichedProfiles = (resolvedProfiles ?? []).map((p) => {
        const role = roleByUser.get(p.id) ?? "—";
        const assignedClassId = teacherAssignmentByUser.get(p.id) ?? null;
        const assignedStoreId = storeAssignmentByUser.get(p.id) ?? null;
        const assignedSchoolId = assignedClassId ? classById.get(assignedClassId)?.school_id ?? null : null;
        return {
          ...p,
          role,
          assigned_class_id: assignedClassId,
          assigned_school_id: assignedSchoolId,
          assigned_store_id: assignedStoreId,
          assignment_label: role === "teacher"
            ? `${assignedSchoolId ? schoolNameById.get(assignedSchoolId) ?? "School" : "Unassigned school"} · ${assignedClassId ? className.get(assignedClassId) ?? "Classroom" : "Unassigned classroom"}`
            : role === "store"
              ? (resolvedStores ?? []).find((store) => store.id === assignedStoreId)?.name ?? "Unassigned store"
              : role === "parent" ? "Linked learners managed in Students" : "Organization administrator",
        };
      });

      const enrichedStudents = (resolvedStudents ?? []).map((st) => {
        const linkedParents = parentMap.get(st.id) ?? [];
        const parentInfo = linkedParents[0];
        return {
          ...st,
          class_name: className.get(st.class_id) ?? "Unassigned",
          linked_parent_id: parentInfo?.parentId ?? null,
          linked_parent_name: parentInfo?.parentName ?? null,
          linked_parents: linkedParents,
        };
      });

      const enrichedClasses = (classes ?? []).map((c) => ({
        ...c,
        school_name: schoolNameById.get(c.school_id) ?? "School",
        assigned_teacher: teacherMap.get(c.id) ?? "Not assigned yet",
        enrolled_count: (resolvedStudents ?? []).filter(
          (st) => st.class_id === c.id && st.is_active,
        ).length,
      }));

      const enrichedStores = (resolvedStores ?? []).map((store) => {
        const partnerSchoolIds = schoolsByStore.get(store.id) ?? [];
        return {
          ...store,
          partner_school_ids: partnerSchoolIds,
          partner_school_names: partnerSchoolIds.map((schoolId) => schoolNameById.get(schoolId)).filter(Boolean),
        };
      });

      if (currentSlug === "reports") {
        const activityResults = await loadActivityResultsFor(supabase, {});
        content = (
          <AdminReportsView
            activityResults={activityResults}
            schools={schools ?? []}
            classes={enrichedClasses}
            students={enrichedStudents}
            stores={enrichedStores}
            rewards={rewards ?? []}
            profiles={enrichedProfiles}
          />
        );
      } else {
        content = (
          <AdminManagementView
            slug={currentSlug}
            profiles={enrichedProfiles}
            students={enrichedStudents}
            schools={schools ?? []}
            classes={enrichedClasses}
            stores={enrichedStores}
            rewards={rewards ?? []}
          />
        );
      }
    } else if (currentSlug === "settings") {
      const { data: orgs } = await supabase
        .from("organizations")
        .select("*")
        .order("name");
      content = <AdminSettingsView organizations={orgs ?? []} />;
    } else if (currentSlug === "notifications") {
      content = <PushNotificationsView role="admin" />;
    } else if (
      ["legal", "deletion-requests", "audit-logs"].includes(currentSlug)
    ) {
      content = (
        <AdminLegalView
          slug={currentSlug as "legal" | "deletion-requests" | "audit-logs"}
          supabase={supabase}
        />
      );
    } else if (currentSlug === "library") {
      // Auto-synchronize any published missions whose sharing status was pending
      await supabase
        .from("missions")
        .update({ sharing_status: "approved" })
        .eq("status", "published")
        .in("sharing_status", ["submitted", "draft"]);

      const [
        { data: missions },
        { data: attempts },
        { data: assignments },
        { data: students },
        { data: classes },
        { data: stores },
        { data: reviews },
        { data: studentAssignments },
      ] = await Promise.all([
        supabase
          .from("missions")
          .select("*")
          .order("updated_at", { ascending: false }),
        supabase
          .from("mission_attempts")
          .select("*")
          .order("started_at", { ascending: false }),
        supabase.from("mission_assignments").select("*"),
        supabase
          .from("students")
          .select("id,first_name,last_initial,grade_level,class_id,avatar_url"),
        supabase.from("classes").select("id,name,grade_level"),
        supabase.from("stores").select("id,name"),
        supabase
          .from("mission_reviews")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase.from("mission_student_assignments").select("*"),
      ]);

      content = (
        <MissionLibraryView
          missions={missions ?? []}
          attempts={attempts ?? []}
          assignments={assignments ?? []}
          students={students ?? []}
          studentAssignments={studentAssignments ?? []}
          classes={classes ?? []}
          stores={stores ?? []}
          reviews={reviews ?? []}
          role="admin"
        />
      );
    } else if (
      currentSlug === "missions" &&
      query.tab === "builder" &&
      !requestedMissionId
    ) {
      const [{ data: missions }, { data: stores }, { data: classes }, { data: students }] =
        await Promise.all([
          supabase
            .from("missions")
            .select("id,title,mission_number,status,sharing_status")
            .order("updated_at", { ascending: false }),
          supabase.from("stores").select("id,name").order("name"),
          supabase.from("classes").select("id,name,grade_level").order("name"),
          supabase
            .from("students")
            .select("id,first_name,last_initial,grade_level,class_id")
            .order("first_name"),
        ]);

      content = (
        <MissionBuilderStartView
          role="admin"
          missions={missions ?? []}
          stores={stores ?? []}
          classes={classes ?? []}
          students={students ?? []}
        />
      );
    } else if (currentSlug === "missions" && requestedMissionId) {
      let mission: Row;
      if (requestedMissionId) {
        const { data: m } = await supabase
          .from("missions")
          .select("*")
          .eq("id", requestedMissionId)
          .single();

        mission = m || {
          id: requestedMissionId,
          title: "Custom Grocery Mission",
          description: "Standards-aligned learning mission",
          grade_min: 0,
          grade_max: 2,
          estimated_minutes: 12,
          stars: 5,
          status: "draft",
          sharing_status: "private",
        };
      } else {
        const { data: missions } = await supabase
          .from("missions")
          .select("*")
          .order("updated_at", { ascending: false })
          .limit(1);

        mission = missions?.[0] || {
          id: "00000000-0000-0000-0000-000000000051",
          title: "Fruit & Veggie Hunt",
          description: "A little shopping. A lot of discovery!",
          grade_min: 0,
          grade_max: 2,
          estimated_minutes: 12,
          stars: 5,
          status: "published",
          sharing_status: "approved",
        };
      }

      const [
        { data: allMissions },
        { data: versions },
        { data: products },
        { data: assets },
        { data: stores },
        { data: classes },
        { data: reviews },
        { data: students },
        { data: studentAssignments },
      ] = await Promise.all([
        supabase
          .from("missions")
          .select("id,title,mission_number,status,sharing_status")
          .order("updated_at", { ascending: false }),
        supabase
          .from("mission_versions")
          .select("id")
          .eq("mission_id", mission.id)
          .limit(1),
        supabase
          .from("mission_products")
          .select("*")
          .eq("mission_id", mission.id)
          .order("order_index"),
        supabase
          .from("mission_assets")
          .select("*")
          .or(`mission_id.eq.${mission.id},mission_id.is.null`),
        supabase.from("stores").select("id,name").order("name"),
        supabase.from("classes").select("id,name,grade_level").order("name"),
        supabase
          .from("mission_reviews")
          .select("*")
          .eq("mission_id", mission.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("students")
          .select("id,first_name,last_initial,grade_level,class_id,avatar_url"),
        supabase
          .from("mission_student_assignments")
          .select("*")
          .eq("mission_id", mission.id),
      ]);

      const versionId = versions?.[0]?.id;
      let stages: Row[] = [];
      let questionsByStage: Record<string, Row[]> = {};

      if (versionId) {
        const { data: stagesData } = await supabase
          .from("mission_stages")
          .select("*")
          .eq("mission_version_id", versionId)
          .order("stage_order");

        stages = stagesData ?? [];

        if (stages.length > 0) {
          const stageIds = stages.map((s) => s.id);
          const { data: questions } = await supabase
            .from("mission_questions")
            .select("*")
            .in("stage_id", stageIds)
            .order("question_order");

          for (const q of questions ?? []) {
            if (!questionsByStage[q.stage_id])
              questionsByStage[q.stage_id] = [];
            questionsByStage[q.stage_id].push(q);
          }
        }
      }

      content = (
        <main className="page-shell">
          <MissionBuilderView
            mission={mission}
            storeCatalog={await getStoreCatalog(mission.store_id)}
            stages={stages}
            questionsByStage={questionsByStage}
            products={products ?? []}
            assets={assets ?? []}
            stores={stores ?? []}
            allMissions={allMissions ?? []}
            classes={classes ?? []}
            students={students ?? []}
            studentAssignments={studentAssignments ?? []}
            reviews={reviews ?? []}
            role="admin"
          />
        </main>
      );
    } else {
      content = <AdminSectionView slug={currentSlug} supabase={supabase} />;
    }
  } else if (role === "parent") {
    if (
      ["children", "progress", "recordings", "leaderboard"].includes(
        currentSlug,
      )
    ) {
      // Strictly scope parent portal data to this parent's own linked children
      const { data: parentLinks } = await supabase
        .from("parent_student_relationships")
        .select("student_id,student:students(class_id)")
        .eq("parent_user_id", access.profile.id);
      const linkedStudentIds = (parentLinks ?? []).map((l) => l.student_id);
      const linkedClassIdList = [
        ...new Set(
          (parentLinks ?? [])
            .map((l) => {
              const st = (l as { student?: { class_id?: string | null } | { class_id?: string | null }[] | null }).student;
              return (Array.isArray(st) ? st[0]?.class_id : st?.class_id) ?? null;
            })
            .filter((id): id is string => Boolean(id)),
        ),
      ];

      const [
        { data: students },
        { data: assignments },
        { data: attempts },
        { data: recordings },
        { data: rewardGoals },
        { data: classes },
        { data: schools },
        { data: attemptsLog },
      ] = linkedStudentIds.length > 0
        ? await Promise.all([
            supabase
              .from("students")
              .select(
                "id,first_name,last_initial,grade_level,class_id,parent_invite_code,card_code,is_active,avatar_url",
              )
              .in("id", linkedStudentIds)
              .order("first_name"),
            supabase
              .from("mission_assignments")
              .select(
                "id,status,available_at,due_at,class_id,mission:missions(id,title,description,estimated_minutes),class:classes(id,name,grade_level)",
              )
              .in("class_id", linkedClassIdList.length ? linkedClassIdList : ["00000000-0000-0000-0000-000000000000"])
              .order("created_at", { ascending: false }),
            supabase
              .from("mission_attempts")
              .select(
                "id,student_id,status,completed_at,stars_earned,assignment_id,started_at",
              )
              .in("student_id", linkedStudentIds)
              .order("started_at", { ascending: false }),
            supabase
              .from("reading_recordings")
              .select(
                "id,student_id,storage_path,review_status,reviewer_feedback,recorded_at",
              )
              .in("student_id", linkedStudentIds)
              .eq("review_status", "reviewed")
              .order("recorded_at", { ascending: false }),
            supabase
              .from("reward_goals")
              .select("id,class_id,title,current_stars,target_stars,status")
              .in("class_id", linkedClassIdList.length ? linkedClassIdList : ["00000000-0000-0000-0000-000000000000"]),
            supabase.from("classes").select("id,name,school_id,grade_level"),
            supabase.from("schools").select("id,name"),
            supabase
              .from("question_attempts")
              .select("id,student_id,mission_id,question_id,prompt,choice,is_correct,created_at")
              .in("student_id", linkedStudentIds)
              .not("choice", "like", "budget|%")
              .not("choice", "like", "sight|%")
              .neq("choice", "done")
              .order("created_at", { ascending: false })
              .limit(20),
          ])
        : [
            { data: [] },
            { data: [] },
            { data: [] },
            { data: [] },
            { data: [] },
            { data: [] },
            { data: [] },
            { data: [] },
          ];

      // Question text is not stored on attempt rows: look it up (lesson text only).
      const attemptQuestionIds = [...new Set(((attemptsLog as Row[] | null) ?? []).map((q) => String(q.question_id)))].filter(
        (id) => /^[0-9a-f-]{36}$/i.test(id)
      );
      const [{ data: questionTexts }, childActivityResults, signedRecordingUrls] = await Promise.all([
        attemptQuestionIds.length
          ? createAdminClient().from("mission_questions").select("id,prompt_text").in("id", attemptQuestionIds)
          : Promise.resolve({ data: [] as { id: string; prompt_text: string | null }[] }),
        linkedStudentIds.length
          ? loadActivityResultsFor(supabase, { studentIds: linkedStudentIds })
          : Promise.resolve(undefined),
        (async () => {
          const paths = (recordings ?? []).map((r) => r.storage_path).filter((p): p is string => Boolean(p));
          if (!paths.length) return new Map<string, string>();
          try {
            const { data } = await supabase.storage.from("reading-recordings").createSignedUrls(paths, 3600);
            return new Map((data ?? []).filter((d) => d.signedUrl && d.path).map((d) => [String(d.path), String(d.signedUrl)]));
          } catch {
            return new Map<string, string>();
          }
        })(),
      ]);
      const promptById = new Map((questionTexts ?? []).map((q) => [String(q.id), String(q.prompt_text ?? "")]));
      const answerLog = ((attemptsLog as Row[] | null) ?? []).map((q) => ({
        ...q,
        prompt: q.prompt || promptById.get(String(q.question_id)) || "Mission question",
      }));

      const teacherStudents: Row[] = (students as Row[] | null) ?? [];
      const linkedClassIds = new Set(teacherStudents.map((st) => st.class_id).filter(Boolean));
      const scopedAssignments = (assignments ?? []).filter((a: Row) => linkedClassIds.has(a.class_id));
      const scopedRewardGoals = (rewardGoals ?? []).filter((rg: Row) => linkedClassIds.has(rg.class_id));

      const classById = new Map((classes ?? []).map((c) => [c.id, c]));
      const schoolById = new Map((schools ?? []).map((s) => [s.id, s.name]));

      const enrichedStudents = (teacherStudents ?? []).map((st) => {
        const cls = classById.get(st.class_id);
        const schoolName = cls?.school_id
          ? schoolById.get(cls.school_id)
          : "Oak Grove Elementary";
        return {
          ...st,
          class_name: cls?.name ?? "Kindergarten A",
          school_name: schoolName ?? "Oak Grove Elementary",
        };
      });

      // Generate signed URLs for recordings if available
      const recordingsWithUrls = (recordings ?? []).map((rec) => ({
        ...rec,
        playback_url: (rec.storage_path && signedRecordingUrls.get(rec.storage_path)) || "/sample-reading-recording.wav",
      }));

      content = (
        <ParentPortalView
          slug={
            currentSlug as
              "children" | "progress" | "recordings" | "leaderboard"
          }
          students={enrichedStudents}
          assignments={scopedAssignments}
          attempts={attempts ?? []}
          recordings={recordingsWithUrls}
          rewardGoals={scopedRewardGoals}
          questionAttempts={answerLog}
          activityResults={childActivityResults}
        />
      );
    } else {
      content = (
        <RoleSectionView role={role} slug={currentSlug} supabase={supabase} />
      );
    }
  } else if (role === "teacher") {
    if (currentSlug === "notifications") {
      content = <PushNotificationsView role="teacher" />;
    } else if (currentSlug === "library") {
      // Auto-synchronize any published missions whose sharing status was pending
      await supabase
        .from("missions")
        .update({ sharing_status: "approved" })
        .eq("creator_user_id", access.profile.id)
        .eq("status", "published")
        .in("sharing_status", ["submitted", "draft"]);

      // Strictly scope teacher's library to their own created missions & assigned classes
      const { data: teacherLinks } = await supabase
        .from("teacher_class_assignments")
        .select("class_id")
        .eq("teacher_user_id", access.profile.id)
        .eq("is_active", true);
      const myClassIds = (teacherLinks ?? []).map((t) => t.class_id);

      const [
        { data: missions },
        { data: attempts },
        { data: assignments },
        { data: students },
        { data: classes },
        { data: stores },
        { data: reviews },
        { data: studentAssignments },
      ] = await Promise.all([
        supabase
          .from("missions")
          .select("*")
          .eq("creator_user_id", access.profile.id)
          .order("updated_at", { ascending: false }),
        supabase
          .from("mission_attempts")
          .select("*")
          .order("started_at", { ascending: false }),
        myClassIds.length
          ? supabase.from("mission_assignments").select("*").in("class_id", myClassIds)
          : Promise.resolve({ data: [] }),
        myClassIds.length
          ? supabase
              .from("students")
              .select("id,first_name,last_initial,grade_level,class_id,avatar_url")
              .in("class_id", myClassIds)
          : Promise.resolve({ data: [] }),
        myClassIds.length
          ? supabase.from("classes").select("id,name,grade_level").in("id", myClassIds)
          : Promise.resolve({ data: [] }),
        supabase.from("stores").select("id,name"),
        supabase
          .from("mission_reviews")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase.from("mission_student_assignments").select("*"),
      ]);

      const myMissionIds = new Set((missions ?? []).map((m) => m.id));
      const myStudentIds = new Set((students ?? []).map((s) => s.id));

      content = (
        <MissionLibraryView
          missions={missions ?? []}
          attempts={(attempts ?? []).filter((a) => myStudentIds.has(a.student_id))}
          assignments={(assignments ?? []).filter((a) => myMissionIds.has(a.mission_id))}
          students={students ?? []}
          studentAssignments={(studentAssignments ?? []).filter((sa) => myMissionIds.has(sa.mission_id))}
          classes={classes ?? []}
          stores={stores ?? []}
          reviews={(reviews ?? []).filter((r) => myMissionIds.has(r.mission_id))}
          role="teacher"
        />
      );
    } else if (currentSlug === "missions" && !requestedMissionId) {
      const { data: teacherLinks } = await supabase
        .from("teacher_class_assignments")
        .select("class_id")
        .eq("teacher_user_id", access.profile.id)
        .eq("is_active", true);
      const myClassIds = (teacherLinks ?? []).map((t) => t.class_id);

      const [{ data: missions }, { data: stores }, { data: classes }, { data: students }] =
        await Promise.all([
          supabase
            .from("missions")
            .select("id,title,mission_number,status,sharing_status")
            .eq("creator_user_id", access.profile.id)
            .order("updated_at", { ascending: false }),
          supabase.from("stores").select("id,name").order("name"),
          myClassIds.length
            ? supabase.from("classes").select("id,name,grade_level").in("id", myClassIds).order("name")
            : Promise.resolve({ data: [] }),
          myClassIds.length
            ? supabase
                .from("students")
                .select("id,first_name,last_initial,grade_level,class_id")
                .in("class_id", myClassIds)
                .order("first_name")
            : Promise.resolve({ data: [] }),
        ]);

      content = (
        <MissionBuilderStartView
          role="teacher"
          missions={missions ?? []}
          stores={stores ?? []}
          classes={classes ?? []}
          students={students ?? []}
        />
      );
    } else if (currentSlug === "missions") {
      const { data: teacherLinks } = await supabase
        .from("teacher_class_assignments")
        .select("class_id")
        .eq("teacher_user_id", access.profile.id)
        .eq("is_active", true);
      const myClassIds = (teacherLinks ?? []).map((t) => t.class_id);

      // Find the teacher's own mission to edit
      let mission: Row;
      if (requestedMissionId) {
        const { data: m } = await supabase
          .from("missions")
          .select("*")
          .eq("id", requestedMissionId)
          .eq("creator_user_id", access.profile.id)
          .single();

        mission = m || {
          id: requestedMissionId,
          title: "Custom Grocery Mission",
          description: "Standards-aligned learning mission",
          grade_min: 0,
          grade_max: 2,
          estimated_minutes: 12,
          stars: 5,
          status: "draft",
          sharing_status: "private",
        };
      } else {
        const { data: missions } = await supabase
          .from("missions")
          .select("*")
          .eq("creator_user_id", access.profile.id)
          .order("updated_at", { ascending: false })
          .limit(1);

        mission = missions?.[0] || {
          id: "00000000-0000-0000-0000-000000000051",
          title: "Fruit & Veggie Hunt",
          description: "A little shopping. A lot of discovery!",
          grade_min: 0,
          grade_max: 2,
          estimated_minutes: 12,
          stars: 5,
          status: "published",
          sharing_status: "approved",
        };
      }

      const [
        { data: allMissions },
        { data: versions },
        { data: products },
        { data: assets },
        { data: stores },
        { data: classes },
        { data: reviews },
        { data: students },
        { data: studentAssignments },
      ] = await Promise.all([
        supabase
          .from("missions")
          .select("id,title,mission_number,status,sharing_status")
          .eq("creator_user_id", access.profile.id)
          .order("updated_at", { ascending: false }),
        supabase
          .from("mission_versions")
          .select("id")
          .eq("mission_id", mission.id)
          .limit(1),
        supabase
          .from("mission_products")
          .select("*")
          .eq("mission_id", mission.id)
          .order("order_index"),
        supabase
          .from("mission_assets")
          .select("*")
          .or(`mission_id.eq.${mission.id},mission_id.is.null`),
        supabase.from("stores").select("id,name").order("name"),
        myClassIds.length
          ? supabase.from("classes").select("id,name,grade_level").in("id", myClassIds).order("name")
          : Promise.resolve({ data: [] }),
        supabase
          .from("mission_reviews")
          .select("*")
          .eq("mission_id", mission.id)
          .order("created_at", { ascending: false }),
        myClassIds.length
          ? supabase
              .from("students")
              .select("id,first_name,last_initial,grade_level,class_id,avatar_url")
              .in("class_id", myClassIds)
          : Promise.resolve({ data: [] }),
        supabase
          .from("mission_student_assignments")
          .select("*")
          .eq("mission_id", mission.id),
      ]);

      const versionId = versions?.[0]?.id;
      let stages: Row[] = [];
      let questionsByStage: Record<string, Row[]> = {};

      if (versionId) {
        const { data: stagesData } = await supabase
          .from("mission_stages")
          .select("*")
          .eq("mission_version_id", versionId)
          .order("stage_order");

        stages = stagesData ?? [];

        if (stages.length > 0) {
          const stageIds = stages.map((s) => s.id);
          const { data: questions } = await supabase
            .from("mission_questions")
            .select("*")
            .in("stage_id", stageIds)
            .order("question_order");

          for (const q of questions ?? []) {
            if (!questionsByStage[q.stage_id])
              questionsByStage[q.stage_id] = [];
            questionsByStage[q.stage_id].push(q);
          }
        }
      }

      content = (
        <main className="page-shell">
          <MissionBuilderView
            mission={mission}
            storeCatalog={await getStoreCatalog(mission.store_id)}
            stages={stages}
            questionsByStage={questionsByStage}
            products={products ?? []}
            assets={assets ?? []}
            stores={stores ?? []}
            allMissions={allMissions ?? []}
            classes={classes ?? []}
            students={students ?? []}
            studentAssignments={studentAssignments ?? []}
            reviews={reviews ?? []}
            role="teacher"
          />
        </main>
      );
    } else if (currentSlug === "classes") {
      const { data: teacherLinks } = await supabase
        .from("teacher_class_assignments")
        .select("class_id")
        .eq("teacher_user_id", access.profile.id)
        .eq("is_active", true);
      const myClassIds = (teacherLinks ?? []).map((t) => t.class_id);

      const [
        { data: classes },
        { data: students },
        { data: missions },
        { data: stores },
        { data: assignments },
        { data: rewardGoals },
      ] = await Promise.all([
        myClassIds.length
          ? supabase
              .from("classes")
              .select(
                "id,name,grade_level,school_year,reward_title,confirmed_stars,target_stars",
              )
              .in("id", myClassIds)
              .order("grade_level")
          : Promise.resolve({ data: [] as any[] }),
        myClassIds.length
          ? supabase
              .from("students")
              .select("id,class_id,first_name,last_initial,grade_level,is_active")
              .in("class_id", myClassIds)
          : Promise.resolve({ data: [] as any[] }),
        supabase
          .from("missions")
          .select("id,title,grade_min,grade_max,status,sharing_status")
          .eq("creator_user_id", access.profile.id)
          .order("title"),
        supabase.from("stores").select("id,name").order("name"),
        myClassIds.length
          ? supabase
              .from("mission_assignments")
              .select(
                "id,class_id,mission_id,status,available_at,due_at,mission:missions(title)",
              )
              .in("class_id", myClassIds)
              .order("created_at", { ascending: false })
          : Promise.resolve({ data: [] as any[] }),
        myClassIds.length
          ? supabase
              .from("reward_goals")
              .select("id,class_id,title,current_stars,target_stars,status")
              .in("class_id", myClassIds)
          : Promise.resolve({ data: [] as any[] }),
      ]);

      content = (
        <TeacherClassesView
          classes={classes ?? []}
          students={students ?? []}
          missions={missions ?? []}
          stores={stores ?? []}
          assignments={assignments ?? []}
          rewardGoals={rewardGoals ?? []}
        />
      );
    } else if (currentSlug === "students") {
      content = <TeacherStudentManageView supabase={supabase} teacherUserId={access.profile.id} />;
    } else {
      content = (
        <RoleSectionView role={role} slug={currentSlug} supabase={supabase} />
      );
    }
  } else if (role === "store") {
    if (currentSlug === "check-in") {
      content = <StoreCheckinView supabase={supabase} />;
    } else if (currentSlug === "products") {
      content = <StoreProductsView supabase={supabase} />;
    } else if (
      [
        "participation",
        "rewards",
        "profile",
        "notifications",
        "settings",
      ].includes(currentSlug)
    ) {
      content = (
        <StoreOperationsView
          slug={
            currentSlug as
              | "participation"
              | "rewards"
              | "profile"
              | "notifications"
              | "settings"
          }
          supabase={supabase}
          profileName={access.profile.display_name}
        />
      );
    } else {
      content = (
        <RoleSectionView role={role} slug={currentSlug} supabase={supabase} />
      );
    }
  } else {
    content = <SectionView role={role} slug={currentSlug} />;
  }

  return <>{content}</>;
}
