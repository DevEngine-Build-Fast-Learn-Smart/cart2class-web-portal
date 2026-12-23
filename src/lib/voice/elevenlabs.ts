import type { CloudVoiceSettings } from "./voice-shared";

/**
 * Minimal server-side ElevenLabs client. The API key is read only from the
 * ELEVENLABS_API_KEY environment variable and is never returned to a browser
 * or the app — callers only ever see a masked form.
 */

const API = "https://api.elevenlabs.io";

export class ElevenLabsError extends Error {
  constructor(message: string, readonly status = 500) {
    super(message);
  }
}

export function elevenLabsKey(): string | null {
  const key = process.env.ELEVENLABS_API_KEY?.trim();
  return key ? key : null;
}

export function maskedElevenLabsKey(): string | null {
  const key = elevenLabsKey();
  if (!key) return null;
  return `${key.slice(0, 3)}••••••••${key.slice(-4)}`;
}

async function call(path: string, init: RequestInit = {}): Promise<Response> {
  const key = elevenLabsKey();
  if (!key) throw new ElevenLabsError("ElevenLabs API key is not configured on the server.", 503);
  const res = await fetch(`${API}${path}`, {
    ...init,
    cache: "no-store",
    headers: { "xi-api-key": key, ...(init.headers ?? {}) },
  });
  if (!res.ok) {
    let detail = "";
    try {
      const body = (await res.json()) as { detail?: { message?: string; status?: string } | string };
      detail = typeof body.detail === "string" ? body.detail : body.detail?.message || body.detail?.status || "";
    } catch {
      /* non-JSON error body */
    }
    const message =
      res.status === 401
        ? `ElevenLabs refused the request (permission). ${detail}`.trim()
        : res.status === 429
          ? "ElevenLabs is busy or the credit limit was reached. Please try again shortly."
          : `ElevenLabs error ${res.status}. ${detail}`.trim();
    throw new ElevenLabsError(message, res.status);
  }
  return res;
}

export interface ElevenSubscription {
  tier: string;
  characterCount: number;
  characterLimit: number;
  nextResetUnix: number | null;
  voiceSlotsUsed: number | null;
  voiceLimit: number | null;
  status: string | null;
  billingPeriod: string | null;
  currency: string | null;
  renewalUnix: number | null;
  renewalAmountCents: number | null;
}

export async function getSubscription(): Promise<ElevenSubscription> {
  const j = (await (await call("/v1/user/subscription")).json()) as Record<string, unknown>;
  const n = (v: unknown) => (typeof v === "number" ? v : null);
  return {
    tier: String(j.tier ?? "unknown"),
    characterCount: n(j.character_count) ?? 0,
    characterLimit: n(j.character_limit) ?? 0,
    nextResetUnix: n(j.next_character_count_reset_unix),
    voiceSlotsUsed: n(j.voice_slots_used),
    voiceLimit: n(j.voice_limit),
    status: typeof j.status === "string" ? j.status : null,
    billingPeriod: typeof j.billing_period === "string" ? j.billing_period : null,
    currency: typeof j.currency === "string" ? j.currency : null,
    renewalUnix: n((j.next_invoice as Record<string, unknown> | null)?.next_payment_attempt_unix),
    renewalAmountCents: n((j.next_invoice as Record<string, unknown> | null)?.amount_due_cents),
  };
}

export interface ElevenVoice {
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
}

export async function listAccountVoices(): Promise<ElevenVoice[]> {
  const j = (await (await call("/v1/voices?show_legacy=false")).json()) as {
    voices?: Array<Record<string, unknown>>;
  };
  return (j.voices ?? []).map((v) => {
    const labels = (v.labels ?? {}) as Record<string, string>;
    const fullName = String(v.name ?? "Voice");
    return {
      id: String(v.voice_id),
      name: fullName.split(" - ")[0].trim(),
      fullName,
      category: String(v.category ?? "premade"),
      gender: labels.gender ?? null,
      age: labels.age ?? null,
      accent: labels.accent ?? null,
      useCase: labels.use_case ?? null,
      description: labels.descriptive ?? (typeof v.description === "string" ? v.description : null),
      previewUrl: typeof v.preview_url === "string" ? v.preview_url : null,
    };
  });
}

export interface LibraryVoice extends ElevenVoice {
  publicOwnerId: string;
  clonedByCount: number;
}

export async function searchVoiceLibrary(search: string, page = 0): Promise<{ voices: LibraryVoice[]; hasMore: boolean }> {
  const params = new URLSearchParams({
    page_size: "24",
    page: String(page),
    language: "en",
    sort: "trending",
  });
  if (search.trim()) params.set("search", search.trim().slice(0, 80));
  const j = (await (await call(`/v1/shared-voices?${params}`)).json()) as {
    voices?: Array<Record<string, unknown>>;
    has_more?: boolean;
  };
  const voices = (j.voices ?? []).map((v) => ({
    id: String(v.voice_id),
    publicOwnerId: String(v.public_owner_id),
    name: String(v.name ?? "Voice").split(" - ")[0].trim(),
    fullName: String(v.name ?? "Voice"),
    category: String(v.category ?? "library"),
    gender: (v.gender as string) ?? null,
    age: (v.age as string) ?? null,
    accent: (v.accent as string) ?? null,
    useCase: (v.use_case as string) ?? null,
    description: typeof v.description === "string" ? v.description.slice(0, 220) : null,
    previewUrl: typeof v.preview_url === "string" ? v.preview_url : null,
    clonedByCount: typeof v.cloned_by_count === "number" ? v.cloned_by_count : 0,
  }));
  return { voices, hasMore: Boolean(j.has_more) };
}

export async function addLibraryVoice(publicOwnerId: string, voiceId: string, name: string): Promise<string> {
  const res = await call(
    `/v1/voices/add/${encodeURIComponent(publicOwnerId)}/${encodeURIComponent(voiceId)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ new_name: name.slice(0, 60) }),
    }
  );
  const j = (await res.json()) as { voice_id?: string };
  return j.voice_id ?? voiceId;
}

export async function getCharacterStats(days = 30): Promise<{ day: number; characters: number }[]> {
  const end = Date.now();
  const start = end - days * 24 * 60 * 60 * 1000;
  const j = (await (
    await call(`/v1/usage/character-stats?start_unix=${start}&end_unix=${end}&aggregation_interval=day`)
  ).json()) as { time?: number[]; usage?: Record<string, number[]> };
  const time = j.time ?? [];
  const series = Object.values(j.usage ?? {});
  return time.map((day, i) => ({
    day,
    characters: series.reduce((sum, values) => sum + (values?.[i] ?? 0), 0),
  }));
}

/** Gentle text clean-up so symbols are read naturally to young children. */
export function prepareSpeechText(text: string): string {
  return text
    .replace(/\/([a-z]{1,3})\//gi, "$1")
    .replace(/\s\+\s/g, " plus ")
    .replace(/\s=\s/g, " equals ")
    .replace(/\s&\s/g, " and ")
    .replace(/\u2060/g, "");
}

export async function synthesizeSpeech(text: string, voice: CloudVoiceSettings): Promise<Buffer> {
  const res = await call(
    `/v1/text-to-speech/${encodeURIComponent(voice.cloudVoiceId)}?output_format=mp3_44100_128`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "audio/mpeg" },
      body: JSON.stringify({
        text: prepareSpeechText(text),
        model_id: voice.cloudVoiceModel,
        voice_settings: {
          stability: voice.cloudVoiceStability,
          similarity_boost: voice.cloudVoiceSimilarity,
          style: voice.cloudVoiceStyle,
          use_speaker_boost: voice.cloudVoiceSpeakerBoost,
          speed: voice.cloudVoiceSpeed,
        },
      }),
    }
  );
  return Buffer.from(await res.arrayBuffer());
}
