import { redirect } from "next/navigation";
import LanternNav from "@/components/LanternNav";
import SignOutButton from "@/components/SignOutButton";
import { createClient } from "@/lib/supabase/server";

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ signOut?: string }>;
}) {
  const status = await searchParams;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/sign-in");

  return (
    <>
      <LanternNav />

      <main className="workspace narrow">
        <h1>Your profile</h1>

        <p>
          Signed in as <strong>{user.email}</strong>
        </p>

        <p>
          Your progress is cached on this device. Check the
          account save status above before switching devices.
        </p>

        {status.signOut === "failed" && (
          <p role="alert">
            Sign-out failed. Please try again.
          </p>
        )}

        <SignOutButton />
      </main>
    </>
  );
}