"use server";

import { requireAnyRole } from "@/lib/permissions/access";
import { EMPTY_ACTIVITY_RESULTS, loadActivityResultsFor, type ActivityResults } from "@/lib/activity-results";

/**
 * Money Matters and Sight Word Market results for one mission. Uses the
 * signed-in user's client, so row-level security limits teachers to their
 * own students.
 */
export async function loadActivityResults(missionId: string, questionIds: string[]): Promise<ActivityResults> {
  const ids = questionIds.filter(Boolean);
  if (!missionId || !ids.length) return EMPTY_ACTIVITY_RESULTS;
  const access = await requireAnyRole(["teacher", "admin"]);
  if (access.unavailable || !access.supabase) return { ...EMPTY_ACTIVITY_RESULTS, error: "Unauthorized" };
  return loadActivityResultsFor(access.supabase, { missionIds: [missionId], questionIds: ids });
}
