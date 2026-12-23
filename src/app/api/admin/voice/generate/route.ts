import { NextResponse } from "next/server";

import { NO_STORE_HEADERS, requireAdminApi } from "@/lib/auth/require-admin-api";
import { activeVoice, allNarrationTexts, cloudVoiceReady, ensureClips } from "@/lib/voice/clips";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Generates the next batch of missing clips for the active voice. The admin
 * page calls this repeatedly until `remaining` reaches 0, showing progress.
 */
export async function POST() {
  const auth = await requireAdminApi();
  if ("error" in auth) return auth.error;

  const voice = await activeVoice();
  if (!cloudVoiceReady(voice)) {
    return NextResponse.json(
      { error: "Turn on the ElevenLabs voice and make sure the API key is configured." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }
  const texts = await allNarrationTexts(auth.admin);
  const result = await ensureClips(texts, { generate: true, maxGenerate: 16, voice });
  return NextResponse.json(
    {
      total: texts.length,
      ready: texts.length - result.remaining,
      generated: result.generated,
      characters: result.characters,
      failed: result.failed,
      remaining: result.remaining,
      error: result.error ?? null,
    },
    { headers: NO_STORE_HEADERS }
  );
}
