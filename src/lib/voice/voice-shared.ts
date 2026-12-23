/**
 * Shared (client + server) ElevenLabs narration configuration.
 * The API key is never part of these settings — it lives only in the
 * server environment variable ELEVENLABS_API_KEY.
 */

export interface CloudVoiceSettings {
  cloudVoiceEnabled: boolean;
  cloudVoiceId: string;
  cloudVoiceName: string;
  cloudVoiceModel: string;
  cloudVoiceStability: number;
  cloudVoiceSimilarity: number;
  cloudVoiceStyle: number;
  cloudVoiceSpeed: number;
  cloudVoiceSpeakerBoost: boolean;
}

/** Tuned for K–2 listeners: warm, steady and a touch slower than adult speech. */
export const DEFAULT_CLOUD_VOICE: CloudVoiceSettings = {
  cloudVoiceEnabled: true,
  cloudVoiceId: "cgSgspJ2msm6clMCkdW9",
  cloudVoiceName: "Jessica",
  cloudVoiceModel: "eleven_multilingual_v2",
  cloudVoiceStability: 0.55,
  cloudVoiceSimilarity: 0.75,
  cloudVoiceStyle: 0.15,
  cloudVoiceSpeed: 0.92,
  cloudVoiceSpeakerBoost: true,
};

export const RECOMMENDED_KID_VOICES: Record<string, string> = {
  cgSgspJ2msm6clMCkdW9: "Top pick · playful, bright & warm",
  XrExE9yKIg1WjnnlVkGX: "Upbeat educator",
  hpp4J3VqNfWAUOO0d1Us: "Bright, warm & clear",
  FGY2WhTYpPnrIDTdsKH5: "Enthusiastic & fun",
  Xb7hH8MSUJpSbSDYk0k2: "Clear educator (British)",
};

/**
 * Hand-picked ElevenLabs Voice Library voices that young children love.
 * Library voices work directly through the API — no need to add them first.
 * Each has a stored sample of the same kid line for easy comparison.
 */
export const KID_VOICES: ReadonlyArray<{
  id: string;
  name: string;
  style: string;
  gender: "female" | "male";
  kind: "kid" | "storyteller";
}> = [
  { id: "XjGYkUkzth8BPs29fmcV", name: "Teddy Twinkle", style: "Cute cartoon boy", gender: "male", kind: "kid" },
  { id: "Nggzl2QAXh3OijoXD116", name: "Candy", style: "Sweet, bubbly & bright", gender: "female", kind: "kid" },
  { id: "0luPAj5RsdhmnkZaiYcb", name: "Kittie", style: "Playful young character", gender: "female", kind: "kid" },
  { id: "Q9tvtUZSrZWvXOcpOOLK", name: "Jasmine", style: "Natural young girl", gender: "female", kind: "kid" },
  { id: "2OEeJcYw2f3bWMzzjVMU", name: "Clara", style: "Enchanting children's storyteller", gender: "female", kind: "storyteller" },
  { id: "AqDlTqiSASf1NfLfcjjM", name: "Luna", style: "Gentle, nurturing storyteller", gender: "female", kind: "storyteller" },
  { id: "JYUzXNeyCPmymMkfcicu", name: "Jon", style: "Warm children's storyteller", gender: "male", kind: "storyteller" },
];

export const CLOUD_VOICE_MODELS: ReadonlyArray<{
  id: string;
  name: string;
  note: string;
  creditsPerChar: number;
}> = [
  {
    id: "eleven_multilingual_v2",
    name: "Multilingual v2",
    note: "Most natural & consistent — recommended",
    creditsPerChar: 1,
  },
  {
    id: "eleven_v3",
    name: "Eleven v3",
    note: "Most expressive storytelling",
    creditsPerChar: 1,
  },
  {
    id: "eleven_turbo_v2_5",
    name: "Turbo v2.5",
    note: "Good quality · half the credits",
    creditsPerChar: 0.5,
  },
  {
    id: "eleven_flash_v2_5",
    name: "Flash v2.5",
    note: "Fastest · half the credits",
    creditsPerChar: 0.5,
  },
];

export const VOICE_PREVIEW_LINE =
  "Hi explorer! Can you find something that starts with buh, like banana? Let's go shopping!";

export function pickCloudVoiceSettings(source: Partial<CloudVoiceSettings>): CloudVoiceSettings {
  const num = (v: unknown, fallback: number, min: number, max: number) => {
    const n = typeof v === "number" && Number.isFinite(v) ? v : fallback;
    return Math.min(max, Math.max(min, n));
  };
  return {
    cloudVoiceEnabled:
      typeof source.cloudVoiceEnabled === "boolean"
        ? source.cloudVoiceEnabled
        : DEFAULT_CLOUD_VOICE.cloudVoiceEnabled,
    cloudVoiceId: (source.cloudVoiceId || DEFAULT_CLOUD_VOICE.cloudVoiceId).trim(),
    cloudVoiceName: (source.cloudVoiceName || DEFAULT_CLOUD_VOICE.cloudVoiceName).trim(),
    cloudVoiceModel: CLOUD_VOICE_MODELS.some((m) => m.id === source.cloudVoiceModel)
      ? (source.cloudVoiceModel as string)
      : DEFAULT_CLOUD_VOICE.cloudVoiceModel,
    cloudVoiceStability: num(source.cloudVoiceStability, DEFAULT_CLOUD_VOICE.cloudVoiceStability, 0, 1),
    cloudVoiceSimilarity: num(source.cloudVoiceSimilarity, DEFAULT_CLOUD_VOICE.cloudVoiceSimilarity, 0, 1),
    cloudVoiceStyle: num(source.cloudVoiceStyle, DEFAULT_CLOUD_VOICE.cloudVoiceStyle, 0, 1),
    cloudVoiceSpeed: num(source.cloudVoiceSpeed, DEFAULT_CLOUD_VOICE.cloudVoiceSpeed, 0.7, 1.2),
    cloudVoiceSpeakerBoost:
      typeof source.cloudVoiceSpeakerBoost === "boolean"
        ? source.cloudVoiceSpeakerBoost
        : DEFAULT_CLOUD_VOICE.cloudVoiceSpeakerBoost,
  };
}

/**
 * Canonical text form used for clip identity. MUST stay identical to
 * `NarrationPhrases.normalize` in the Flutter app.
 */
export function normalizeNarration(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}
