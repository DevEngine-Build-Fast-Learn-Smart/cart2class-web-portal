import { NextResponse } from "next/server";

import { NO_STORE_HEADERS, requireAdminApi } from "@/lib/auth/require-admin-api";
import { addLibraryVoice, ElevenLabsError, searchVoiceLibrary } from "@/lib/voice/elevenlabs";

export const dynamic = "force-dynamic";

const fail = (err: unknown) => {
  const status = err instanceof ElevenLabsError ? err.status : 500;
  return NextResponse.json(
    { error: err instanceof Error ? err.message : "Voice Library is unavailable." },
    { status: status >= 400 ? status : 500, headers: NO_STORE_HEADERS }
  );
};

/** Browse the ElevenLabs Voice Library without leaving the portal. */
export async function GET(request: Request) {
  const auth = await requireAdminApi();
  if ("error" in auth) return auth.error;
  const url = new URL(request.url);
  try {
    const result = await searchVoiceLibrary(
      url.searchParams.get("search") ?? "",
      Math.max(0, Number(url.searchParams.get("page") ?? 0) || 0)
    );
    return NextResponse.json(result, { headers: NO_STORE_HEADERS });
  } catch (err) {
    return fail(err);
  }
}

/** Adds a library voice to the account so it can be used for narration. */
export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if ("error" in auth) return auth.error;
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const publicOwnerId = typeof body.publicOwnerId === "string" ? body.publicOwnerId : "";
  const voiceId = typeof body.voiceId === "string" ? body.voiceId : "";
  const name = typeof body.name === "string" && body.name.trim() ? body.name.trim() : "Cart2Class voice";
  if (!publicOwnerId || !voiceId) {
    return NextResponse.json({ error: "Choose a voice to add." }, { status: 400, headers: NO_STORE_HEADERS });
  }
  try {
    const id = await addLibraryVoice(publicOwnerId, voiceId, name);
    return NextResponse.json({ voiceId: id, name }, { headers: NO_STORE_HEADERS });
  } catch (err) {
    if (err instanceof ElevenLabsError && err.status === 401) {
      return NextResponse.json(
        {
          error:
            "The API key can't add voices yet. In ElevenLabs → API Keys, edit the key and set “Voices” to Write, then try again.",
        },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }
    return fail(err);
  }
}
