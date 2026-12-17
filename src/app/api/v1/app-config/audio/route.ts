import { NextResponse } from "next/server";
import { getServerPortalSettings } from "@/lib/portal-settings-server";
import {
  BUILT_IN_MUSIC_TRACKS,
  BUILT_IN_VOICE_PROFILES,
} from "@/lib/portal-settings-shared";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  const s = await getServerPortalSettings();

  return NextResponse.json(
    {
      version: s.brandingVersion || 1,
      voice: {
        enabled: s.appVoiceEnabled,
        activeProfileId: s.appVoiceProfile,
        rate: s.appVoiceRate,
        pitch: s.appVoicePitch,
        volume: s.appVoiceVolume,
        profiles: BUILT_IN_VOICE_PROFILES,
      },
      music: {
        enabled: s.appMusicEnabled,
        volume: s.appMusicVolume,
        activeTrackId: s.appActiveMusicId || "garden",
        builtInTracks: BUILT_IN_MUSIC_TRACKS,
        customTracks: s.appCustomMusicTracks.map((t) => ({
          id: t.id,
          name: t.name,
          url: t.url,
        })),
      },
      allowUserSelection: s.appAllowUserAudioSwitch,
    },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        Pragma: "no-cache",
      },
    }
  );
}
