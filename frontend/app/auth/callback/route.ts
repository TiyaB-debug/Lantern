import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);

  url.host = request.headers.get("host") || url.host;

  const code = url.searchParams.get("code");

  const next = url.searchParams.get("next");

  const destination =
    next === "/reset-password" || next === "/profile" || next === "/welcome"
      ? next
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