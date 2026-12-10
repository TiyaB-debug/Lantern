import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";

export const metadata = {
  title: "Data and privacy | Lantern",
};

export default function PrivacyPage() {
  return (
    <>
      <SiteHeader />

      <main className="workspace narrow">
        <h1>How Lantern stores your data</h1>

        <p>
          Lantern is a career exploration prototype. This page
          describes the storage used by the current app.
        </p>

        <h2>Your account</h2>

        <p>
          If you sign up, your name, email, and authentication
          details are handled by Supabase. Session cookies keep
          you signed in.
        </p>

        <h2>Your exploration data</h2>

        <p>
          Guest assessment answers, unfinished quick checks,
          saved roles, and transition notes stay in this browser.
          After signing in, you can choose to bring that work
          into your account. Account progress is stored in
          Supabase and cached separately for each account on
          this device. Check the save status before switching
          devices. Other people using this browser profile may
          be able to access locally stored data.
        </p>

        <h2>Removing local data</h2>

        <p>
          Use your browser’s site-data settings to remove
          Lantern’s locally stored answers and plans. This also
          clears your local session. It does not delete your
          Supabase account or progress already saved to that
          account.
        </p>

        <h2>Your profile, photo, and resume</h2>

        <p>
          If you add them, your name, age, role, location, bio, starting point, weekly time, work setting,
          links, notification choices, profile photo, and resume
          are saved to your account. The photo and resume are kept
          in private storage that only you can open. Lantern does
          not share your profile with anyone.
        </p>

        <h2>Deleting your data</h2>

        <p>
          The “Sign out or delete data” section of your profile page can delete the
          progress saved to your account, along with this device’s
          copy, and keeps your sign-in. You can also delete your
          whole account there. That permanently removes your
          sign-in, profile, photo, resume, and saved progress.
          It can’t be undone.
        </p>

        <h2>Other services</h2>

        <p>
          The app loads fonts from Google Fonts. Your browser
          connects to Google to retrieve those fonts.
        </p>

        <p>
          <Link href="/assessment">
            Explore without creating an account →
          </Link>
        </p>
      </main>
    </>
  );
}