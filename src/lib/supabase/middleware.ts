import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PUBLIC_PATHS = new Set([
  "/",
  "/about",
  "/privacy-policy",
  "/terms-and-conditions",
  "/data-deletion",
  "/child-safety",
  "/acceptable-use",
  "/contact",
  "/unauthorized",
]);

export async function updateSession(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Never block public marketing/legal pages on a Supabase Auth round-trip
  if (PUBLIC_PATHS.has(pathname)) {
    return NextResponse.next({ request });
  }

  // Fast-path: if there is no Supabase auth cookie at all, skip the remote getUser() check
  const hasAuthCookie = request.cookies
    .getAll()
    .some((c) => c.name.startsWith("sb-") && c.name.includes("-auth-token"));
  if (!hasAuthCookie) {
    return NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (entries) => {
        entries.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        entries.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  await supabase.auth.getUser();
  return response;
}
