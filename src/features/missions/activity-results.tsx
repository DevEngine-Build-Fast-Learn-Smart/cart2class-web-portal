"use client";

import { useEffect, useState } from "react";
import { BarChart3, BookOpenCheck, Coins, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { moneyLabel } from "@/lib/learning-activities";
import type { ActivityResults as Results } from "@/lib/activity-results";
import { loadActivityResults } from "./activity-results-actions";

function when(iso: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

const avg = (values: number[]) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0);

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="truncate text-sm font-bold text-[#0F1F38]">{value}</p>
    </div>
  );
}

/** Results tables for Money Matters or Sight Word Market. */
export function ActivityResultsTables({
  data,
  kind,
  showMission = false,
  showStudent = true,
  emptyText = "No results yet. They appear here after students finish this activity in the app.",
}: {
  data: Results;
  kind: "budget" | "sight";
  showMission?: boolean;
  showStudent?: boolean;
  emptyText?: string;
}) {
  const budget = data.budget;
  const sight = data.sight;
  const missed = data.words.filter((w) => w.wrong > 0).slice(0, 8);

  if (data.error) return <p className="text-xs text-rose-600">{data.error}</p>;
  if (kind === "budget" ? !budget.length : !sight.length) return <p className="text-xs text-slate-500">{emptyText}</p>;

  if (kind === "budget") {
    return (
      <>
        <div className="mb-3 grid grid-cols-2 gap-2 md:grid-cols-4">
          <Stat label={showStudent ? "Finished" : "Times finished"} value={String(budget.length)} />
          <Stat label="Avg. spent" value={moneyLabel(Math.round(avg(budget.map((b) => b.spentCents))))} />
          <Stat label="Avg. saved" value={moneyLabel(Math.round(avg(budget.map((b) => b.leftCents))))} />
          <Stat label="Avg. mistakes" value={avg(budget.map((b) => b.mistakes)).toFixed(1)} />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                {showStudent && <th className="px-3 py-2">Student</th>}
                {showMission && <th className="px-3 py-2">Mission</th>}
                <th className="px-3 py-2">Budget</th>
                <th className="px-3 py-2">Spent</th>
                <th className="px-3 py-2">Left (saved)</th>
                <th className="px-3 py-2">Items</th>
                <th className="px-3 py-2">Over-budget tries</th>
                <th className="px-3 py-2">Mistakes</th>
                <th className="px-3 py-2">Date</th>
              </tr>
            </thead>
            <tbody>
              {budget.map((b, i) => (
                <tr key={i} className="border-t border-slate-100">
                  {showStudent && <td className="px-3 py-2 font-semibold text-[#0F1F38]">{b.student}</td>}
                  {showMission && <td className="px-3 py-2">{b.mission}</td>}
                  <td className="px-3 py-2">{moneyLabel(b.budgetCents)}</td>
                  <td className="px-3 py-2">{moneyLabel(b.spentCents)}</td>
                  <td className="px-3 py-2">{moneyLabel(b.leftCents)}</td>
                  <td className="px-3 py-2">{b.items}</td>
                  <td className="px-3 py-2">{b.overBudget}</td>
                  <td className="px-3 py-2">{b.mistakes}</td>
                  <td className="px-3 py-2 text-slate-500">{when(b.at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="mb-3 grid grid-cols-2 gap-2 md:grid-cols-3">
        <Stat label={showStudent ? "Finished" : "Times finished"} value={String(sight.length)} />
        <Stat label="Avg. score" value={`${Math.round(avg(sight.map((s) => s.percent)))}%`} />
        <Stat label="Words to practice" value={missed.length ? missed.slice(0, 3).map((w) => w.word).join(", ") : "None"} />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 text-left text-slate-500">
            <tr>
              {showStudent && <th className="px-3 py-2">Student</th>}
              {showMission && <th className="px-3 py-2">Mission</th>}
              <th className="px-3 py-2">Points</th>
              <th className="px-3 py-2">Score</th>
              <th className="px-3 py-2">Date</th>
            </tr>
          </thead>
          <tbody>
            {sight.map((s, i) => (
              <tr key={i} className="border-t border-slate-100">
                {showStudent && <td className="px-3 py-2 font-semibold text-[#0F1F38]">{s.student}</td>}
                {showMission && <td className="px-3 py-2">{s.mission}</td>}
                <td className="px-3 py-2">
                  {s.points} / {s.maxPoints}
                </td>
                <td className="px-3 py-2">{s.percent}%</td>
                <td className="px-3 py-2 text-slate-500">{when(s.at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {missed.length > 0 && (
        <p className="mt-3 text-xs text-slate-600">
          <span className="font-semibold">Most missed words: </span>
          {missed.map((w) => `${w.word} (${w.wrong} missed)`).join(", ")}
        </p>
      )}
    </>
  );
}

/** Both activities together, for report pages. */
export function LearningActivitiesReport({
  data,
  showMission = true,
  showStudent = true,
  title = "Learning activities",
}: {
  data: Results;
  showMission?: boolean;
  showStudent?: boolean;
  title?: string;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <BarChart3 className="h-4 w-4 text-brand" />
        <h3 className="text-sm font-bold text-[#0F1F38]">{title}</h3>
      </div>
      <div className="rounded-xl border border-emerald-200/80 bg-white p-4 shadow-2xs">
        <p className="mb-3 flex items-center gap-2 text-sm font-bold text-[#0F1F38]">
          <Coins className="h-4 w-4 text-emerald-600" /> Money Matters · Supermarket Budget Challenge
        </p>
        <ActivityResultsTables
          data={data}
          kind="budget"
          showMission={showMission}
          showStudent={showStudent}
          emptyText="No budget challenges finished yet."
        />
      </div>
      <div className="rounded-xl border border-violet-200/80 bg-white p-4 shadow-2xs">
        <p className="mb-3 flex items-center gap-2 text-sm font-bold text-[#0F1F38]">
          <BookOpenCheck className="h-4 w-4 text-violet-600" /> Sight Word Market
        </p>
        <ActivityResultsTables
          data={data}
          kind="sight"
          showMission={showMission}
          showStudent={showStudent}
          emptyText="No Sight Word Markets finished yet."
        />
      </div>
    </div>
  );
}

/** Class results for one mission's activity, loaded on demand (mission builder). */
export function ActivityResults({
  missionId,
  questionIds,
  kind,
}: {
  missionId: string;
  questionIds: string[];
  kind: "budget" | "sight";
}) {
  const [data, setData] = useState<Results | null>(null);
  const [loading, setLoading] = useState(false);
  const key = questionIds.join(",");

  async function load() {
    setLoading(true);
    try {
      setData(await loadActivityResults(missionId, key ? key.split(",") : []));
    } catch {
      setData({ budget: [], sight: [], words: [], error: "Results could not be loaded." });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (key) void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [missionId, key]);

  if (!key) return null;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-brand" />
          <h4 className="text-sm font-bold text-[#0F1F38]">
            {kind === "budget" ? "Budget Challenge results" : "Sight Word Market results"}
          </h4>
        </div>
        <Button type="button" variant="secondary" className="px-3 py-1.5 text-xs" onClick={() => void load()} disabled={loading}>
          {loading ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : <RefreshCw className="mr-1 h-3 w-3" />}
          Refresh
        </Button>
      </div>
      {loading && !data ? (
        <p className="text-xs text-slate-500">Loading results…</p>
      ) : (
        data && <ActivityResultsTables data={data} kind={kind} />
      )}
    </div>
  );
}
