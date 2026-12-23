"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AudioLines, CalendarClock, ChevronRight, RefreshCw } from "lucide-react";

type Subscription = {
  tier: string;
  characterCount: number;
  characterLimit: number;
  nextResetUnix: number | null;
  billingPeriod: string | null;
  currency: string | null;
  renewalUnix: number | null;
  renewalAmountCents: number | null;
  status: string | null;
};

const fmt = (n: number) => n.toLocaleString("en-US");
const day = (unix: number | null) =>
  unix ? new Date(unix * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—";
const daysUntil = (unix: number | null) => (unix ? Math.max(0, Math.ceil((unix * 1000 - Date.now()) / 86_400_000)) : null);

/** ElevenLabs credits, monthly refill and plan renewal at a glance (admin overview). */
export function VoiceCreditsCard() {
  const [data, setData] = useState<{ configured: boolean; subscription?: Subscription; error?: string } | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/admin/voice/credits", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => alive && setData(j))
      .catch(() => alive && setData({ configured: true, error: "ElevenLabs is unavailable right now." }));
    return () => {
      alive = false;
    };
  }, []);

  const sub = data?.subscription;
  const used = sub?.characterCount ?? 0;
  const limit = sub?.characterLimit ?? 0;
  const remaining = Math.max(0, limit - used);
  const pct = limit ? Math.min(100, (used / limit) * 100) : 0;
  const level = pct >= 95 ? "out" : pct >= 80 ? "low" : "ok";
  const refillIn = daysUntil(sub?.nextResetUnix ?? null);
  const renewIn = daysUntil(sub?.renewalUnix ?? null);
  const amount =
    sub?.renewalAmountCents != null
      ? new Intl.NumberFormat("en-US", { style: "currency", currency: (sub.currency || "usd").toUpperCase() }).format(
          sub.renewalAmountCents / 100
        )
      : null;
  const badge = {
    ok: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    low: "bg-amber-50 text-amber-700 ring-amber-200",
    out: "bg-rose-50 text-rose-700 ring-rose-200",
  }[level];
  const bar = { ok: "bg-violet-600", low: "bg-amber-500", out: "bg-rose-500" }[level];

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center">
        <div className="flex items-start gap-3 lg:w-60 lg:shrink-0">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-600">
            <AudioLines className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-[#0F1F38]">App voice credits</p>
            <p className="text-xs capitalize text-slate-500">
              ElevenLabs {sub?.tier ?? ""} {sub?.billingPeriod?.startsWith("annual") ? "· yearly plan" : sub ? "· monthly plan" : ""}
            </p>
          </div>
        </div>

        {!data ? (
          <div className="flex flex-1 items-center gap-2 text-xs text-slate-400">
            <RefreshCw className="h-3.5 w-3.5 animate-spin" /> Checking credits…
          </div>
        ) : !data.configured ? (
          <p className="flex-1 text-xs text-amber-700">ElevenLabs is not connected yet. Add the API key on the server.</p>
        ) : data.error || !sub ? (
          <p className="flex-1 text-xs text-rose-600">{data.error ?? "Credits are unavailable right now."}</p>
        ) : (
          <>
            <div className="min-w-0 flex-1">
              <div className="flex items-end justify-between gap-3">
                <p className="text-2xl font-extrabold tracking-tight text-[#0F1F38]">
                  {fmt(remaining)}
                  <span className="ml-1.5 text-xs font-semibold text-slate-400">of {fmt(limit)} left</span>
                </p>
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ${badge}`}>
                  {level === "ok" ? "Healthy" : level === "low" ? "Running low" : "Almost out"}
                </span>
              </div>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100">
                <div className={`h-full rounded-full ${bar}`} style={{ width: `${Math.max(pct, used ? 1.5 : 0)}%` }} />
              </div>
              <p className="mt-1.5 text-[11px] text-slate-500">
                {fmt(used)} used this month
                {level !== "ok" && " · new lines use the backup voice when credits run out — top up or upgrade in ElevenLabs"}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:w-[360px] lg:shrink-0">
              <div className="rounded-xl bg-slate-50/80 p-3">
                <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  <RefreshCw className="h-3 w-3" /> Credits refill
                </p>
                <p className="mt-1 text-sm font-bold text-[#0F1F38]">{day(sub.nextResetUnix)}</p>
                <p className="text-[11px] text-slate-500">{refillIn != null ? `in ${refillIn} day${refillIn === 1 ? "" : "s"}` : ""}</p>
              </div>
              <div className={`rounded-xl p-3 ${renewIn != null && renewIn <= 14 ? "bg-amber-50" : "bg-slate-50/80"}`}>
                <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  <CalendarClock className="h-3 w-3" /> Plan renews
                </p>
                <p className="mt-1 text-sm font-bold text-[#0F1F38]">{day(sub.renewalUnix)}</p>
                <p className="text-[11px] text-slate-500">
                  {[amount, renewIn != null ? `in ${renewIn} days` : null].filter(Boolean).join(" · ")}
                </p>
              </div>
            </div>
          </>
        )}

        <Link
          href="/admin/settings?tab=voice"
          className="inline-flex shrink-0 items-center gap-1 self-start rounded-lg px-2 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-50 lg:self-center"
        >
          Manage voice <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </section>
  );
}
