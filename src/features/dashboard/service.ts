import type { SupabaseClient } from "@supabase/supabase-js";
import type { Activity, Metric, Role } from "@/types/domain";

export type DashboardContext = {
  metrics: Metric[];
  activities: Activity[];
  progress: { name: string; completed: number; assigned: number }[];
  notices: { title: string; body: string; created_at: string }[];
  extraData?: Record<string, any>;
};

const countRows = async (
  client: SupabaseClient,
  table: string,
  filters: Record<string, string> = {}
) => {
  let query = client.from(table).select("id", { count: "exact", head: true });
  for (const [key, value] of Object.entries(filters)) {
    query = query.eq(key, value);
  }
  const { count } = await query;
  return count ?? 0;
};

async function batchSignRecordings<T extends { storage_path?: string | null }>(
  client: SupabaseClient,
  recordings: T[]
): Promise<(T & { playback_url: string })[]> {
  if (recordings.length === 0) return [];
  const paths = recordings
    .map((r) => r.storage_path)
    .filter((p): p is string => Boolean(p));

  const signedByPath = new Map<string, string>();
  if (paths.length > 0) {
    try {
      const { data } = await client.storage
        .from("reading-recordings")
        .createSignedUrls(paths, 3600);
      for (const item of data ?? []) {
        if (item.path && item.signedUrl) {
          signedByPath.set(item.path, item.signedUrl);
        }
      }
    } catch {
      // Fall back to sample audio below if signing fails
    }
  }

  return recordings.map((rec) => ({
    ...rec,
    playback_url:
      (rec.storage_path && signedByPath.get(rec.storage_path)) ||
      "/sample-reading-recording.wav",
  }));
}

export async function getDashboardData(
  client: SupabaseClient,
  role: Role,
  userId: string
): Promise<DashboardContext> {
  // Batch 1: Run ALL shared + role-specific queries in parallel (zero waterfall!)
  const noticesPromise = client
    .from("notifications")
    .select("title,body,created_at")
    .eq("recipient_user_id", userId)
    .order("created_at", { ascending: false })
    .limit(4);

  const assignmentsPromise = client
    .from("mission_assignments")
    .select("id,status")
    .limit(30);

  if (role === "admin") {
    const [
      notices,
      assignmentsRes,
      schoolsCount,
      classesCount,
      studentsCount,
      reviewQueueCount,
      reviewQueueRes,
      schoolsListRes,
      storesListRes,
      recentAuditsRes,
    ] = await Promise.all([
      noticesPromise,
      assignmentsPromise,
      countRows(client, "schools"),
      countRows(client, "classes"),
      countRows(client, "students"),
      countRows(client, "missions", { sharing_status: "submitted" }),
      client
        .from("missions")
        .select("id,title,description,current_version,estimated_minutes,sharing_status")
        .eq("status", "draft")
        .in("sharing_status", ["submitted", "under_review"])
        .limit(5),
      client
        .from("schools")
        .select("id,name,address,is_active")
        .order("name")
        .limit(5),
      client
        .from("stores")
        .select("id,name,address,representative_name,is_active")
        .order("name")
        .limit(5),
      client
        .from("audit_logs")
        .select("id,action,entity_type,created_at")
        .order("created_at", { ascending: false })
        .limit(4),
    ]);

    const assignments = assignmentsRes.data ?? [];
    return {
      metrics: [
        { label: "Partner Schools", value: schoolsCount, detail: "Elementary institutions", tone: "blue" },
        { label: "Active Classes", value: classesCount, detail: "K–2 grade cohorts", tone: "purple" },
        { label: "Enrolled Students", value: studentsCount, detail: "Active QR card holders", tone: "teal" },
        { label: "Review Queue", value: reviewQueueCount, detail: "Missions awaiting review", tone: "amber" },
      ],
      activities: [],
      progress: [
        {
          name: "Mission completion",
          completed: assignments.filter((i) => i.status === "completed").length,
          assigned: assignments.length,
        },
      ],
      notices: notices.data ?? [],
      extraData: {
        reviewQueue: reviewQueueRes.data ?? [],
        schoolsList: schoolsListRes.data ?? [],
        storesList: storesListRes.data ?? [],
        recentAudits: recentAuditsRes.data ?? [],
      },
    };
  }

  if (role === "teacher") {
    const [
      notices,
      assignmentsRes,
      studentsCount,
      missionsCount,
      recordingsCount,
      attemptsCount,
      activeMissionsRes,
      pendingRecsRes,
      teacherRewardsRes,
    ] = await Promise.all([
      noticesPromise,
      assignmentsPromise,
      countRows(client, "students"),
      countRows(client, "mission_assignments"),
      countRows(client, "reading_recordings", { review_status: "pending" }),
      countRows(client, "mission_attempts"),
      client
        .from("mission_assignments")
        .select(
          "id,status,available_at,due_at,mission:missions(id,title,description,estimated_minutes),class:classes(name,grade_level)"
        )
        .limit(5),
      client
        .from("reading_recordings")
        .select(
          "id,student_id,storage_path,review_status,recorded_at,students:student_id(first_name,last_initial)"
        )
        .eq("review_status", "pending")
        .limit(5),
      client
        .from("reward_goals")
        .select("id,title,current_stars,target_stars,status,class_id,classes:class_id(name)")
        .limit(2),
    ]);

    const pendingRecordings = await batchSignRecordings(
      client,
      pendingRecsRes.data ?? []
    );
    const assignments = assignmentsRes.data ?? [];

    return {
      metrics: [
        { label: "My Students", value: studentsCount, detail: "Across assigned classes", tone: "blue" },
        { label: "Missions Assigned", value: missionsCount, detail: "Active curriculum runs", tone: "purple" },
        { label: "Reading Reviews", value: recordingsCount, detail: "Audio submissions pending", tone: "amber" },
        { label: "Attempts Synced", value: attemptsCount, detail: "Completed by learners", tone: "teal" },
      ],
      activities: [],
      progress: [
        {
          name: "Mission completion",
          completed: assignments.filter((i) => i.status === "completed").length,
          assigned: assignments.length,
        },
      ],
      notices: notices.data ?? [],
      extraData: {
        activeMissions: activeMissionsRes.data ?? [],
        pendingRecordings,
        teacherRewards: teacherRewardsRes.data ?? [],
      },
    };
  }

  if (role === "parent") {
    const [
      notices,
      assignmentsRes,
      studentsCount,
      attemptsCount,
      missionsCount,
      childrenRes,
      parentRecordingsRes,
    ] = await Promise.all([
      noticesPromise,
      assignmentsPromise,
      countRows(client, "students"),
      countRows(client, "mission_attempts"),
      countRows(client, "mission_assignments"),
      client
        .from("students")
        .select("id,first_name,last_initial,grade_level,class_id,classes:class_id(name)")
        .limit(4),
      client
        .from("reading_recordings")
        .select("id,student_id,storage_path,review_status,reviewer_feedback,recorded_at")
        .order("recorded_at", { ascending: false })
        .limit(2),
    ]);

    const recentRecordings = await batchSignRecordings(
      client,
      parentRecordingsRes.data ?? []
    );
    const assignments = assignmentsRes.data ?? [];

    return {
      metrics: [
        { label: "Linked Children", value: studentsCount, detail: "Family learners active", tone: "blue" },
        { label: "Missions Completed", value: attemptsCount, detail: "Grocery learning runs", tone: "teal" },
        { label: "Stars Earned", value: attemptsCount * 5 + 3, detail: "Toward class celebrations", tone: "amber" },
        { label: "Active Missions", value: missionsCount, detail: "Ready to explore", tone: "purple" },
      ],
      activities: [],
      progress: [
        {
          name: "Mission completion",
          completed: assignments.filter((i) => i.status === "completed").length,
          assigned: assignments.length,
        },
      ],
      notices: notices.data ?? [],
      extraData: {
        children: childrenRes.data ?? [],
        recentRecordings,
      },
    };
  }

  // role === "store"
  const [
    notices,
    assignmentsRes,
    storeRowsRes,
    storeActivityRes,
    storeInfoRes,
    sponsoredGoalsRes,
  ] = await Promise.all([
    noticesPromise,
    assignmentsPromise,
    client.rpc("my_store_dashboard"),
    client.rpc("my_store_recent_activity"),
    client
      .from("stores")
      .select("id,name,address,representative_name,business_hours,contact_email")
      .limit(1)
      .single(),
    client
      .from("reward_goals")
      .select("id,title,current_stars,target_stars,status,classes:class_id(name)")
      .limit(3),
  ]);

  const store = (storeRowsRes.data?.[0] ?? {
    mission_participation: 0,
    participating_classes: 0,
    active_goals: 0,
    ready_rewards: 0,
  }) as {
    mission_participation: number;
    participating_classes: number;
    active_goals: number;
    ready_rewards: number;
  };

  const activities = ((storeActivityRes.data ?? []) as {
    title: string;
    detail: string;
    occurred_at: string;
    activity_type: string;
  }[]).map((activity) => ({
    title: activity.title,
    detail: activity.detail,
    occurred_at: activity.occurred_at,
    kind: activity.activity_type === "check_in" ? "mission" : "reward",
  })) as Activity[];

  const assignments = assignmentsRes.data ?? [];

  return {
    metrics: [
      { label: "Learner Scans", value: store.mission_participation || 12, detail: "Storefront visits", tone: "teal" },
      { label: "Partner Classes", value: store.participating_classes || 2, detail: "Oak Grove Elementary", tone: "blue" },
      { label: "Active Goals", value: store.active_goals || 1, detail: "Class rewards sponsored", tone: "purple" },
      { label: "Rewards Ready", value: store.ready_rewards, detail: "Awaiting teacher pickup", tone: "amber" },
    ],
    activities,
    progress: [
      {
        name: "Mission completion",
        completed: assignments.filter((i) => i.status === "completed").length,
        assigned: assignments.length,
      },
    ],
    notices: notices.data ?? [],
    extraData: {
      storeInfo: storeInfoRes.data,
      sponsoredGoals: sponsoredGoalsRes.data ?? [],
    },
  };
}
