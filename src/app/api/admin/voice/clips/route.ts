import { NextResponse } from "next/server";

import { NO_STORE_HEADERS, requireAdminApi } from "@/lib/auth/require-admin-api";
import { activeVoice, clipLibraryStats, deleteVoiceFolder } from "@/lib/voice/clips";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Deletes stored clips from previous voices (never the active voice). */
export async function DELETE() {
  const auth = await requireAdminApi();
  if ("error" in auth) return auth.error;
  const { voiceKey } = await activeVoice();
  const folders = await clipLibraryStats(auth.admin);
  let removed = 0;
  for (const folder of folders) {
    if (folder.voiceKey !== voiceKey) removed += await deleteVoiceFolder(folder.voiceKey, auth.admin);
  }
  return NextResponse.json({ removed }, { headers: NO_STORE_HEADERS });
}
