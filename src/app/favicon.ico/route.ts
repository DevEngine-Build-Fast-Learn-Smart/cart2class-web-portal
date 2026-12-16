import { NextResponse } from "next/server";
import { getServerPortalSettings } from "@/lib/portal-settings-server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const NO_CACHE = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
  Pragma: "no-cache",
};

export async function GET(request: Request) {
  const settings = await getServerPortalSettings();

  if (settings.faviconUrl && /^https?:\/\//i.test(settings.faviconUrl)) {
    try {
      const upstream = await fetch(settings.faviconUrl, { cache: "no-store" });
      if (upstream.ok) {
        const bytes = await upstream.arrayBuffer();
        const contentType =
          upstream.headers.get("content-type") || "image/png";
        return new NextResponse(bytes, {
          status: 200,
          headers: {
            "Content-Type": contentType,
            ...NO_CACHE,
          },
        });
      }
    } catch {
      // fall through to default favicon
    }
  }

  return NextResponse.redirect(
    new URL(`/favicon.png?v=${settings.brandingVersion || 1}`, request.url),
    { headers: NO_CACHE }
  );
}
