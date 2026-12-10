"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { toProfileRow, type ProfileRow, type SaveProfile } from "@/lib/profile";
import { ResumeCard } from "./ProfileClient";
import SituationCard from "./SituationCard";
import styles from "./profile.module.css";

// Optional first-time setup shown right after sign-up. Everything here can be skipped and changed later on the profile page.
export default function WelcomeSetup({ userId, initial }: { userId: string; initial: ProfileRow }) {
  const router = useRouter();
  const supabase = createClient();
  const [profile, setProfile] = useState<ProfileRow>(initial);

  const save: SaveProfile = async (patch) => {
    const { data, error } = await supabase
      .from("profiles")
      .upsert({ user_id: userId, ...patch }, { onConflict: "user_id" })
      .select()
      .single();

    if (error) return "Your changes couldn’t be saved. Check your connection and try again.";
    setProfile(toProfileRow(userId, data, null));
    return null;
  };

  return (
    <div className={styles.page}>
      <SituationCard
        profile={profile}
        save={save}
        heading="A little about your situation"
        submitLabel="Save and continue"
        onSaved={() => router.push("/assessment")}
        secondary={
          <Link className="btn btn-secondary" href="/assessment">
            Skip for now
          </Link>
        }
      />
      <ResumeCard userId={userId} profile={profile} save={save} />
    </div>
  );
}