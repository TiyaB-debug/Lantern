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

<<<<<<< HEAD
        <h2>Deleting saved progress</h2>

        <p>
          When you are signed in, the Your data section of your
          profile page has a button that deletes the progress
          saved to your account, along with this device’s copy.
          It keeps your sign-in. To delete the sign-in account
          itself, contact the Lantern team.
        </p>

=======
>>>>>>> 0162a576cb56157c510edfa32f710c0abe9aa58e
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