import { NextResponse } from "next/server";

import { NO_STORE_HEADERS, requireAdminApi } from "@/lib/auth/require-admin-api";
import {
  getCharacterStats,
  getSubscription,
  listAccountVoices,
  maskedElevenLabsKey,
} from "@/lib/voice/elevenlabs";
import {
  activeVoice,
  allNarrationTexts,
  clipId,
  clipLibraryStats,
  existingClipIds,
} from "@/lib/voice/clips";
import { CLOUD_VOICE_MODELS, KID_VOICES } from "@/lib/voice/voice-shared";
import { clipBaseUrl } from "@/lib/voice/clips";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

async function settle<T>(work: Promise<T>): Promise<{ data: T | null; error: string | null }> {
  try {
    return { data: await work, error: null };
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : "Unavailable" };
  }
}

/** Admin voice dashboard: account, credits, usage, voices and clip coverage. */
export async function GET() {
  const auth = await requireAdminApi();
  if ("error" in auth) return auth.error;

  const maskedKey = maskedElevenLabsKey();
  const voice = await activeVoice();

  const [subscription, usage, voices, library, coverage] = await Promise.all([
    maskedKey ? settle(getSubscription()) : Promise.resolve({ data: null, error: "Not configured" }),
    maskedKey ? settle(getCharacterStats(30)) : Promise.resolve({ data: null, error: "Not configured" }),
    maskedKey ? settle(listAccountVoices()) : Promise.resolve({ data: null, error: "Not configured" }),
    settle(clipLibraryStats(auth.admin)),
    settle(
      (async () => {
        const [texts, existing] = await Promise.all([
          allNarrationTexts(auth.admin),
          existingClipIds(voice.voiceKey, auth.admin),
        ]);
        return { total: texts.length, ready: texts.filter((t) => existing.has(clipId(t))).length };
      })()
    ),
  ]);

  return NextResponse.json(
    {
      configured: Boolean(maskedKey),
      maskedKey,
      voiceKey: voice.voiceKey,
      subscription: subscription.data,
      subscriptionError: subscription.error,
      usage: usage.data ?? [],
      voices: voices.data ?? [],
      voicesError: voices.error,
      models: CLOUD_VOICE_MODELS,
      kidVoices: KID_VOICES.map((v) => ({ ...v, previewUrl: `${clipBaseUrl()}/voice-previews/${v.id}.mp3` })),
      library: library.data ?? [],
      coverage: coverage.data ?? { total: 0, ready: 0 },
    },
    { headers: NO_STORE_HEADERS }
  );
}
