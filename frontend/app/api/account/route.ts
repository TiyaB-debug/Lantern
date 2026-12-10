import { NextResponse } from "next/server";
import { createClient as createPlainClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { PROFILE_FILES_BUCKET } from "@/lib/profile";

export const dynamic = "force-dynamic";

function json(message: string, status: number) {
  return NextResponse.json({ message }, { status, headers: { "Cache-Control": "no-store" } });
}

function isSameOrigin(request: Request) {
  const ownOrigin = new URL(request.url);
  ownOrigin.host = request.headers.get("host") || ownOrigin.host;
  return request.headers.get("origin") === ownOrigin.origin;
}

// Permanently deletes the signed-in account: files, profile, saved progress, and the sign-in itself.
export async function DELETE(request: Request) {
  try {
    if (!isSameOrigin(request)) {
      return json("Open Lantern in this browser to delete your account.", 403);
    }

    const body = (await request.json().catch(() => null)) as {
      password?: unknown;
      confirm?: unknown;
    } | null;

    if (body?.confirm !== "DELETE") {
      return json("Type DELETE to confirm.", 400);
    }
    if (typeof body.password !== "string" || !body.password) {
      return json("Enter your password to confirm.", 400);
    }

    const admin = createAdminClient();
    if (!admin) {
      console.error("Account deletion needs SUPABASE_SECRET_KEY on the server.");
      return json("Account deletion isn't set up on this server yet.", 503);
    }

    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user || !user.email) {
      return json("Sign in again to delete your account.", 401);
    }

    // Check the password with a throwaway client so the current session is left untouched.
    const checker = createPlainClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
    const { data: check, error: passwordError } = await checker.auth.signInWithPassword({
      email: user.email,
      password: body.password,
    });

    if (passwordError || check.user?.id !== user.id) {
      return json("That password isn't right.", 403);
    }

    // 1. Delete the user's uploaded files.
    const storage = admin.storage.from(PROFILE_FILES_BUCKET);
    for (let round = 0; round < 20; round += 1) {
      const { data: files, error: listError } = await storage.list(user.id, { limit: 100 });
      if (listError) throw listError;
      if (!files || files.length === 0) break;

      const { error: removeError } = await storage.remove(
        files.map((file) => `${user.id}/${file.name}`),
      );
      if (removeError) throw removeError;
    }

    // 2. Delete the user. Profile and saved progress rows are removed with it (on delete cascade).
    const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
    if (deleteError) throw deleteError;

    // 3. Clear this browser's session cookies. The account is already gone, so errors here don't matter.
    await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);

    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Account deletion failed:", error);
    return json("Your account could not be deleted. Try again in a moment.", 500);
  }
}