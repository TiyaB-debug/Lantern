import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

let warned = false;

function warnOnce(message: string) {
  if (warned) return;
  warned = true;
  console.error(`[lantern] ${message}`);
}

function supabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) return null;

  try {
    const { protocol } = new URL(url);
    if (protocol !== "http:" && protocol !== "https:") return null;
  } catch {
    return null;
  }

  return { url, key };
}

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const config = supabaseConfig();

  // Without valid Supabase settings, keep the public pages working instead of
  // crashing every request. Pages that need an account will still report the problem.
  if (!config) {
    warnOnce(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL (starts with https://) and " +
        "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in frontend/.env.local, then restart the dev server. " +
        "Session refresh is skipped until then.",
    );
    return response;
  }

  const supabase = createServerClient(config.url, config.key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },

      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });

        response = NextResponse.next({ request });

        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  try {
    // Verify the token and refresh the session when needed.
    await supabase.auth.getClaims();
  } catch (error) {
    // A Supabase outage should not take down public pages. Account pages
    // check the user again on the server before showing anything.
    console.error("[lantern] Could not refresh the session:", error);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|webm|mp4)$).*)",
  ],
};