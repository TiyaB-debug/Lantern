import { redirect } from "next/navigation";
import LanternNav from "@/components/LanternNav";
import ProfileClient from "@/components/profile/ProfileClient";
import { createClient } from "@/lib/supabase/server";
import { PROFILE_FILES_BUCKET, toProfileRow, type ProfileRow } from "@/lib/profile";

export const dynamic = "force-dynamic";

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ signOut?: string; deleted?: string }>;
}) {
  const status = await searchParams;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/sign-in");

  const { data: row } = await supabase
    .from("profiles")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  const signUpName =
    typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : null;

  const profile: ProfileRow = toProfileRow(user.id, row, signUpName);

  let avatarUrl: string | null = null;
  if (profile.avatar_path) {
    const { data } = await supabase.storage
      .from(PROFILE_FILES_BUCKET)
      .createSignedUrl(profile.avatar_path, 3600);
    avatarUrl = data?.signedUrl ?? null;
  }

  return (
    <>
      <LanternNav />

      <main className="workspace narrow">
        {status.deleted === "1" && (
          <p role="status">Your saved progress was deleted from your account and this device.</p>
        )}
        {status.signOut === "failed" && <p role="alert">Sign-out failed. Please try again.</p>}

        <ProfileClient
          userId={user.id}
          email={user.email ?? ""}
          initial={profile}
          avatarUrl={avatarUrl}
        />
      </main>
    </>
  );
}