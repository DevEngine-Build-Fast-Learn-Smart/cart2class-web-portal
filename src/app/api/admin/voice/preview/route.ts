import { NextResponse } from "next/server";

import { NO_STORE_HEADERS, requireAdminApi } from "@/lib/auth/require-admin-api";
import { ElevenLabsError, synthesizeSpeech } from "@/lib/voice/elevenlabs";
import { normalizeNarration, pickCloudVoiceSettings, VOICE_PREVIEW_LINE } from "@/lib/voice/voice-shared";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

/** Speaks a short test line with unsaved voice settings (uses a few credits). */
export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if ("error" in auth) return auth.error;

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const text = normalizeNarration(typeof body.text === "string" && body.text.trim() ? body.text : VOICE_PREVIEW_LINE);
  if (text.length > 250) {
    return NextResponse.json({ error: "Keep the test line under 250 characters." }, { status: 400, headers: NO_STORE_HEADERS });
  }
  try {
    const audio = await synthesizeSpeech(text, pickCloudVoiceSettings(body));
    return new NextResponse(new Uint8Array(audio), {
      headers: { ...NO_STORE_HEADERS, "Content-Type": "audio/mpeg", "Content-Length": String(audio.length) },
    });
  } catch (err) {
    const status = err instanceof ElevenLabsError ? err.status : 500;
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Preview failed." },
      { status: status >= 400 ? status : 500, headers: NO_STORE_HEADERS }
    );
  }
}
