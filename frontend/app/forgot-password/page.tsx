"use client";

import Link from "next/link";
import {
  useEffect,
  useState,
  type FormEvent,
} from "react";
import Logo from "@/components/Logo";
import { createClient } from "@/lib/supabase/client";
import styles from "../sign-up/signup.module.css";

export default function ForgotPassword() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(
      window.location.search,
    );

    if (params.get("link") === "expired") {
      setError(
        "That reset link expired or couldn’t be verified in this browser. Request a new link below.",
      );
    }
  }, []);

  async function submit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    if (busy) return;

    const fields = new FormData(event.currentTarget);

    setBusy(true);
    setError("");

    try {
      const { error } =
        await createClient().auth.resetPasswordForEmail(
          String(fields.get("email") ?? "").trim(),
          {
            redirectTo:
              `${window.location.origin}/auth/callback?next=/reset-password`,
          },
        );

      if (error) throw error;
      setSent(true);
    } catch {
      setError(
        "The reset email couldn’t be requested. Try again in a moment.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Logo size={34} />
      </header>

      <main className={styles.main}>
        <section
          className={styles.card}
          aria-labelledby="reset-title"
        >
          <div className={styles.content}>
            <div className={styles.introduction}>
              <h1 id="reset-title">
                Reset your password
              </h1>

              <p>
                Enter your account email. Open the reset link
                in this browser to choose a new password.
              </p>
            </div>

            {sent ? (
              <div
                className={styles.success}
                role="status"
              >
                If an account uses that email, you’ll receive
                a reset link. Check your inbox and spam folder.
              </div>
            ) : (
              <form
                className={styles.form}
                onSubmit={submit}
              >
                <div className={styles.field}>
                  <label htmlFor="email">
                    Email address
                  </label>

                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    disabled={busy}
                  />
                </div>

                {error && (
                  <p className={styles.error} role="alert">
                    {error}
                  </p>
                )}

                <button
                  className={styles.submit}
                  disabled={busy}
                  aria-busy={busy}
                >
                  {busy ? "Sending…" : "Send reset link"}
                </button>
              </form>
            )}

            <p>
              <Link href="/sign-in">Back to sign in</Link>
            </p>

            <p>
              <Link href="/assessment">
                Continue exploring without an account
              </Link>
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}