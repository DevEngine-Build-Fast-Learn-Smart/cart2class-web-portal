import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return updateSession(request);
}

// Skip static files, images, audio, and mobile bearer-token /api/v1/* routes
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|api/v1/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|wav|mp3|m4a|woff2?)$).*)",
  ],
};
