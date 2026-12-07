import { redirect } from "next/navigation";
import LanternNav from "@/components/LanternNav";
import SignOutButton from "@/components/SignOutButton";
<<<<<<< HEAD
import DeleteProgressButton from "@/components/DeleteProgressButton";
=======
>>>>>>> 0162a576cb56157c510edfa32f710c0abe9aa58e
import { createClient } from "@/lib/supabase/server";

export default async function ProfilePage({
  searchParams,
}: {
<<<<<<< HEAD
  searchParams: Promise<{ signOut?: string; deleted?: string }>;
=======
  searchParams: Promise<{ signOut?: string }>;
>>>>>>> 0162a576cb56157c510edfa32f710c0abe9aa58e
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

<<<<<<< HEAD
        {status.deleted === "1" && (
          <p role="status">
            Your saved progress was deleted from your account and
            this device.
          </p>
        )}

=======
>>>>>>> 0162a576cb56157c510edfa32f710c0abe9aa58e
        {status.signOut === "failed" && (
          <p role="alert">
            Sign-out failed. Please try again.
          </p>
        )}

        <SignOutButton />
<<<<<<< HEAD

        <h2>Your data</h2>

        <p>
          You can remove everything Lantern has saved for your
          account. This keeps your sign-in so you can start over.
        </p>

        <DeleteProgressButton userId={user.id} />
=======
>>>>>>> 0162a576cb56157c510edfa32f710c0abe9aa58e
      </main>
    </>
  );
}