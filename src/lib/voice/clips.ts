import crypto from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

import { createAdminClient } from "@/lib/supabase/admin";
import { getServerPortalSettings } from "@/lib/portal-settings-server";
import { elevenLabsKey, synthesizeSpeech } from "./elevenlabs";
import { appPhrases, missionPhrases, type MissionNarrationInput } from "./narration-phrases";
import { DEMO_MISSION_PHRASES } from "./demo-mission-phrases";
import { normalizeNarration, pickCloudVoiceSettings, type CloudVoiceSettings } from "./voice-shared";

/**
 * Narration clip cache.
 *
 * Each line is generated once per voice configuration and stored publicly at
 *   app-audio/voice/{voiceKey}/{sha256(text)[0..32]}.mp3
 * The voice key changes whenever the voice or its settings change, so the app
 * never plays a clip made with an old voice. The app derives the same URL
 * from the text, so it can download clips without asking the server first.
 */

export const VOICE_BUCKET = "app-audio";
export const VOICE_FOLDER = "voice";
export const MAX_CLIP_CHARS = 600;
const GENERATE_CONCURRENCY = 4;

export function voiceKeyFor(v: CloudVoiceSettings): string {
  const raw = [
    v.cloudVoiceId,
    v.cloudVoiceModel,
    v.cloudVoiceStability.toFixed(2),
    v.cloudVoiceSimilarity.toFixed(2),
    v.cloudVoiceStyle.toFixed(2),
    v.cloudVoiceSpeed.toFixed(2),
    v.cloudVoiceSpeakerBoost ? "1" : "0",
    v.cloudVoiceSoundPause.toFixed(2),
    v.cloudVoiceSentencePause.toFixed(2),
    // Bump when prepareSpeechText changes, so every clip is re-recorded.
    "v3",
  ].join("|");
  return crypto.createHash("sha256").update(raw).digest("hex").slice(0, 12);
}

/** MUST match `NarrationPhrases.clipId` in the Flutter app. */
export function clipId(text: string): string {
  return crypto.createHash("sha256").update(normalizeNarration(text), "utf8").digest("hex").slice(0, 32);
}

export function clipBaseUrl(): string {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "") ?? "";
  return `${url}/storage/v1/object/public/${VOICE_BUCKET}`;
}

export function clipUrl(voiceKey: string, id: string): string {
  return `${clipBaseUrl()}/${VOICE_FOLDER}/${voiceKey}/${id}.mp3`;
}

export async function activeVoice(): Promise<CloudVoiceSettings & { voiceKey: string }> {
  const settings = pickCloudVoiceSettings(await getServerPortalSettings());
  return { ...settings, voiceKey: voiceKeyFor(settings) };
}

export function cloudVoiceReady(v: CloudVoiceSettings): boolean {
  return v.cloudVoiceEnabled && Boolean(elevenLabsKey());
}

async function listFolder(admin: SupabaseClient, folder: string): Promise<{ name: string; size: number }[]> {
  const out: { name: string; size: number }[] = [];
  for (let offset = 0; offset < 50_000; offset += 1000) {
    const { data, error } = await admin.storage
      .from(VOICE_BUCKET)
      .list(folder, { limit: 1000, offset, sortBy: { column: "name", order: "asc" } });
    if (error || !data?.length) break;
    for (const item of data) {
      const size = Number((item.metadata as { size?: number } | null)?.size ?? 0);
      out.push({ name: item.name, size });
    }
    if (data.length < 1000) break;
  }
  return out;
}

export async function existingClipIds(voiceKey: string, admin = createAdminClient()): Promise<Set<string>> {
  const items = await listFolder(admin, `${VOICE_FOLDER}/${voiceKey}`);
  return new Set(items.filter((i) => i.name.endsWith(".mp3")).map((i) => i.name.slice(0, -4)));
}

/** Clip folders per voice key (current and older voices) with counts and sizes. */
export async function clipLibraryStats(admin = createAdminClient()) {
  const { data: folders } = await admin.storage.from(VOICE_BUCKET).list(VOICE_FOLDER, { limit: 1000 });
  const stats: { voiceKey: string; clips: number; bytes: number }[] = [];
  for (const folder of folders ?? []) {
    if (folder.id) continue; // files have ids; folders do not
    const items = await listFolder(admin, `${VOICE_FOLDER}/${folder.name}`);
    stats.push({
      voiceKey: folder.name,
      clips: items.filter((i) => i.name.endsWith(".mp3")).length,
      bytes: items.reduce((sum, i) => sum + i.size, 0),
    });
  }
  return stats;
}

export async function deleteVoiceFolder(voiceKey: string, admin = createAdminClient()): Promise<number> {
  if (!/^[a-f0-9]{12}$/.test(voiceKey)) return 0;
  const items = await listFolder(admin, `${VOICE_FOLDER}/${voiceKey}`);
  let removed = 0;
  for (let i = 0; i < items.length; i += 500) {
    const batch = items.slice(i, i + 500).map((item) => `${VOICE_FOLDER}/${voiceKey}/${item.name}`);
    const { error } = await admin.storage.from(VOICE_BUCKET).remove(batch);
    if (!error) removed += batch.length;
  }
  return removed;
}

export function sanitizeTexts(input: unknown, max = 60): string[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of input) {
    if (typeof raw !== "string") continue;
    const text = normalizeNarration(raw);
    if (!text || text.length > MAX_CLIP_CHARS || seen.has(text)) continue;
    seen.add(text);
    out.push(text);
    if (out.length >= max) break;
  }
  return out;
}

async function runPool<T>(items: T[], size: number, worker: (item: T) => Promise<void>) {
  let index = 0;
  const runners = Array.from({ length: Math.min(size, items.length) }, async () => {
    while (index < items.length) {
      const item = items[index++];
      await worker(item);
    }
  });
  await Promise.all(runners);
}

export interface EnsureResult {
  voiceKey: string;
  clips: Record<string, string | null>;
  generated: number;
  characters: number;
  failed: number;
  remaining: number;
  error?: string;
}

/**
 * Returns a URL for every text that has a clip. When `generate` is true,
 * missing clips are created (at most `maxGenerate` per call).
 */
export async function ensureClips(
  texts: string[],
  options: { generate: boolean; maxGenerate?: number; voice?: CloudVoiceSettings & { voiceKey: string } }
): Promise<EnsureResult> {
  const voice = options.voice ?? (await activeVoice());
  const admin = createAdminClient();
  const existing = await existingClipIds(voice.voiceKey, admin);
  const clips: Record<string, string | null> = {};
  const missing: string[] = [];
  for (const text of texts) {
    const id = clipId(text);
    if (existing.has(id)) clips[text] = clipUrl(voice.voiceKey, id);
    else {
      clips[text] = null;
      missing.push(text);
    }
  }

  let generated = 0;
  let characters = 0;
  let failed = 0;
  let firstError: string | undefined;
  const canGenerate = options.generate && cloudVoiceReady(voice);
  const batch = canGenerate ? missing.slice(0, options.maxGenerate ?? missing.length) : [];

  await runPool(batch, GENERATE_CONCURRENCY, async (text) => {
    try {
      const audio = await synthesizeSpeech(text, voice);
      const id = clipId(text);
      const { error } = await admin.storage
        .from(VOICE_BUCKET)
        .upload(`${VOICE_FOLDER}/${voice.voiceKey}/${id}.mp3`, audio, {
          contentType: "audio/mpeg",
          cacheControl: "31536000",
          upsert: true,
        });
      if (error) throw new Error(error.message);
      clips[text] = clipUrl(voice.voiceKey, id);
      generated += 1;
      characters += text.length;
    } catch (err) {
      failed += 1;
      firstError ??= err instanceof Error ? err.message : "Clip generation failed.";
    }
  });

  return {
    voiceKey: voice.voiceKey,
    clips,
    generated,
    characters,
    failed,
    remaining: Object.values(clips).filter((url) => !url).length,
    error: firstError,
  };
}

/** Loads exactly the narrated content the student app receives for a mission. */
export async function loadMissionNarration(
  admin: SupabaseClient,
  missionId: string
): Promise<MissionNarrationInput | null> {
  const { data: mission } = await admin
    .from("missions")
    .select("id,title,stars,opens_at")
    .eq("id", missionId)
    .maybeSingle();
  if (!mission) return null;
  // The app shows "opens on M/D" from each class assignment's start time.
  const { data: upcoming } = await admin
    .from("mission_assignments")
    .select("available_at")
    .eq("mission_id", missionId)
    .gt("available_at", new Date().toISOString())
    .limit(50);
  const [{ data: version }, { data: products }] = await Promise.all([
    admin
      .from("mission_versions")
      .select("id")
      .eq("mission_id", missionId)
      .order("version_number", { ascending: false })
      .limit(1)
      .maybeSingle(),
    admin
      .from("mission_products")
      .select("name")
      .eq("mission_id", missionId)
      .eq("is_available", true)
      .order("order_index"),
  ]);
  const { data: stages } = version
    ? await admin.from("mission_stages").select("id,stage_key").eq("mission_version_id", version.id)
    : { data: [] as { id: string; stage_key: string }[] };
  const stageIds = (stages ?? []).map((s) => s.id);
  const { data: questions } = stageIds.length
    ? await admin
        .from("mission_questions")
        .select("stage_id,question_order,prompt_text,spoken_prompt,hint_text,answer_config,question_kind")
        .in("stage_id", stageIds)
        .order("question_order")
    : { data: [] as Record<string, unknown>[] };
  const keyOf = new Map((stages ?? []).map((s) => [s.id, s.stage_key]));
  const sounds: MissionNarrationInput["sounds"] = [];
  const math: MissionNarrationInput["math"] = [];
  const budgets: NonNullable<MissionNarrationInput["budgets"]> = [];
  let sightWords: MissionNarrationInput["sightWords"] = null;
  for (const q of (questions ?? []) as Array<{
    stage_id: string;
    prompt_text: string | null;
    spoken_prompt: string | null;
    hint_text: string | null;
    question_kind?: string | null;
    answer_config: {
      options?: unknown;
      budgetCents?: number;
      items?: { name?: string; priceCents?: number }[];
      words?: string[];
      sentences?: { text?: string }[];
    } | null;
  }>) {
    if (q.question_kind === "budget" && q.answer_config) {
      budgets.push({
        budgetCents: Number(q.answer_config.budgetCents ?? 0),
        items: (q.answer_config.items ?? []).map((i) => ({ name: String(i?.name ?? ""), priceCents: Number(i?.priceCents ?? 0) })),
      });
    }
    if (q.question_kind === "sight_words" && q.answer_config) {
      sightWords = {
        words: (q.answer_config.words ?? []).map(String),
        sentences: (q.answer_config.sentences ?? []).map((s) => ({ text: String(s?.text ?? "") })),
      };
      continue;
    }
    const options = Array.isArray(q.answer_config?.options) ? q.answer_config!.options!.map(String) : [];
    const prompt = q.prompt_text ?? "";
    const spoken = q.spoken_prompt ?? prompt;
    const stage = keyOf.get(q.stage_id);
    if (stage === "phonemic_awareness") {
      sounds.push({ spoken, hint: q.hint_text ?? "Listen carefully and try again.", options });
    } else if (stage === "math") {
      math.push({ prompt, spoken, hint: q.hint_text ?? null, options });
    }
  }
  return {
    title: String(mission.title ?? ""),
    stars: Number(mission.stars ?? 0),
    opensAt: [mission.opens_at, ...(upcoming ?? []).map((a) => a.available_at)].map((v) => (v ? String(v) : null)),
    products: (products ?? []).map((p) => ({ name: String(p.name ?? "") })),
    sounds,
    math,
    budgets,
    sightWords,
  };
}

export async function missionNarrationTexts(missionId: string, admin = createAdminClient()): Promise<string[]> {
  const input = await loadMissionNarration(admin, missionId);
  return input ? missionPhrases(input) : [];
}

/** App phrases plus every published, approved or featured mission. */
export async function allNarrationTexts(admin = createAdminClient()): Promise<string[]> {
  const { data: missions } = await admin
    .from("missions")
    .select("id")
    .eq("status", "published")
    .in("sharing_status", ["approved", "featured"]);
  const texts = [...appPhrases(), ...DEMO_MISSION_PHRASES];
  for (const m of missions ?? []) {
    texts.push(...(await missionNarrationTexts(m.id, admin)));
  }
  return sanitizeTexts(texts, 100_000);
}

/** Fire-and-forget pre-generation for one mission (used after publish/assign). */
export async function pregenerateMissionVoice(missionId: string): Promise<void> {
  try {
    const voice = await activeVoice();
    if (!cloudVoiceReady(voice) || !missionId) return;
    const texts = sanitizeTexts(await missionNarrationTexts(missionId), 400);
    if (texts.length) await ensureClips(texts, { generate: true, voice });
  } catch (err) {
    console.error("Mission voice pre-generation failed", err);
  }
}
