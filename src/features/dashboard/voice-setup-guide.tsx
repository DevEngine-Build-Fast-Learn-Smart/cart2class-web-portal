"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Loader2,
  MousePointer2,
  Pause,
  Play,
  PlayCircle,
  RotateCcw,
  Save,
  Star,
} from "lucide-react";

/**
 * A short animated walkthrough of the Voice Studio, built from live UI pieces
 * instead of a video file: it loads instantly, never goes out of date with the
 * real screen, and each step can jump to the real control on the page.
 */

type Step = { at: number; target: string | null; click?: boolean };
type Scene = {
  title: string;
  caption: string;
  anchor: string;
  duration: number;
  steps: Step[];
};

const SCENES: Scene[] = [
  {
    title: "Turn on the natural voice",
    caption: "Tick “Use the ElevenLabs voice in the app”. When it is off, the iPad uses its built-in robotic voice.",
    anchor: "vs-enable",
    duration: 4200,
    steps: [
      { at: 0, target: null },
      { at: 500, target: "toggle" },
      { at: 1300, target: "toggle", click: true },
    ],
  },
  {
    title: "Choose a voice",
    caption: "Tap ▶ to hear a free sample. Voices marked Recommended are tuned for K–2 children. Tap Select on the one you like.",
    anchor: "vs-voice",
    duration: 5600,
    steps: [
      { at: 0, target: null },
      { at: 400, target: "play" },
      { at: 1100, target: "play", click: true },
      { at: 3000, target: "select" },
      { at: 3700, target: "select", click: true },
    ],
  },
  {
    title: "Pick how it speaks",
    caption: "Press “Use recommended setup” for clear, slow speech that is best for phonics. You can also pick a style or slow it down with the slider.",
    anchor: "vs-style",
    duration: 5400,
    steps: [
      { at: 0, target: null },
      { at: 400, target: "recommended" },
      { at: 1100, target: "recommended", click: true },
      { at: 2400, target: "slider" },
      { at: 3000, target: "slider", click: true },
    ],
  },
  {
    title: "Listen before saving",
    caption: "Tap a lesson moment such as “Letter sound”, then press Play. Change the settings until it sounds right.",
    anchor: "vs-test",
    duration: 5400,
    steps: [
      { at: 0, target: null },
      { at: 400, target: "chip" },
      { at: 1100, target: "chip", click: true },
      { at: 2000, target: "playTest" },
      { at: 2700, target: "playTest", click: true },
    ],
  },
  {
    title: "Press Save voice",
    caption: "Nothing changes for students until you save. If you change your mind, press Discard.",
    anchor: "vs-save",
    duration: 4200,
    steps: [
      { at: 0, target: null },
      { at: 500, target: "save" },
      { at: 1300, target: "save", click: true },
    ],
  },
  {
    title: "Wait for “All set”",
    caption: "The app lines are recorded once (a few minutes — keep the page open). When the banner turns green, every student hears the new voice. New missions record automatically.",
    anchor: "vs-status",
    duration: 6000,
    steps: [{ at: 0, target: null }],
  },
];

const STORAGE_KEY = "c2c.voiceGuide.open";

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}

export function VoiceSetupGuide() {
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(true);
  const [scene, setScene] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "0") setOpen(false);
  }, []);
  useEffect(() => {
    if (reduced) {
      setPlaying(false);
      setElapsed(SCENES[scene].duration);
    }
  }, [reduced, scene]);

  const toggleOpen = () => {
    setOpen((o) => {
      window.localStorage.setItem(STORAGE_KEY, o ? "0" : "1");
      return !o;
    });
  };

  // Simple clock: advances the current scene, then moves on to the next one.
  useEffect(() => {
    if (!open || !playing) return;
    const started = Date.now() - elapsed;
    const id = window.setInterval(() => {
      const t = Date.now() - started;
      if (t >= SCENES[scene].duration) {
        if (scene < SCENES.length - 1) {
          setScene(scene + 1);
          setElapsed(0);
        } else {
          setElapsed(SCENES[scene].duration);
          setPlaying(false);
        }
      } else {
        setElapsed(t);
      }
    }, 80);
    return () => window.clearInterval(id);
    // elapsed is read once when (re)starting the clock on purpose.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, playing, scene]);

  const goTo = (i: number) => {
    setScene(i);
    setElapsed(reduced ? SCENES[i].duration : 0);
  };
  const replay = () => {
    goTo(0);
    if (!reduced) setPlaying(true);
  };
  const atEnd = scene === SCENES.length - 1 && elapsed >= SCENES[scene].duration;

  const showOnPage = () => {
    const el = document.getElementById(SCENES[scene].anchor);
    if (!el) return;
    setPlaying(false);
    el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
    el.classList.add("ring-4", "ring-violet-300", "ring-offset-2");
    window.setTimeout(() => el.classList.remove("ring-4", "ring-violet-300", "ring-offset-2"), 2200);
  };

  const current = SCENES[scene];
  const step = [...current.steps].reverse().find((s) => s.at <= elapsed) ?? current.steps[0];
  const progress = Math.min(1, elapsed / current.duration);

  return (
    <section className="overflow-hidden rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-50 via-white to-white shadow-sm">
      <button
        type="button"
        onClick={toggleOpen}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left"
      >
        <span className="flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-600 text-white shadow-sm">
            <PlayCircle className="h-5 w-5" />
          </span>
          <span>
            <span className="block text-base font-bold tracking-tight text-[#0F1F38]">
              How to set up the app voice
            </span>
            <span className="block text-[13px] text-slate-500">
              A 30-second walkthrough · 6 easy steps
            </span>
          </span>
        </span>
        <ChevronDown className={`h-5 w-5 shrink-0 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="grid gap-5 border-t border-violet-100 px-5 pb-5 pt-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          {/* The animated "screen" */}
          <div className="min-w-0">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-md">
              <div className="flex items-center gap-1.5 border-b border-slate-100 bg-slate-50 px-3 py-2">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-300" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-300" />
                <span className="ml-2 truncate text-[11px] font-semibold text-slate-400">
                  Settings › App Voice
                </span>
              </div>
              <GuideStage scene={scene} elapsed={elapsed} step={step} reduced={reduced} />
              <div className="h-1 bg-slate-100">
                <div
                  className="h-full bg-violet-500 transition-[width] duration-100 ease-linear"
                  style={{ width: `${((scene + progress) / SCENES.length) * 100}%` }}
                />
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Previous step"
                  disabled={scene === 0}
                  onClick={() => goTo(scene - 1)}
                  className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                {atEnd ? (
                  <button
                    type="button"
                    onClick={replay}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-violet-600 px-3 text-xs font-semibold text-white hover:bg-violet-700"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Watch again
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={reduced}
                    onClick={() => setPlaying((p) => !p)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-violet-600 px-3 text-xs font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
                  >
                    {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    {playing ? "Pause" : "Play"}
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Next step"
                  disabled={scene === SCENES.length - 1}
                  onClick={() => goTo(scene + 1)}
                  className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <div className="flex items-center gap-1.5" role="tablist" aria-label="Walkthrough steps">
                {SCENES.map((s, i) => (
                  <button
                    key={s.title}
                    type="button"
                    role="tab"
                    aria-selected={i === scene}
                    aria-label={`Step ${i + 1}: ${s.title}`}
                    onClick={() => goTo(i)}
                    className={`h-2 rounded-full transition-all ${i === scene ? "w-6 bg-violet-600" : i < scene ? "w-2 bg-violet-300" : "w-2 bg-slate-200"}`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Steps list */}
          <ol className="min-w-0 space-y-1.5" aria-live="polite">
            {SCENES.map((s, i) => {
              const active = i === scene;
              const done = i < scene || (atEnd && i === scene);
              return (
                <li key={s.title}>
                  <button
                    type="button"
                    onClick={() => goTo(i)}
                    className={`flex w-full items-start gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
                      active ? "border-violet-300 bg-white shadow-sm" : "border-transparent hover:bg-white/70"
                    }`}
                  >
                    <span
                      className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-bold ${
                        done ? "bg-emerald-500 text-white" : active ? "bg-violet-600 text-white" : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : i + 1}
                    </span>
                    <span className="min-w-0">
                      <span className={`block text-sm font-bold ${active ? "text-[#0F1F38]" : "text-slate-600"}`}>{s.title}</span>
                      {active && <span className="mt-0.5 block text-[12px] leading-5 text-slate-500">{s.caption}</span>}
                    </span>
                  </button>
                </li>
              );
            })}
            <li className="pt-1.5">
              <button
                type="button"
                onClick={showOnPage}
                className="inline-flex items-center gap-1.5 rounded-lg border border-violet-200 bg-white px-3 py-2 text-xs font-semibold text-violet-700 hover:bg-violet-50"
              >
                <MousePointer2 className="h-3.5 w-3.5" /> Show me step {scene + 1} on this page
              </button>
            </li>
          </ol>
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */

function GuideStage({ scene, elapsed, step, reduced }: { scene: number; elapsed: number; step: Step; reduced: boolean }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const targets = useRef(new Map<string, HTMLElement>());
  const [pos, setPos] = useState({ x: 88, y: 88 });
  const t = (name: string) => (el: HTMLElement | null) => {
    if (el) targets.current.set(name, el);
    else targets.current.delete(name);
  };

  const place = useCallback(() => {
    const stage = stageRef.current;
    const el = step.target ? targets.current.get(step.target) : null;
    if (!stage) return;
    if (!el) return setPos({ x: stage.clientWidth * 0.82, y: stage.clientHeight * 0.82 });
    const s = stage.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    setPos({ x: r.left - s.left + r.width * 0.55, y: r.top - s.top + r.height * 0.6 });
  }, [step.target]);

  const followsMovingTarget = step.target === "slider";
  useLayoutEffect(() => {
    place();
  }, [place, scene]);
  useEffect(() => {
    if (!followsMovingTarget) return;
    const id = window.setTimeout(place, 750);
    return () => window.clearTimeout(id);
  }, [followsMovingTarget, place, elapsed > 3100]);
  useEffect(() => {
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [place]);

  const after = (ms: number) => elapsed >= ms;
  const clicking = step.click && elapsed - step.at < 450;

  return (
    <div ref={stageRef} className="relative h-[240px] overflow-hidden bg-white p-4 sm:h-[230px]">
      <div key={scene} className={reduced ? "" : "animate-[guideIn_.35s_ease-out]"}>
        {scene === 0 && (
          <div className="space-y-3">
            <MockTitle>ElevenLabs Voice Studio</MockTitle>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <div>
                <p className="text-[13px] font-bold text-[#0F1F38]">Use the ElevenLabs voice in the app</p>
                <p className="text-[11px] text-slate-500">When off, the app uses the built-in device voice.</p>
              </div>
              <span
                ref={t("toggle")}
                className={`grid h-6 w-6 shrink-0 place-items-center rounded-md border-2 transition-colors ${
                  after(1400) ? "border-violet-600 bg-violet-600 text-white" : "border-slate-300 bg-white"
                }`}
              >
                {after(1400) && <CheckCircle2 className="h-4 w-4" />}
              </span>
            </div>
            <Bubble show={after(1600)} tone="ok">Natural voice is on</Bubble>
          </div>
        )}

        {scene === 1 && (
          <div className="space-y-2.5">
            <MockTitle>Choose the app voice</MockTitle>
            <div className="grid grid-cols-3 gap-2">
              {[
                { name: "Jessica", note: "Warm · clear", rec: true },
                { name: "Clara", note: "Storyteller" },
                { name: "Luna", note: "Gentle · calm" },
              ].map((v, i) => {
                const selected = i === 0 && after(3800);
                const sampling = i === 0 && after(1200) && !after(3000);
                return (
                  <div
                    key={v.name}
                    className={`rounded-xl border p-2.5 transition ${selected ? "border-violet-500 bg-violet-50 ring-2 ring-violet-200" : "border-slate-200"}`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <p className="truncate text-[13px] font-bold text-[#0F1F38]">{v.name}</p>
                      <span
                        ref={i === 0 ? t("play") : undefined}
                        className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${sampling ? "bg-violet-600 text-white" : "bg-slate-100 text-slate-600"}`}
                      >
                        {sampling ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      </span>
                    </div>
                    <p className="truncate text-[11px] text-slate-500">{v.note}</p>
                    {v.rec ? (
                      <span className="mt-1 inline-flex items-center gap-0.5 rounded-full bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">
                        <Star className="h-2.5 w-2.5 fill-current" /> Recommended
                      </span>
                    ) : (
                      <span className="mt-1 block h-[18px]" />
                    )}
                    {sampling ? <Equalizer /> : <span className="mt-1.5 block h-4" />}
                    <span
                      ref={i === 0 ? t("select") : undefined}
                      className={`mt-1.5 block rounded-lg py-1 text-center text-[11px] font-semibold ${
                        selected ? "bg-violet-600 text-white" : "border border-slate-200 text-slate-600"
                      }`}
                    >
                      {selected ? "Selected" : "Select"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {scene === 2 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <MockTitle>How the voice speaks</MockTitle>
              <span
                ref={t("recommended")}
                className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                  after(1200) ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-slate-200 text-slate-600"
                }`}
              >
                <RotateCcw className="h-3 w-3" /> {after(1200) ? "Using recommended" : "Use recommended setup"}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {["Clear & slow", "Extra slow", "Storyteller", "Lively"].map((p, i) => (
                <span
                  key={p}
                  className={`truncate rounded-lg border px-1.5 py-2 text-center text-[11px] font-semibold transition ${
                    i === 0 && after(1200) ? "border-violet-500 bg-violet-50 text-violet-700" : "border-slate-200 text-slate-500"
                  }`}
                >
                  {p}
                </span>
              ))}
            </div>
            <div>
              <div className="flex justify-between text-[11px] font-semibold text-slate-500">
                <span>Speed</span>
                <span>{after(3100) ? "Slow — great for phonics" : after(1200) ? "Slower" : "Normal"}</span>
              </div>
              <div className="relative mt-2 h-2 rounded-full bg-slate-100">
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-violet-500 transition-all duration-700"
                  style={{ width: after(3100) ? "22%" : after(1200) ? "35%" : "60%" }}
                />
                <span
                  ref={t("slider")}
                  className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-violet-600 bg-white shadow transition-all duration-700"
                  style={{ left: after(3100) ? "22%" : after(1200) ? "35%" : "60%" }}
                />
              </div>
            </div>
          </div>
        )}

        {scene === 3 && (
          <div className="space-y-2.5">
            <MockTitle>Hear it before saving</MockTitle>
            <div className="flex flex-wrap gap-1.5">
              {["Letter sound", "Mission start", "Reading", "Praise"].map((c, i) => (
                <span
                  key={c}
                  ref={i === 0 ? t("chip") : undefined}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                    i === 0 && after(1200) ? "border-violet-500 bg-white text-violet-700" : "border-slate-200 bg-white text-slate-600"
                  }`}
                >
                  {c}
                </span>
              ))}
            </div>
            <div className="min-h-[44px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-700">
              {after(1200) ? <Typed text="Which one begins with the sound kuh?" from={1200} elapsed={elapsed} /> : <span className="text-slate-300">Type a line…</span>}
            </div>
            <div className="flex items-center justify-between">
              {after(2800) ? <Equalizer wide /> : <span />}
              <span
                ref={t("playTest")}
                className="inline-flex items-center gap-1 rounded-lg bg-violet-600 px-3 py-1.5 text-[11px] font-semibold text-white"
              >
                {after(2800) ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                {after(2800) ? "Playing…" : "Play with Jessica"}
              </span>
            </div>
          </div>
        )}

        {scene === 4 && (
          <div className="space-y-3">
            <MockTitle>How the voice speaks</MockTitle>
            <div className="rounded-lg bg-slate-50 p-3 text-[12px] text-slate-500">
              {after(2400) ? "Voice settings are saved and live in the app." : "Unsaved changes. Saving records the app lines again."}
            </div>
            <div className="flex justify-end gap-2">
              {!after(2400) && (
                <span className="rounded-xl border border-slate-200 px-3 py-2 text-[12px] font-semibold text-slate-600">Discard</span>
              )}
              <span
                ref={t("save")}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[12px] font-semibold text-white transition-colors ${
                  after(2400) ? "bg-emerald-600" : "bg-[#0F1F38]"
                }`}
              >
                {after(2400) ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : after(1400) ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                {after(2400) ? "Saved" : after(1400) ? "Saving…" : "Save voice"}
              </span>
            </div>
          </div>
        )}

        {scene === 5 && <RecordingScene elapsed={elapsed} />}
      </div>

      {/* Animated pointer */}
      {scene !== 5 && (
        <div
          aria-hidden
          className="pointer-events-none absolute left-0 top-0 z-10 transition-transform duration-700 ease-[cubic-bezier(.4,0,.2,1)]"
          style={{ transform: `translate(${pos.x}px, ${pos.y}px)` }}
        >
          {clicking && <span className="absolute -left-3 -top-3 h-6 w-6 animate-ping rounded-full bg-violet-400/60" />}
          <MousePointer2
            className={`h-6 w-6 -translate-x-1 -translate-y-1 fill-white text-[#0F1F38] drop-shadow transition-transform ${clicking ? "scale-90" : ""}`}
          />
        </div>
      )}

      <style>{`@keyframes guideIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
@keyframes guideEq{0%,100%{transform:scaleY(.35)}50%{transform:scaleY(1)}}`}</style>
    </div>
  );
}

function RecordingScene({ elapsed }: { elapsed: number }) {
  const total = 160;
  const done = Math.min(total, Math.round(Math.max(0, (elapsed - 400) / 3600) * total));
  const finished = done >= total;
  return (
    <div className="space-y-3">
      <div
        className={`flex items-start gap-3 rounded-2xl border p-3 transition-colors ${
          finished ? "border-emerald-200 bg-emerald-50" : "border-violet-200 bg-violet-50"
        }`}
      >
        {finished ? (
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
        ) : (
          <Loader2 className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-violet-600" />
        )}
        <div className="min-w-0">
          <p className="text-[13px] font-bold text-[#0F1F38]">
            {finished ? "All set: the app speaks every line with Jessica" : `Recording lines with Jessica… ${done} of ${total}`}
          </p>
          <p className="text-[11px] text-slate-600">
            {finished ? "New missions are recorded automatically when published." : "Please keep this page open until it finishes."}
          </p>
        </div>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full transition-[width] duration-100 ${finished ? "bg-emerald-500" : "bg-violet-600"}`}
          style={{ width: `${(done / total) * 100}%` }}
        />
      </div>
      <Bubble show={finished} tone="ok">Students now hear the clear, natural voice 🎉</Bubble>
    </div>
  );
}

function MockTitle({ children }: { children: React.ReactNode }) {
  return <p className="truncate text-sm font-bold text-[#0F1F38]">{children}</p>;
}

function Bubble({ show, tone, children }: { show: boolean; tone: "ok"; children: React.ReactNode }) {
  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold transition-all duration-300 ${
        show ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0"
      } ${tone === "ok" ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" : ""}`}
    >
      <CheckCircle2 className="h-3.5 w-3.5" /> {children}
    </div>
  );
}

function Equalizer({ wide = false }: { wide?: boolean }) {
  return (
    <span className={`mt-1.5 flex h-4 items-end gap-[3px] ${wide ? "" : "justify-center"}`} aria-hidden>
      {Array.from({ length: wide ? 14 : 7 }, (_, i) => (
        <span
          key={i}
          className="w-[3px] origin-bottom rounded-full bg-violet-500"
          style={{ height: "100%", animation: `guideEq ${0.6 + (i % 4) * 0.15}s ease-in-out ${i * 0.07}s infinite` }}
        />
      ))}
    </span>
  );
}

function Typed({ text, from, elapsed }: { text: string; from: number; elapsed: number }) {
  const n = Math.min(text.length, Math.floor((elapsed - from) / 22));
  return (
    <>
      {text.slice(0, n)}
      {n < text.length && <span className="ml-px inline-block h-3.5 w-px animate-pulse bg-slate-500 align-middle" />}
    </>
  );
}
