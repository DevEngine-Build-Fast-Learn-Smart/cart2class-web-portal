import { unstable_noStore as noStore } from "next/cache";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import {
  DEFAULT_PORTAL_SETTINGS,
  mergePortalSettings,
  type PortalSettings,
} from "./portal-settings-shared";

/**
 * Always reads fresh portal branding/configuration from Supabase with no stale cache.
 * Safe for both public pages (landing, login, policy, favicon) and authenticated routes.
 */
export async function getServerPortalSettings(): Promise<PortalSettings> {
  noStore();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    return { ...DEFAULT_PORTAL_SETTINGS };
  }

  try {
    const supabase = createSupabaseClient(url, key, {
      auth: { autoRefreshToken: false, persistSession: false },
      global: {
        fetch: (input, init) =>
          fetch(input, {
            ...init,
            cache: "no-store",
          }),
      },
    });

    const { data, error } = await supabase
      .from("portal_settings")
      .select("settings")
      .eq("id", "default")
      .maybeSingle();

    if (error || !data?.settings) {
      return { ...DEFAULT_PORTAL_SETTINGS };
    }

    return mergePortalSettings(data.settings as Record<string, unknown>);
  } catch {
    return { ...DEFAULT_PORTAL_SETTINGS };
  }
}
