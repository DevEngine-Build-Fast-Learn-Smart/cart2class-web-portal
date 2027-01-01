import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Money Matters and Sight Word Market results, read from `question_attempts`.
 * The app logs one summary row per finished activity:
 *   budget|spent:450|left:50|budget:500|items:3|over:1|mistakes:2
 *   sight|score:8|max:10
 * and one row per Sight Word answer: sight|<station>|<word>.
 */

export type BudgetResult = {
  studentId: string;
  student: string;
  missionId: string;
  mission: string;
  spentCents: number;
  leftCents: number;
  budgetCents: number;
  items: number;
  overBudget: number;
  mistakes: number;
  at: string;
};

export type SightResult = {
  studentId: string;
  student: string;
  missionId: string;
  mission: string;
  points: number;
  maxPoints: number;
  percent: number;
  at: string;
};

export type WordStat = { word: string; right: number; wrong: number };

export type ActivityResults = {
  budget: BudgetResult[];
  sight: SightResult[];
  words: WordStat[];
  error?: string;
};

export const EMPTY_ACTIVITY_RESULTS: ActivityResults = { budget: [], sight: [], words: [] };

type AttemptRow = {
  student_id: unknown;
  mission_id: unknown;
  question_id: unknown;
  choice: unknown;
  is_correct: unknown;
  created_at: unknown;
};

function fields(choice: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of choice.split("|")) {
    const i = part.indexOf(":");
    if (i > 0) out[part.slice(0, i)] = part.slice(i + 1);
  }
  return out;
}

const num = (value: string | undefined) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

/** True for the detailed activity rows that should not appear as plain answers. */
export function isActivityLogChoice(choice: unknown): boolean {
  const c = String(choice ?? "");
  return c.startsWith("budget|") || c.startsWith("sight|") || c === "done";
}

/** Turns raw attempt rows (newest first) into each student's latest result. */
export function summarizeActivityRows(
  rows: AttemptRow[],
  names: Map<string, string>,
  missions: Map<string, string> = new Map()
): ActivityResults {
  const budget: BudgetResult[] = [];
  const sight: SightResult[] = [];
  const seenBudget = new Set<string>();
  const seenSight = new Set<string>();
  const words = new Map<string, WordStat>();

  for (const row of rows) {
    const choice = String(row.choice ?? "");
    const studentId = String(row.student_id ?? "");
    const missionId = String(row.mission_id ?? "");
    const key = `${studentId}|${row.question_id}`;
    const base = {
      studentId,
      student: names.get(studentId) ?? "Student",
      missionId,
      mission: missions.get(missionId) ?? "Mission",
      at: String(row.created_at ?? ""),
    };
    const f = fields(choice);
    if (choice.startsWith("budget|spent:")) {
      if (seenBudget.has(key)) continue;
      seenBudget.add(key);
      budget.push({
        ...base,
        spentCents: num(f.spent),
        leftCents: num(f.left),
        budgetCents: num(f.budget),
        items: num(f.items),
        overBudget: num(f.over),
        mistakes: num(f.mistakes),
      });
    } else if (choice.startsWith("sight|score:")) {
      if (seenSight.has(key)) continue;
      seenSight.add(key);
      const points = num(f.score);
      const maxPoints = num(f.max);
      sight.push({ ...base, points, maxPoints, percent: maxPoints ? Math.round((points / maxPoints) * 100) : 0 });
    } else if (choice.startsWith("sight|")) {
      const word = choice.split("|")[2]?.trim().toLowerCase();
      if (!word || word.startsWith("score:")) continue;
      const stat = words.get(word) ?? { word, right: 0, wrong: 0 };
      if (row.is_correct === true) stat.right++;
      else stat.wrong++;
      words.set(word, stat);
    }
  }

  return {
    budget,
    sight,
    words: [...words.values()].sort((a, b) => b.wrong - a.wrong || a.word.localeCompare(b.word)),
  };
}

/**
 * Loads activity results with the given client (row-level security applies,
 * so each role only sees its own students). Filter by students and/or missions.
 */
export async function loadActivityResultsFor(
  supabase: SupabaseClient,
  filter: { studentIds?: string[]; missionIds?: string[]; questionIds?: string[] }
): Promise<ActivityResults> {
  let query = supabase
    .from("question_attempts")
    .select("student_id,mission_id,question_id,choice,is_correct,created_at")
    .or("choice.like.budget|%,choice.like.sight|%")
    .order("created_at", { ascending: false })
    .limit(5000);
  if (filter.studentIds) {
    if (!filter.studentIds.length) return EMPTY_ACTIVITY_RESULTS;
    query = query.in("student_id", filter.studentIds.slice(0, 500));
  }
  if (filter.missionIds) {
    if (!filter.missionIds.length) return EMPTY_ACTIVITY_RESULTS;
    query = query.in("mission_id", filter.missionIds.slice(0, 500));
  }
  if (filter.questionIds) {
    if (!filter.questionIds.length) return EMPTY_ACTIVITY_RESULTS;
    query = query.in("question_id", filter.questionIds.slice(0, 50));
  }
  const { data: rows, error } = await query;
  if (error) return { ...EMPTY_ACTIVITY_RESULTS, error: "Results could not be loaded." };

  const studentIds = [...new Set((rows ?? []).map((r) => String(r.student_id)))];
  const missionIds = [...new Set((rows ?? []).map((r) => String(r.mission_id)))];
  const [{ data: students }, { data: missions }] = await Promise.all([
    studentIds.length
      ? supabase.from("students").select("id,first_name,last_initial").in("id", studentIds)
      : Promise.resolve({ data: [] as { id: string; first_name: string | null; last_initial: string | null }[] }),
    missionIds.length
      ? supabase.from("missions").select("id,title").in("id", missionIds)
      : Promise.resolve({ data: [] as { id: string; title: string | null }[] }),
  ]);
  const names = new Map<string, string>();
  for (const s of students ?? []) {
    names.set(String(s.id), [s.first_name, s.last_initial ? `${s.last_initial}.` : ""].filter(Boolean).join(" ") || "Student");
  }
  const titles = new Map<string, string>();
  for (const m of missions ?? []) titles.set(String(m.id), String(m.title ?? "Mission"));
  return summarizeActivityRows((rows ?? []) as AttemptRow[], names, titles);
}
