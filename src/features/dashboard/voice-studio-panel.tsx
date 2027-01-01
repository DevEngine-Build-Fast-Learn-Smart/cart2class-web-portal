"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  AudioLines,
  Check,
  ChevronDown,
  CheckCircle2,
  Gauge,
  KeyRound,
  Library,
  Loader2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  WandSparkles,
} from "lucide-react";

import type { PortalSettings } from "@/lib/portal-settings";
import { VoiceSetupGuide } from "./voice-setup-guide";
import {
  CLOUD_VOICE_MODELS,
  DEFAULT_CLOUD_VOICE,
  KID_VOICES,
  RECOMMENDED_KID_VOICES,
  VOICE_PRESETS,
  VOICE_PREVIEW_LINE,
  VOICE_SAMPLE_LINES,
  pickCloudVoiceSettings,
  type CloudVoiceSettings,
} from "@/lib/voice/voice-shared";

type Voice = {
  id: string;
  name: string;
  fullName: string;
  category: string;
  gender: string | null;
  age: string | null;
  accent: string | null;
  useCase: string | null;
  description: string | null;
  previewUrl: string | null;
  publicOwnerId?: string;
  clonedByCount?: number;
};

type Status = {
  configured: boolean;
  maskedKey: string | null;
  voiceKey: string;
  subscription: {
    tier: string;
    characterCount: number;
    characterLimit: number;
    nextResetUnix: number | null;
    voiceSlotsUsed: number | null;
    voiceLimit: number | null;
    status: string | null;
  } | null;
  subscriptionError: string | null;
  usage: { day: number; characters: number }[];
  voices: Voice[];
  voicesError: string | null;
  kidVoices: {
    id: string;
    name: string;
    style: string;
    gender: string;
    kind: "kid" | "storyteller";
    previewUrl: string;
  }[];
  library: { voiceKey: string; clips: number; bytes: number }[];
  coverage: { total: number; ready: number };
};

const card = "rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm";
const fmt = (n: number) => n.toLocaleString("en-US");
const mb = (bytes: number) => `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

export function VoiceStudioPanel({
  settings,
  onSave,
}: {
  settings: PortalSettings;
  onSave: (partial: Partial<PortalSettings>) => Promise<PortalSettings>;
}) {
  const [status, setStatus] = useState<Status | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [draft, setDraft] = useState<CloudVoiceSettings>(() => pickCloudVoiceSettings(settings));
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [testText, setTestText] = useState(VOICE_PREVIEW_LINE);
  const [testing, setTesting] = useState(false);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [genProgress, setGenProgress] = useState<{ ready: number; total: number } | null>(null);
  const [cleaning, setCleaning] = useState(false);
  const [librarySearch, setLibrarySearch] = useState("kids storyteller");
  const [libraryResults, setLibraryResults] = useState<Voice[] | null>(null);
  const [librarySearching, setLibrarySearching] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const stopGenRef = useRef(false);

  const saved = useMemo(() => pickCloudVoiceSettings(settings), [settings]);
  const dirty = JSON.stringify(saved) !== JSON.stringify(draft);

  useEffect(() => {
    setDraft(pickCloudVoiceSettings(settings));
  }, [settings]);

  const flash = (tone: "ok" | "error", text: string) => {
    setNotice({ tone, text });
    if (tone === "ok") setTimeout(() => setNotice((n) => (n?.text === text ? null : n)), 5000);
  };

  const loadStatus = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch("/api/admin/voice", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not load voice status.");
      setStatus(data as Status);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Could not load voice status.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
    return () => {
      stopGenRef.current = true;
      audioRef.current?.pause();
    };
  }, [loadStatus]);

  useEffect(() => {
    if (!generating) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [generating]);

  const stopAudio = () => {
    audioRef.current?.pause();
    audioRef.current = null;
    setPlayingId(null);
  };

  const playUrl = (id: string, url: string) => {
    if (playingId === id) return stopAudio();
    stopAudio();
    const audio = new Audio(url);
    audioRef.current = audio;
    setPlayingId(id);
    audio.onended = () => setPlayingId((p) => (p === id ? null : p));
    audio.onerror = () => {
      setPlayingId(null);
      flash("error", "That sample could not be played.");
    };
    void audio.play().catch(() => setPlayingId(null));
  };

  const playTest = async () => {
    if (playingId === "test") return stopAudio();
    setTesting(true);
    try {
      const res = await fetch("/api/admin/voice/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...draft, text: testText }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Preview failed.");
      }
      const url = URL.createObjectURL(await res.blob());
      playUrl("test", url);
    } catch (err) {
      flash("error", err instanceof Error ? err.message : "Preview failed.");
    } finally {
      setTesting(false);
    }
  };

  const update = <K extends keyof CloudVoiceSettings>(key: K, value: CloudVoiceSettings[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const chooseVoice = (voice: Voice) =>
    setDraft((d) => ({ ...d, cloudVoiceId: voice.id, cloudVoiceName: voice.name }));

  const save = async (next: CloudVoiceSettings = draft) => {
    if (next.cloudVoiceEnabled && status?.subscription) {
      // About 35 characters per line; each character costs credits.
      const rate = CLOUD_VOICE_MODELS.find((m) => m.id === next.cloudVoiceModel)?.creditsPerChar ?? 1;
      const needed = Math.ceil((status.coverage.total || 0) * 35 * rate);
      const left = Math.max(0, status.subscription.characterLimit - status.subscription.characterCount);
      if (needed > left && !window.confirm(
        `Recording every line needs about ${fmt(needed)} credits, but only ${fmt(left)} are left this month. ` +
          "Some lines would use the robotic iPad voice until credits reset. Save anyway?"
      )) return;
    }
    setSaving(true);
    try {
      await onSave(next);
      await loadStatus();
      if (next.cloudVoiceEnabled) {
        // A new voice needs every line recorded again. Do it right away so the
        // app never falls back to the robotic device voice mid-mission.
        flash("ok", "Voice saved. Recording every line with the new voice…");
        await runGeneration();
      } else {
        flash("ok", "Saved. The app will use the built-in device voice.");
      }
    } catch (err) {
      flash("error", err instanceof Error ? err.message : "Could not save voice settings.");
    } finally {
      setSaving(false);
    }
  };

  const generateAll = async () => {
    if (dirty) {
      flash("error", "Save your voice changes first, then generate clips.");
      return;
    }
    await runGeneration();
  };

  async function runGeneration() {
    stopGenRef.current = false;
    setGenerating(true);
    let generatedTotal = 0;
    try {
      for (let round = 0; round < 200 && !stopGenRef.current; round++) {
        const res = await fetch("/api/admin/voice/generate", { method: "POST" });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Generation failed.");
        generatedTotal += data.generated ?? 0;
        setGenProgress({ ready: data.ready, total: data.total });
        if (data.remaining === 0) break;
        if ((data.generated ?? 0) === 0) throw new Error(data.error || "Some clips could not be generated.");
      }
      flash("ok", generatedTotal ? `Done! ${fmt(generatedTotal)} new clips are ready for the app.` : "Every line already has a clip.");
    } catch (err) {
      flash("error", err instanceof Error ? err.message : "Generation failed.");
    } finally {
      setGenerating(false);
      void loadStatus();
    }
  }

  const cleanup = async () => {
    if (!window.confirm("Delete stored clips from previous voices? The active voice is kept.")) return;
    setCleaning(true);
    try {
      const res = await fetch("/api/admin/voice/clips", { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Cleanup failed.");
      flash("ok", `Removed ${fmt(data.removed)} old clips.`);
      await loadStatus();
    } catch (err) {
      flash("error", err instanceof Error ? err.message : "Cleanup failed.");
    } finally {
      setCleaning(false);
    }
  };

  const searchLibrary = async () => {
    setLibrarySearching(true);
    try {
      const res = await fetch(`/api/admin/voice/library?search=${encodeURIComponent(librarySearch)}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Voice Library is unavailable.");
      setLibraryResults(data.voices as Voice[]);
    } catch (err) {
      flash("error", err instanceof Error ? err.message : "Voice Library is unavailable.");
    } finally {
      setLibrarySearching(false);
    }
  };

  const selectLibraryVoice = (voice: Voice) => {
    setDraft((d) => ({ ...d, cloudVoiceId: voice.id, cloudVoiceName: voice.name }));
    flash("ok", `${voice.name} selected. Try it below, then press “Save voice”.`);
  };

  const sub = status?.subscription;
  const used = sub?.characterCount ?? 0;
  const limit = sub?.characterLimit ?? 0;
  const remaining = Math.max(0, limit - used);
  const usedPct = limit ? Math.min(100, (used / limit) * 100) : 0;
  const resetDate = sub?.nextResetUnix
    ? new Date(sub.nextResetUnix * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : null;
  const model = CLOUD_VOICE_MODELS.find((m) => m.id === draft.cloudVoiceModel) ?? CLOUD_VOICE_MODELS[0];
  const usage = status?.usage ?? [];
  const usageMax = Math.max(1, ...usage.map((u) => u.characters));
  const usage30 = usage.reduce((s, u) => s + u.characters, 0);
  const coverage = genProgress && generating ? genProgress : status?.coverage;
  const coveragePct = coverage?.total ? Math.round((coverage.ready / coverage.total) * 100) : 0;
  const oldFolders = (status?.library ?? []).filter((f) => f.voiceKey !== status?.voiceKey && f.clips > 0);
  const currentFolder = (status?.library ?? []).find((f) => f.voiceKey === status?.voiceKey);

  const voices = useMemo(() => {
    const list = [...(status?.voices ?? [])];
    const rank = (v: Voice) => (v.id === draft.cloudVoiceId ? -2 : RECOMMENDED_KID_VOICES[v.id] ? -1 : 0);
    return list.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
  }, [status?.voices, draft.cloudVoiceId]);

  const slider = (
    label: string,
    hint: [string, string],
    key:
      | "cloudVoiceSpeed"
      | "cloudVoiceStability"
      | "cloudVoiceSimilarity"
      | "cloudVoiceStyle"
      | "cloudVoiceSoundPause"
      | "cloudVoiceSentencePause",
    min: number,
    max: number,
    step: number,
    display: (v: number) => string,
    help?: string
  ) => (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
      <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
        <span>{label}</span>
        <span className="font-bold text-violet-700">{display(draft[key])}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={draft[key]}
        onChange={(e) => update(key, Number(e.target.value))}
        className="mt-2.5 w-full accent-violet-600"
      />
      <div className="mt-1 flex justify-between text-[10px] text-slate-400">
        <span>{hint[0]}</span>
        <span>{hint[1]}</span>
      </div>
      {help && <p className="mt-2 text-[11px] leading-4 text-slate-500">{help}</p>}
    </div>
  );

  const tuningKeys = [
    "cloudVoiceSpeed",
    "cloudVoiceStability",
    "cloudVoiceSimilarity",
    "cloudVoiceStyle",
    "cloudVoiceSpeakerBoost",
    "cloudVoiceSoundPause",
    "cloudVoiceSentencePause",
  ] as const;
  const activePreset = VOICE_PRESETS.find((preset) =>
    tuningKeys.every((k) =>
      typeof preset.tuning[k] === "number"
        ? Math.abs((preset.tuning[k] as number) - (draft[k] as number)) < 0.005
        : preset.tuning[k] === draft[k]
    )
  );
  const isRecommended =
    draft.cloudVoiceId === DEFAULT_CLOUD_VOICE.cloudVoiceId &&
    draft.cloudVoiceModel === DEFAULT_CLOUD_VOICE.cloudVoiceModel &&
    activePreset?.id === VOICE_PRESETS[0].id;
  const missingLines = Math.max(0, (status?.coverage.total ?? 0) - (status?.coverage.ready ?? 0));

  if (loading && !status) {
    return (
      <div className={`${card} flex items-center gap-3 text-sm text-slate-500`}>
        <Loader2 className="h-4 w-4 animate-spin text-violet-600" /> Connecting to ElevenLabs…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {notice && (
        <div
          className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs font-semibold ${
            notice.tone === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-rose-200 bg-rose-50 text-rose-900"
          }`}
        >
          {notice.tone === "ok" ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {loadError && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-900">
          <span>{loadError}</span>
          <button type="button" onClick={() => void loadStatus()} className="underline">
            Retry
          </button>
        </div>
      )}

      <VoiceSetupGuide />

      {/* Plain-language status: is the app ready? */}
      {status?.configured && (
        <div
          id="vs-status"
          className={`scroll-mt-24 flex flex-col gap-3 rounded-2xl border p-4 transition-shadow sm:flex-row sm:items-center sm:justify-between ${
            !saved.cloudVoiceEnabled || (missingLines > 0 && !generating)
              ? "border-amber-200 bg-amber-50"
              : generating
                ? "border-violet-200 bg-violet-50"
                : "border-emerald-200 bg-emerald-50"
          }`}
        >
          <div className="flex items-start gap-3">
            {generating ? (
              <Loader2 className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-violet-600" />
            ) : !saved.cloudVoiceEnabled || missingLines > 0 ? (
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            )}
            <div>
              <p className="text-sm font-bold text-[#0F1F38]">
                {!saved.cloudVoiceEnabled
                  ? "The natural voice is turned off"
                  : generating
                    ? `Recording lines with ${saved.cloudVoiceName}… ${fmt(coverage?.ready ?? 0)} of ${fmt(coverage?.total ?? 0)}`
                    : missingLines > 0
                      ? `${fmt(missingLines)} lines are not recorded yet`
                      : `All set: the app speaks every line with ${saved.cloudVoiceName}`}
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                {!saved.cloudVoiceEnabled
                  ? "Students hear the iPad's built-in voice. Turn the natural voice on below."
                  : generating
                    ? "Please keep this page open until it finishes. It usually takes a few minutes."
                    : missingLines > 0
                      ? "Students hear the robotic iPad voice for those lines until they are recorded."
                      : "New missions are recorded automatically when they are published or assigned."}
              </p>
            </div>
          </div>
          {saved.cloudVoiceEnabled && missingLines > 0 && !generating && (
            <button
              type="button"
              disabled={dirty}
              title={dirty ? "Save or discard your voice changes first." : undefined}
              onClick={() => void generateAll()}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 self-start rounded-xl bg-violet-600 px-4 text-sm font-semibold text-white shadow-sm hover:bg-violet-700 disabled:opacity-50 sm:self-auto"
            >
              <WandSparkles className="h-4 w-4" /> Record missing lines
            </button>
          )}
        </div>
      )}

      {/* Account & credits */}
      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <section className={`${card} space-y-5`}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-600">
                <AudioLines className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold tracking-tight text-[#0F1F38]">ElevenLabs Voice Studio</h2>
                <p className="mt-1 text-[13px] leading-5 text-slate-500">
                  Natural, kid-friendly narration for every mission. Only lesson text is sent to ElevenLabs — never a
                  child&apos;s name or data.
                </p>
              </div>
            </div>
            <span
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                status?.configured && !status.subscriptionError
                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                  : "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  status?.configured && !status.subscriptionError ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
              {status?.configured ? (status.subscriptionError ? "Key needs attention" : "Connected") : "Not configured"}
            </span>
          </div>

          <dl className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
              <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                <KeyRound className="h-3 w-3" /> API key
              </dt>
              <dd className="mt-1 truncate font-mono text-[13px] font-semibold text-[#0F1F38]">
                {status?.maskedKey ?? "Missing"}
              </dd>
              <dd className="mt-0.5 text-[10px] text-slate-400">Stored securely on the server</dd>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Plan</dt>
              <dd className="mt-1 text-[13px] font-bold capitalize text-[#0F1F38]">{sub?.tier ?? "—"}</dd>
              <dd className="mt-0.5 text-[10px] text-slate-400">
                {sub?.voiceLimit != null ? `${sub.voiceSlotsUsed ?? 0}/${sub.voiceLimit} custom voices` : " "}
              </dd>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Credits reset</dt>
              <dd className="mt-1 text-[13px] font-bold text-[#0F1F38]">{resetDate ?? "—"}</dd>
              <dd className="mt-0.5 text-[10px] text-slate-400">Monthly allowance</dd>
            </div>
          </dl>

          {!status?.configured && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              Add <code className="font-mono">ELEVENLABS_API_KEY</code> to the server environment (Vercel → Settings →
              Environment Variables) and redeploy. Until then the app uses the device voice.
            </p>
          )}
          {status?.subscriptionError && status.configured && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              {status.subscriptionError}
            </p>
          )}

          <label
            id="vs-enable"
            className="flex scroll-mt-24 cursor-pointer items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 transition-shadow"
          >
            <div>
              <p className="text-sm font-bold text-[#0F1F38]">Use the ElevenLabs voice in the app</p>
              <p className="text-xs text-slate-500">
                When off — or if a line isn&apos;t ready offline — the app uses the built-in device voice.
              </p>
            </div>
            <input
              type="checkbox"
              checked={draft.cloudVoiceEnabled}
              onChange={(e) => update("cloudVoiceEnabled", e.target.checked)}
              className="h-5 w-5 shrink-0 rounded border-slate-300 accent-violet-600"
            />
          </label>
        </section>

        <section className={`${card} space-y-4`}>
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-bold text-[#0F1F38]">
              <Gauge className="h-4 w-4 text-violet-600" /> Credits this month
            </h3>
            <button
              type="button"
              onClick={() => void loadStatus()}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-slate-500 hover:bg-slate-50"
            >
              <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} /> Refresh
            </button>
          </div>
          <div>
            <div className="flex items-end justify-between">
              <p className="text-2xl font-extrabold tracking-tight text-[#0F1F38]">{fmt(remaining)}</p>
              <p className="text-xs font-semibold text-slate-400">
                of {fmt(limit)} left
              </p>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full ${usedPct > 85 ? "bg-rose-500" : usedPct > 60 ? "bg-amber-500" : "bg-violet-600"}`}
                style={{ width: `${Math.max(usedPct, used ? 1.5 : 0)}%` }}
              />
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500">
              {fmt(used)} used · a typical mission needs about 1,500–3,000 credits, generated once and reused by every
              student.
            </p>
          </div>
          <div>
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
              <span>Last 30 days</span>
              <span>{fmt(usage30)} characters</span>
            </div>
            <div className="mt-2 flex h-16 items-end gap-[3px]" role="img" aria-label="Daily ElevenLabs usage">
              {(usage.length ? usage : Array.from({ length: 30 }, (_, i) => ({ day: i, characters: 0 }))).map((u) => (
                <div
                  key={u.day}
                  title={`${new Date(u.day).toLocaleDateString("en-US", { month: "short", day: "numeric" })}: ${fmt(u.characters)}`}
                  className={`flex-1 rounded-t-sm ${u.characters ? "bg-violet-500/80 hover:bg-violet-600" : "bg-slate-100"}`}
                  style={{ height: `${u.characters ? Math.max(8, (u.characters / usageMax) * 100) : 6}%` }}
                />
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Voice picker */}
      <section id="vs-voice" className={`${card} scroll-mt-24 space-y-4 transition-shadow`}>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-[#0F1F38]">
              <Sparkles className="h-4 w-4 text-violet-600" /> Choose the app voice
            </h3>
            <p className="mt-1 text-[13px] text-slate-500">
              Free samples — tap play to listen. Recommended voices are tuned for K–2 listeners.
            </p>
          </div>
          <p className="text-xs font-semibold text-slate-500">
            Selected: <span className="text-violet-700">{draft.cloudVoiceName}</span>
          </p>
        </div>

        {status?.voicesError && status.configured && (
          <p className="text-xs text-rose-600">{status.voicesError}</p>
        )}

        {/* Kids' favorites */}
        <div className="rounded-2xl bg-gradient-to-br from-amber-50 via-rose-50 to-violet-50 p-4 ring-1 ring-amber-100">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-extrabold text-[#0F1F38]">🧸 Kids&apos; favorites</p>
            <p className="text-[11px] font-medium text-slate-500">
              Every sample reads the same line, so you can compare.
            </p>
          </div>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
            {(status?.kidVoices ?? []).map((voice) => {
              const selected = voice.id === draft.cloudVoiceId;
              return (
                <div
                  key={voice.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setDraft((d) => ({ ...d, cloudVoiceId: voice.id, cloudVoiceName: voice.name }))}
                  onKeyDown={(e) =>
                    (e.key === "Enter" || e.key === " ") &&
                    setDraft((d) => ({ ...d, cloudVoiceId: voice.id, cloudVoiceName: voice.name }))
                  }
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border bg-white/90 p-3 transition ${
                    selected
                      ? "border-violet-500 ring-2 ring-violet-500/25"
                      : "border-white hover:border-violet-200 hover:shadow-sm"
                  }`}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      playUrl(`kid-${voice.id}`, voice.previewUrl);
                    }}
                    aria-label={`Play ${voice.name} sample`}
                    className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-white shadow-sm ${
                      voice.kind === "kid" ? "bg-amber-500 hover:bg-amber-600" : "bg-violet-600 hover:bg-violet-700"
                    }`}
                  >
                    {playingId === `kid-${voice.id}` ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-sm font-bold text-[#0F1F38]">{voice.name}</p>
                      {selected && (
                        <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-violet-600 text-white">
                          <Check className="h-2.5 w-2.5" />
                        </span>
                      )}
                    </div>
                    <p className="truncate text-[11px] text-slate-500">{voice.style}</p>
                    <span
                      className={`mt-1 inline-flex rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide ${
                        voice.kind === "kid" ? "bg-amber-100 text-amber-800" : "bg-violet-100 text-violet-700"
                      }`}
                    >
                      {voice.kind === "kid" ? "Kid voice" : "Storyteller"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {(() => {
          const known =
            KID_VOICES.some((v) => v.id === draft.cloudVoiceId) ||
            (status?.voices ?? []).some((v) => v.id === draft.cloudVoiceId);
          return known ? null : (
            <div className="flex items-center gap-3 rounded-xl border border-violet-500 bg-violet-50/60 p-3.5 ring-1 ring-violet-500/30">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-violet-600 text-white">
                <Check className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-bold text-[#0F1F38]">{draft.cloudVoiceName}</p>
                <p className="text-[11px] text-slate-500">From the Voice Library · use “Hear it before saving” to test</p>
              </div>
            </div>
          );
        })()}

        <p className="pt-1 text-xs font-bold uppercase tracking-wide text-slate-400">More voices</p>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {voices.map((voice) => {
            const selected = voice.id === draft.cloudVoiceId;
            const pick = RECOMMENDED_KID_VOICES[voice.id];
            return (
              <div
                key={voice.id}
                role="button"
                tabIndex={0}
                onClick={() => chooseVoice(voice)}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && chooseVoice(voice)}
                className={`cursor-pointer rounded-xl border p-3.5 transition ${
                  selected
                    ? "border-violet-500 bg-violet-50/60 ring-1 ring-violet-500/30"
                    : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60"
                }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    disabled={!voice.previewUrl}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (voice.previewUrl) playUrl(voice.id, voice.previewUrl);
                    }}
                    aria-label={`Play ${voice.name} sample`}
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-violet-600 text-white shadow-sm hover:bg-violet-700 disabled:bg-slate-300"
                  >
                    {playingId === voice.id ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-sm font-bold text-[#0F1F38]">{voice.name}</p>
                      {selected && (
                        <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-violet-600 text-white">
                          <Check className="h-2.5 w-2.5" />
                        </span>
                      )}
                    </div>
                    <p className="truncate text-[11px] capitalize text-slate-400">
                      {[voice.gender, voice.age?.replace("_", " "), voice.accent].filter(Boolean).join(" · ") ||
                        voice.category}
                    </p>
                    {pick ? (
                      <span className="mt-1.5 inline-flex rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700 ring-1 ring-amber-200">
                        ★ {pick}
                      </span>
                    ) : (
                      <p className="mt-1 line-clamp-1 text-[11px] text-slate-500">
                        {voice.fullName.split(" - ")[1] ?? voice.description ?? ""}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Voice Library search */}
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/50 p-4">
          <p className="flex items-center gap-2 text-sm font-bold text-[#0F1F38]">
            <Library className="h-4 w-4 text-violet-600" /> Find more voices in the ElevenLabs Voice Library
          </p>
          <form
            className="mt-3 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void searchLibrary();
            }}
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                value={librarySearch}
                onChange={(e) => setLibrarySearch(e.target.value)}
                placeholder="e.g. kids storyteller, cheerful teacher"
                className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-sm focus:border-violet-500 focus:outline-none focus:ring-4 focus:ring-violet-100"
              />
            </div>
            <button
              type="submit"
              disabled={librarySearching}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0F1F38] px-3.5 text-xs font-semibold text-white hover:bg-[#162C4E] disabled:opacity-60"
            >
              {librarySearching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
              Search
            </button>
          </form>
          {libraryResults && (
            <div className="mt-3 grid max-h-[420px] gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
              {libraryResults.length === 0 && <p className="text-xs text-slate-500">No voices found. Try another search.</p>}
              {libraryResults.map((voice) => (
                <div key={voice.id} className="flex items-start gap-3 rounded-lg border border-slate-200 bg-white p-3">
                  <button
                    type="button"
                    disabled={!voice.previewUrl}
                    onClick={() => voice.previewUrl && playUrl(`lib-${voice.id}`, voice.previewUrl)}
                    aria-label={`Play ${voice.name} sample`}
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-violet-100 text-violet-700 hover:bg-violet-200 disabled:opacity-40"
                  >
                    {playingId === `lib-${voice.id}` ? <Pause className="h-3.5 w-3.5" /> : <Play className="ml-0.5 h-3.5 w-3.5" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-bold text-[#0F1F38]">{voice.name}</p>
                    <p className="truncate text-[10px] capitalize text-slate-400">
                      {[voice.gender, voice.age?.replace("_", " "), voice.accent].filter(Boolean).join(" · ")}
                    </p>
                    {voice.description && <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500">{voice.description}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => selectLibraryVoice(voice)}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold ${
                      draft.cloudVoiceId === voice.id
                        ? "border-violet-500 bg-violet-50 text-violet-700"
                        : "border-slate-200 text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {draft.cloudVoiceId === voice.id ? <Check className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
                    {draft.cloudVoiceId === voice.id ? "Selected" : "Use"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Fine-tune + test */}
      <section id="vs-style" className={`${card} scroll-mt-24 space-y-5 transition-shadow`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-[#0F1F38]">
              <SlidersHorizontal className="h-4 w-4 text-violet-600" /> How the voice speaks
            </h3>
            <p className="mt-1 text-[13px] text-slate-500">
              Pick a style, listen with the test below, then press <span className="font-semibold">Save voice</span>.
              You can always go back to the recommended setup.
            </p>
          </div>
          <button
            type="button"
            disabled={isRecommended}
            onClick={() => setDraft((d) => ({ ...DEFAULT_CLOUD_VOICE, cloudVoiceEnabled: d.cloudVoiceEnabled }))}
            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {isRecommended ? "Using the recommended setup" : `Use recommended setup (${DEFAULT_CLOUD_VOICE.cloudVoiceName}, clear & slow)`}
          </button>
        </div>

        <div>
          <p className="text-[13px] font-semibold text-slate-700">Speaking style</p>
          <div className="mt-1.5 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {VOICE_PRESETS.map((preset, i) => {
              const selected = activePreset?.id === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setDraft((d) => ({ ...d, ...preset.tuning }))}
                  className={`rounded-xl border p-3 text-left transition ${
                    selected ? "border-violet-500 bg-violet-50/60 ring-1 ring-violet-500/30" : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <p className="text-[13px] font-bold text-[#0F1F38]">{preset.name}</p>
                    {i === 0 && (
                      <span className="rounded-full bg-emerald-50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-emerald-700 ring-1 ring-emerald-200">
                        Recommended
                      </span>
                    )}
                    {selected && <Check className="ml-auto h-3.5 w-3.5 text-violet-600" />}
                  </div>
                  <p className="mt-0.5 text-[11px] leading-4 text-slate-500">{preset.note}</p>
                </button>
              );
            })}
          </div>
          {!activePreset && <p className="mt-1.5 text-[11px] text-slate-500">Custom settings. Pick a style to start over.</p>}
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {slider(
            "Speaking speed",
            ["Slower", "Faster"],
            "cloudVoiceSpeed",
            0.7,
            1.2,
            0.01,
            (v) => (v <= 0.705 ? "Slowest" : `${v.toFixed(2)}x`),
            "For phonics, keep this at the slow end so children hear every sound."
          )}
          {slider(
            "Pause around letter sounds",
            ["None", "Long"],
            "cloudVoiceSoundPause",
            0,
            1,
            0.05,
            (v) => (v < 0.05 ? "Off" : `${v.toFixed(2)} sec`),
            "Silence before and after sounds like “buh”, “kuh” or “sss”, so each sound stands out."
          )}
          {slider(
            "Pause between sentences",
            ["None", "Long"],
            "cloudVoiceSentencePause",
            0,
            1,
            0.05,
            (v) => (v < 0.05 ? "Off" : `${v.toFixed(2)} sec`),
            "A short breath between sentences gives young listeners time to follow."
          )}
        </div>

        <details className="group rounded-xl border border-slate-200">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-[13px] font-semibold text-slate-700">
            <span>Advanced settings (optional)</span>
            <ChevronDown className="h-4 w-4 text-slate-400 transition group-open:rotate-180" />
          </summary>
          <div className="space-y-4 border-t border-slate-100 p-4">
            <div>
              <label className="text-[13px] font-semibold text-slate-700">Voice model</label>
              <div className="mt-1.5 grid gap-2 sm:grid-cols-3">
                {CLOUD_VOICE_MODELS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => update("cloudVoiceModel", m.id)}
                    className={`rounded-xl border p-3 text-left transition ${
                      draft.cloudVoiceModel === m.id
                        ? "border-violet-500 bg-violet-50/60 ring-1 ring-violet-500/30"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <p className="text-[13px] font-bold text-[#0F1F38]">{m.name}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">{m.note}</p>
                  </button>
                ))}
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {slider(
                "Steadiness",
                ["More expressive", "Steadier"],
                "cloudVoiceStability",
                0,
                1,
                0.01,
                (v) => `${Math.round(v * 100)}%`,
                "Steadier keeps every line sounding the same. Lower adds feeling but can vary."
              )}
              {slider(
                "Voice likeness",
                ["Softer", "Closer to voice"],
                "cloudVoiceSimilarity",
                0,
                1,
                0.01,
                (v) => `${Math.round(v * 100)}%`,
                "How closely it copies the chosen voice. Around 80% sounds clearest."
              )}
              {slider(
                "Expression",
                ["Neutral", "Playful"],
                "cloudVoiceStyle",
                0,
                1,
                0.01,
                (v) => `${Math.round(v * 100)}%`,
                "More playful sounds fun but can make sounds less clear. Keep low for phonics."
              )}
            </div>
            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
              <span>
                <span className="block text-sm font-bold text-[#0F1F38]">Speaker boost</span>
                <span className="block text-xs text-slate-500">Crisper voice on iPad speakers. Leave on.</span>
              </span>
              <input
                type="checkbox"
                checked={draft.cloudVoiceSpeakerBoost}
                onChange={(e) => update("cloudVoiceSpeakerBoost", e.target.checked)}
                className="h-5 w-5 rounded border-slate-300 accent-violet-600"
              />
            </label>
          </div>
        </details>

        <div id="vs-test" className="scroll-mt-24 rounded-xl border border-violet-200 bg-violet-50/40 p-4 transition-shadow">
          <label className="text-[13px] font-semibold text-slate-700">Hear it before saving</label>
          <p className="mt-0.5 text-[11px] text-slate-500">Tap a lesson moment, or type your own line.</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {VOICE_SAMPLE_LINES.map((line) => (
              <button
                key={line.label}
                type="button"
                onClick={() => setTestText(line.text)}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                  testText === line.text
                    ? "border-violet-500 bg-white text-violet-700"
                    : "border-slate-200 bg-white text-slate-600 hover:border-violet-300"
                }`}
              >
                {line.label}
              </button>
            ))}
          </div>
          <textarea
            value={testText}
            maxLength={250}
            onChange={(e) => setTestText(e.target.value)}
            rows={2}
            className="mt-1.5 w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-violet-500 focus:outline-none focus:ring-4 focus:ring-violet-100"
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] text-slate-500">
              {testText.length}/250 · uses about {fmt(Math.ceil(testText.length * model.creditsPerChar))} credits
            </span>
            <button
              type="button"
              disabled={testing || !status?.configured || !testText.trim()}
              onClick={() => void playTest()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-violet-700 disabled:opacity-60"
            >
              {testing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : playingId === "test" ? (
                <Pause className="h-3.5 w-3.5" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              {playingId === "test" ? "Stop" : `Play with ${draft.cloudVoiceName}`}
            </button>
          </div>
        </div>

        <div
          id="vs-save"
          className="flex scroll-mt-24 flex-col-reverse gap-3 rounded-xl border-t border-slate-100 pt-4 transition-shadow sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-xs text-slate-500">
            {dirty
              ? `Unsaved changes. Saving records all ${fmt(status?.coverage.total ?? 0)} lines again with these settings (a few minutes).`
              : "Voice settings are saved and live in the app."}
          </p>
          <div className="flex gap-2">
            {dirty && (
              <button
                type="button"
                onClick={() => setDraft(saved)}
                className="h-10 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Discard
              </button>
            )}
            <button
              type="button"
              disabled={!dirty || saving}
              onClick={() => void save()}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#0F1F38] px-5 text-sm font-semibold text-white shadow-sm hover:bg-[#162C4E] disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              Save voice
            </button>
          </div>
        </div>
      </section>

      {/* Clip library */}
      <section className={`${card} space-y-4`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-[#0F1F38]">
              <WandSparkles className="h-4 w-4 text-violet-600" /> Narration clips
            </h3>
            <p className="mt-1 text-[13px] text-slate-500">
              Each line is generated once and stored, so students hear it instantly — even offline after packing a
              mission. New missions are prepared automatically when published or assigned.
            </p>
          </div>
          <button
            type="button"
            disabled={generating || !status?.configured || !draft.cloudVoiceEnabled}
            onClick={() => void generateAll()}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-violet-600 px-4 text-sm font-semibold text-white shadow-sm hover:bg-violet-700 disabled:opacity-50"
          >
            {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <WandSparkles className="h-4 w-4" />}
            {generating ? "Generating…" : "Generate missing clips"}
          </button>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
            <span>
              {fmt(coverage?.ready ?? 0)} of {fmt(coverage?.total ?? 0)} lines ready for {saved.cloudVoiceName}
            </span>
            <span className="text-violet-700">{coveragePct}%</span>
          </div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-violet-600 transition-all" style={{ width: `${coveragePct}%` }} />
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500">
            Includes app phrases and every published mission.{" "}
            {currentFolder ? `${fmt(currentFolder.clips)} clips stored · ${mb(currentFolder.bytes)}.` : ""}
          </p>
        </div>

        {oldFolders.length > 0 && (
          <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-600">
              {fmt(oldFolders.reduce((s, f) => s + f.clips, 0))} clips from previous voices (
              {mb(oldFolders.reduce((s, f) => s + f.bytes, 0))}) are no longer used.
            </p>
            <button
              type="button"
              disabled={cleaning}
              onClick={() => void cleanup()}
              className="inline-flex items-center gap-1.5 self-start rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-60"
            >
              {cleaning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
              Delete old clips
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
