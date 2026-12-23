import { NextResponse } from "next/server";

import { NO_STORE_HEADERS, requireAdminApi } from "@/lib/auth/require-admin-api";
import { getSubscription, maskedElevenLabsKey } from "@/lib/voice/elevenlabs";

export const dynamic = "force-dynamic";

/** Lightweight ElevenLabs credit + renewal summary for the admin overview. */
export async function GET() {
  const auth = await requireAdminApi();
  if ("error" in auth) return auth.error;
  if (!maskedElevenLabsKey()) {
    return NextResponse.json({ configured: false }, { headers: NO_STORE_HEADERS });
  }
  try {
    return NextResponse.json({ configured: true, subscription: await getSubscription() }, { headers: NO_STORE_HEADERS });
  } catch (err) {
    return NextResponse.json(
      { configured: true, error: err instanceof Error ? err.message : "ElevenLabs is unavailable." },
      { headers: NO_STORE_HEADERS }
    );
  }
}
