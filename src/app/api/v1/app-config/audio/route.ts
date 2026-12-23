import { NextResponse } from "next/server";
import { getServerPortalSettings } from "@/lib/portal-settings-server";
import { clipBaseUrl, cloudVoiceReady, voiceKeyFor } from "@/lib/voice/clips";
import { pickCloudVoiceSettings } from "@/lib/voice/voice-shared";
import {
  BUILT_IN_MUSIC_TRACKS,
  BUILT_IN_VOICE_PROFILES,
} from "@/lib/portal-settings-shared";

const BACKUP_VOICE = BUILT_IN_VOICE_PROFILES[0];

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  const s = await getServerPortalSettings();
  const cloud = pickCloudVoiceSettings(s);

  return NextResponse.json(
    {
      version: s.brandingVersion || 1,
      voice: {
        enabled: s.appVoiceEnabled,
        // One built-in backup voice only; the ElevenLabs voice (cloudVoice) leads.
        activeProfileId: BACKUP_VOICE.id,
        rate: BACKUP_VOICE.defaultRate,
        pitch: BACKUP_VOICE.defaultPitch,
        volume: s.appVoiceVolume,
        profiles: [BACKUP_VOICE],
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
      // Natural ElevenLabs narration. Clip URL = {baseUrl}/voice/{voiceKey}/{sha256(text)[0..32]}.mp3
      cloudVoice: {
        enabled: cloudVoiceReady(cloud),
        voiceKey: voiceKeyFor(cloud),
        voiceName: cloud.cloudVoiceName,
        baseUrl: clipBaseUrl(),
      },
    },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        Pragma: "no-cache",
      },
    }
  );
}
