import { redirect } from "next/navigation";
import LanternNav from "@/components/LanternNav";
import WelcomeSetup from "@/components/profile/WelcomeSetup";
import { createClient } from "@/lib/supabase/server";
import { toProfileRow } from "@/lib/profile";

export const metadata = { title: "Welcome | Lantern" };
export const dynamic = "force-dynamic";

export default async function Welcome() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/sign-in");

  const { data: row } = await supabase.from("profiles").select("*").eq("user_id", user.id).maybeSingle();

  const fullName = typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : null;
  const firstName = fullName?.trim().split(/\s+/)[0];

  return (
    <>
      <LanternNav />
      <main className="workspace narrow">
        <p className="eyebrow">Welcome</p>
        <h1>{firstName ? `Welcome, ${firstName}` : "Welcome to Lantern"}</h1>
        <p>
          Two optional things before the quiz. Add them now and the quiz skips those questions. You can change both any
          time on your profile.
        </p>
        <WelcomeSetup userId={user.id} initial={toProfileRow(user.id, row, fullName)} />
      </main>
    </>
  );
}