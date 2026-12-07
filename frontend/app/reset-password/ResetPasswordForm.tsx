"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import Logo from "@/components/Logo";
import { createClient } from "@/lib/supabase/client";
import styles from "../sign-up/signup.module.css";

export default function ResetPasswordForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function submit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    if (busy) return;

    const fields = new FormData(event.currentTarget);
    const password = String(
      fields.get("password") ?? "",
    );

    if (password !== fields.get("confirm")) {
      setError(
        "The passwords don’t match. Re-enter them and try again.",
      );
      return;
    }

    if (
      password.length < 8 ||
      !/[a-zA-Z]/.test(password) ||
      !/[0-9]/.test(password)
    ) {
      setError(
        "Use at least 8 characters, including a letter and a number.",
      );
      return;
    }

    setBusy(true);
    setError("");

    try {
      const { error } =
        await createClient().auth.updateUser({
          password,
        });

      if (error) throw error;
      setDone(true);
    } catch {
      setError(
        "Your password couldn’t be updated. Try another password, or request a fresh reset link.",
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
          aria-labelledby="password-title"
        >
          <div className={styles.content}>
            <div className={styles.introduction}>
              <h1 id="password-title">
                Choose a new password
              </h1>
            </div>

            {done ? (
              <div
                className={styles.success}
                role="status"
              >
                <p>Your password has been updated.</p>

                <Link href="/dashboard">
                  Open my dashboard →
                </Link>
              </div>
            ) : (
              <form
                className={styles.form}
                onSubmit={submit}
              >
                <fieldset
                  className={styles.fields}
                  disabled={busy}
                >
                  <div className={styles.field}>
                    <label htmlFor="password">
                      New password
                    </label>

                    <input
                      id="password"
                      name="password"
                      type="password"
                      autoComplete="new-password"
                      minLength={8}
                      required
                      aria-describedby="password-hint"
                    />

                    <p
                      id="password-hint"
                      className={styles.hint}
                    >
                      Use at least 8 characters, including
                      a letter and a number.
                    </p>
                  </div>

                  <div className={styles.field}>
                    <label htmlFor="confirm">
                      Confirm new password
                    </label>

                    <input
                      id="confirm"
                      name="confirm"
                      type="password"
                      autoComplete="new-password"
                      minLength={8}
                      required
                    />
                  </div>
                </fieldset>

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
                  {busy ? "Updating…" : "Update password"}
                </button>
              </form>
            )}

            <Link href="/forgot-password">
              Request a fresh reset link
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}