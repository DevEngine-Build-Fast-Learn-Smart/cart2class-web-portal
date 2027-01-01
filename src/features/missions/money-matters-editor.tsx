"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Coins, Pencil, Plus, ShoppingCart, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deleteActivityQuestion, saveBudgetChallenge } from "@/features/dashboard/mission-builder-actions";
import {
  BUDGET_KIND,
  DIFFICULTY_COPY,
  moneyLabel,
  type BudgetConfig,
  type BudgetItem,
  type Difficulty,
} from "@/lib/learning-activities";

type Row = Record<string, any>;
export type EditorProduct = { id: string; name: string; priceCents: number | null; image: string | null };

const GRADES = [
  { value: 0, label: "Kindergarten" },
  { value: 1, label: "Grade 1" },
  { value: 2, label: "Grade 2" },
];

const toCents = (value: string) => {
  const n = Number(String(value).replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
};
const toDollars = (cents: number) => (cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2));

const emptyConfig = (grade: number): BudgetConfig => {
  const difficulty: Difficulty = grade >= 2 ? "hard" : grade === 1 ? "medium" : "easy";
  return { budgetCents: grade >= 2 ? 1000 : 500, difficulty, grade, items: [] };
};

/**
 * Money Matters (Supermarket Budget Challenge) editor for Stage 4.
 * Teachers set the budget, pick products, adjust prices and choose a difficulty.
 */
export function MoneyMattersEditor({
  missionId,
  stageId,
  questions,
  products,
  defaultGrade = 0,
}: {
  missionId: string;
  stageId: string;
  questions: Row[];
  products: EditorProduct[];
  defaultGrade?: number;
}) {
  const router = useRouter();
  const budgets = useMemo(() => questions.filter((q) => q.question_kind === BUDGET_KIND), [questions]);
  const [editing, setEditing] = useState<{ id: string | null; title: string; config: BudgetConfig } | null>(null);
  const [customName, setCustomName] = useState("");
  const [customPrice, setCustomPrice] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const startNew = () => {
    setError(null);
    setSaved(null);
    setEditing({ id: null, title: "Supermarket Budget Challenge", config: emptyConfig(defaultGrade) });
  };
  const startEdit = (q: Row) => {
    setError(null);
    setSaved(null);
    const c = (q.answer_config ?? {}) as Partial<BudgetConfig>;
    setEditing({
      id: q.id,
      title: q.prompt_text || "Supermarket Budget Challenge",
      config: {
        budgetCents: Number(c.budgetCents ?? 500),
        difficulty: (c.difficulty as Difficulty) ?? "easy",
        grade: Number(c.grade ?? defaultGrade),
        items: Array.isArray(c.items) ? (c.items as BudgetItem[]) : [],
      },
    });
  };

  const update = (patch: Partial<BudgetConfig>) =>
    setEditing((e) => (e ? { ...e, config: { ...e.config, ...patch } } : e));
  const items = editing?.config.items ?? [];
  const selectedIds = new Set(items.map((i) => i.id));

  const toggleProduct = (p: EditorProduct) => {
    if (!editing) return;
    if (selectedIds.has(p.id)) update({ items: items.filter((i) => i.id !== p.id) });
    else if (items.length < 8) update({ items: [...items, { id: p.id, name: p.name, priceCents: p.priceCents ?? 100, image: p.image }] });
  };
  const setPrice = (id: string, value: string) =>
    update({ items: items.map((i) => (i.id === id ? { ...i, priceCents: toCents(value) } : i)) });
  const addCustom = () => {
    const name = customName.trim();
    const price = toCents(customPrice);
    if (!name || price <= 0 || items.length >= 8) return;
    update({ items: [...items, { id: `custom-${Date.now()}`, name, priceCents: price, image: null }] });
    setCustomName("");
    setCustomPrice("");
  };

  const total = items.reduce((sum, i) => sum + (i.priceCents || 0), 0);
  const cheapest = items.length ? Math.min(...items.map((i) => i.priceCents || 0)) : 0;

  const save = () => {
    if (!editing) return;
    setError(null);
    const fd = new FormData();
    fd.set("missionId", missionId);
    fd.set("stageId", stageId);
    if (editing.id) fd.set("questionId", editing.id);
    fd.set("prompt", editing.title);
    fd.set("configJson", JSON.stringify(editing.config));
    startTransition(async () => {
      const res = await saveBudgetChallenge(fd);
      if (res && "error" in res && res.error) {
        setError(res.error);
        return;
      }
      setEditing(null);
      setSaved("Budget challenge saved. The app gets it with the next mission download.");
      router.refresh();
    });
  };

  const remove = (q: Row) => {
    if (!window.confirm("Remove this budget challenge from the mission?")) return;
    const fd = new FormData();
    fd.set("questionId", q.id);
    fd.set("missionId", missionId);
    startTransition(async () => {
      await deleteActivityQuestion(fd);
      router.refresh();
    });
  };

  return (
    <section className="rounded-xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/60 via-white to-white p-4 shadow-2xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-600 text-white">
            <Coins className="h-4.5 w-4.5" />
          </span>
          <div>
            <h4 className="text-sm font-bold text-[#0F1F38]">Money Matters · Supermarket Budget Challenge</h4>
            <p className="mt-0.5 text-xs leading-5 text-slate-600">
              Students learn coins and bills, compare prices, shop inside a budget, add up the total and see what they saved.
            </p>
          </div>
        </div>
        {!editing && (
          <Button type="button" onClick={startNew} className="h-8 bg-emerald-700 px-3 text-xs font-semibold text-white hover:bg-emerald-800">
            <Plus className="mr-1 h-3.5 w-3.5" />Add budget challenge
          </Button>
        )}
      </div>

      {saved && <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">{saved}</p>}

      {!editing && budgets.length > 0 && (
        <ul className="mt-3 space-y-2">
          {budgets.map((q) => {
            const c = (q.answer_config ?? {}) as BudgetConfig;
            return (
              <li key={q.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[#0F1F38]">{q.prompt_text}</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Budget {moneyLabel(c.budgetCents ?? 0)} · {c.items?.length ?? 0} products ·{" "}
                    {DIFFICULTY_COPY[c.difficulty ?? "easy"]?.label} · {GRADES.find((g) => g.value === c.grade)?.label}
                  </p>
                </div>
                <div className="flex gap-1.5">
                  <Button type="button" variant="secondary" onClick={() => startEdit(q)} className="h-7 px-2 text-[11px]">
                    <Pencil className="mr-1 h-3 w-3" />Edit
                  </Button>
                  <Button type="button" variant="ghost" onClick={() => remove(q)} disabled={pending} className="h-7 w-7 p-0 text-rose-600 hover:bg-rose-50" title="Remove">
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {editing && (
        <div className="mt-4 space-y-4 rounded-lg border border-slate-200 bg-white p-3.5">
          <div className="grid gap-3 md:grid-cols-4">
            <label className="text-xs font-semibold text-slate-700 md:col-span-2">
              Challenge title
              <input
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="mt-1 block h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs font-normal text-[#0F1F38] focus:border-emerald-600 focus:outline-none"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Grade level
              <select
                value={editing.config.grade}
                onChange={(e) => update({ grade: Number(e.target.value) })}
                className="mt-1 block h-8 w-full rounded-lg border border-slate-200 px-2 text-xs font-normal"
              >
                {GRADES.map((g) => (
                  <option key={g.value} value={g.value}>{g.label}</option>
                ))}
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Spending limit ($)
              <input
                inputMode="decimal"
                defaultValue={toDollars(editing.config.budgetCents)}
                key={`budget-${editing.id ?? "new"}`}
                onChange={(e) => update({ budgetCents: toCents(e.target.value) })}
                className="mt-1 block h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs font-normal"
              />
            </label>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-700">Difficulty</p>
            <div className="mt-1.5 grid gap-2 sm:grid-cols-3">
              {(Object.keys(DIFFICULTY_COPY) as Difficulty[]).map((d) => (
                <button
                  type="button"
                  key={d}
                  onClick={() => update({ difficulty: d })}
                  className={`rounded-lg border px-3 py-2 text-left transition ${
                    editing.config.difficulty === d ? "border-emerald-600 bg-emerald-50 ring-2 ring-emerald-100" : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <span className="block text-xs font-bold text-[#0F1F38]">{DIFFICULTY_COPY[d].label}</span>
                  <span className="mt-0.5 block text-[11px] leading-4 text-slate-500">{DIFFICULTY_COPY[d].help}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-700">
              Products in the store <span className="font-normal text-slate-500">(pick 2 to 8, then set each price)</span>
            </p>
            {products.length ? (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {products.map((p) => (
                  <button
                    type="button"
                    key={p.id}
                    onClick={() => toggleProduct(p)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                      selectedIds.has(p.id) ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                    }`}
                  >
                    {p.image && <img src={p.image} alt="" className="h-4 w-4 rounded object-cover" />}
                    {p.name}
                  </button>
                ))}
              </div>
            ) : (
              <p className="mt-1 text-[11px] text-slate-500">Add products in Stage 2, or add your own items below.</p>
            )}
            <div className="mt-2 flex flex-wrap items-end gap-2">
              <input
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Own item, e.g. Cereal"
                className="h-8 w-44 rounded-lg border border-slate-200 px-2.5 text-xs"
              />
              <input
                value={customPrice}
                onChange={(e) => setCustomPrice(e.target.value)}
                inputMode="decimal"
                placeholder="Price $"
                className="h-8 w-24 rounded-lg border border-slate-200 px-2.5 text-xs"
              />
              <Button type="button" variant="secondary" onClick={addCustom} className="h-8 px-2.5 text-xs">
                <Plus className="mr-1 h-3 w-3" />Add item
              </Button>
            </div>
          </div>

          {items.length > 0 && (
            <div className="overflow-hidden rounded-lg border border-slate-200">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-left text-[11px] uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Product</th>
                    <th className="px-3 py-2">Mission price ($)</th>
                    <th className="w-10 px-3 py-2" />
                  </tr>
                </thead>
                <tbody>
                  {items.map((i) => (
                    <tr key={i.id} className="border-t border-slate-100">
                      <td className="px-3 py-1.5 font-semibold text-[#0F1F38]">{i.name}</td>
                      <td className="px-3 py-1.5">
                        <input
                          inputMode="decimal"
                          defaultValue={toDollars(i.priceCents)}
                          onChange={(e) => setPrice(i.id, e.target.value)}
                          className="h-7 w-24 rounded-md border border-slate-200 px-2 text-xs"
                        />
                      </td>
                      <td className="px-3 py-1.5">
                        <button type="button" onClick={() => update({ items: items.filter((x) => x.id !== i.id) })} className="text-slate-400 hover:text-rose-600" title="Remove">
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-100 bg-slate-50/70 px-3 py-2 text-[11px] text-slate-600">
                <span className="inline-flex items-center gap-1"><ShoppingCart className="h-3 w-3" />Everything costs {moneyLabel(total)}</span>
                <span>Budget {moneyLabel(editing.config.budgetCents)}</span>
                {cheapest > editing.config.budgetCents && <span className="font-semibold text-rose-600">The budget is lower than the cheapest product.</span>}
                {total <= editing.config.budgetCents && items.length > 0 && (
                  <span className="font-semibold text-amber-700">Tip: make the budget smaller than the total so students must choose.</span>
                )}
              </div>
            </div>
          )}

          {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setEditing(null)} className="h-8 px-3 text-xs">Cancel</Button>
            <Button type="button" onClick={save} disabled={pending} className="h-8 bg-emerald-700 px-3.5 text-xs font-semibold text-white hover:bg-emerald-800">
              {pending ? "Saving…" : "Save budget challenge"}
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
