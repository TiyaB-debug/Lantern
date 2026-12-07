import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);

  url.host = request.headers.get("host") || url.host;

  const code = url.searchParams.get("code");

  const destination =
    url.searchParams.get("next") === "/reset-password"
      ? "/reset-password"
      : "/dashboard";

  if (code) {
    try {
      const supabase = await createClient();

      const { error } =
        await supabase.auth.exchangeCodeForSession(code);

      if (!error) {
        return NextResponse.redirect(
          new URL(destination, url.origin),
        );
      }
    } catch {
      // Fall through to the recovery page.
    }
  }

  return NextResponse.redirect(
    new URL(
      destination === "/reset-password"
        ? "/forgot-password?link=expired"
        : "/sign-in?link=expired",
      url.origin,
    ),
  );
}