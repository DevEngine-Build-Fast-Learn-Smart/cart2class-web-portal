import { NextResponse } from "next/server";

import { requireStudentSession } from "@/lib/student-session";
import { activeVoice, clipBaseUrl, cloudVoiceReady, ensureClips, sanitizeTexts } from "@/lib/voice/clips";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const NO_STORE = { "Cache-Control": "no-store" };

/**
 * App narration clips. Returns a URL for each requested line that already has
 * a clip. Missing lines are generated only for a signed-in student session, so
 * this endpoint cannot be used anonymously to spend ElevenLabs credits.
 * Only mission and app text is ever sent — never a child's name or data.
 */
export async function POST(request: Request) {
  const voice = await activeVoice();
  const body = (await request.json().catch(() => ({}))) as { texts?: unknown };
  const texts = sanitizeTexts(body.texts, 80);

  const base = { enabled: cloudVoiceReady(voice), voiceKey: voice.voiceKey, baseUrl: clipBaseUrl() };
  if (!base.enabled || !texts.length) {
    return NextResponse.json({ ...base, clips: {} }, { headers: NO_STORE });
  }

  let signedIn = false;
  if (request.headers.get("authorization")) {
    try {
      await requireStudentSession(request);
      signedIn = true;
    } catch {
      signedIn = false;
    }
  }

  try {
    const result = await ensureClips(texts, { generate: signedIn, maxGenerate: 60, voice });
    return NextResponse.json(
      { ...base, clips: result.clips, generated: result.generated, remaining: result.remaining },
      { headers: NO_STORE }
    );
  } catch (err) {
    console.error("Voice clips error", err);
    return NextResponse.json({ ...base, clips: {}, error: "Voice clips are unavailable right now." }, { status: 200, headers: NO_STORE });
  }
}
