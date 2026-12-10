"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import styles from "./signup.module.css";

export default function SignUpPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [hasSession, setHasSession] = useState(false);
  const [existingAccount, setExistingAccount] = useState(false);

  async function handleSignUp(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    if (loading) return;

    setError("");
    setMessage("");
    setExistingAccount(false);

    const form = event.currentTarget;
    const fields = new FormData(form);

    const name = String(fields.get("name") ?? "").trim();
    const email = String(fields.get("email") ?? "").trim();
    const password = String(fields.get("password") ?? "");
    const confirmPassword = String(
      fields.get("confirmPassword") ?? "",
    );

    if (!name) {
      setError("Please enter your name.");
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

    if (password !== confirmPassword) {
      setError(
        "The passwords don’t match. Enter the same password in both fields.",
      );
      document.getElementById("confirm-password")?.focus();
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();

      const {
        data,
        error: signupError,
      } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo:
            `${window.location.origin}/auth/callback?next=/welcome`,
          data: {
            full_name: name,
          },
        },
      });

      // Supabase reports an existing email in two ways:
      //  - with email confirmation off, it returns a "user_already_exists" error;
      //  - with email confirmation on, it returns a user with no identities and no error.
      const alreadyRegistered =
        signupError?.code === "user_already_exists" ||
        /already (registered|exists)/i.test(
          signupError?.message ?? "",
        ) ||
        (!signupError && data.user?.identities?.length === 0);

      if (alreadyRegistered) {
        setExistingAccount(true);
        setError("We have found an existing account.");
        return;
      }

      if (signupError) {
        setError(
          "Your account couldn’t be created. Try again, or sign in if you already have an account.",
        );
        return;
      }

      setHasSession(Boolean(data.session));

      setMessage(
        data.session
          ? "Your account is ready. Continue to finish setting up, then take the quiz."
          : "Check your email for a confirmation link. If you already have an account, sign in instead.",
      );

      form.reset();
      setShowPassword(false);
    } catch {
      setError(
        "We couldn’t connect. Please check your connection and try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Link
          href="/"
          className={styles.brand}
          aria-label="Lantern home"
        >
          <img
            src="/figma/dashboard/brand.svg"
            alt=""
            width={34}
            height={34}
          />

          <span>Lantern</span>
        </Link>
      </header>

      <main className={styles.main}>
        <section
          className={styles.card}
          aria-labelledby="signup-title"
        >
          <div className={styles.content}>
            <div className={styles.introduction}>
              <h1 id="signup-title">
                Create your account
              </h1>

              <p>
                Create an account to access your dashboard.
                You can also explore before signing up.
              </p>
            </div>

            <form
              onSubmit={handleSignUp}
              className={styles.form}
            >
              <fieldset
                className={styles.fields}
                disabled={loading}
              >
                <div className={styles.field}>
                  <label htmlFor="name">Name</label>

                  <input
                    id="name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    placeholder="Your full name"
                    maxLength={120}
                    required
                  />
                </div>

                <div className={styles.field}>
                  <label htmlFor="email">Email address</label>

                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    required
                  />
                </div>

                <div className={styles.field}>
                  <label htmlFor="password">Password</label>

                  <div className={styles.password}>
                    <input
                      id="password"
                      name="password"
                      type={
                        showPassword ? "text" : "password"
                      }
                      autoComplete="new-password"
                      placeholder="Create a password"
                      aria-describedby="password-hint"
                      minLength={8}
                      required
                    />

                    <button
                      type="button"
                      className={styles.visibility}
                      onClick={() =>
                        setShowPassword(!showPassword)
                      }
                      aria-label={
                        showPassword
                          ? "Hide password"
                          : "Show password"
                      }
                      aria-pressed={showPassword}
                      aria-controls="password confirm-password"
                    >
                      <img
                        src="/auth/show-password.svg"
                        alt=""
                        width={40}
                        height={40}
                      />
                    </button>
                  </div>

                  <p
                    id="password-hint"
                    className={styles.hint}
                  >
                    Use at least 8 characters, including a
                    letter and a number.
                  </p>
                </div>

                <div className={styles.field}>
                  <label htmlFor="confirm-password">
                    Confirm password
                  </label>

                  <div className={styles.password}>
                    <input
                      id="confirm-password"
                      name="confirmPassword"
                      type={
                        showPassword ? "text" : "password"
                      }
                      autoComplete="new-password"
                      placeholder="Enter your password again"
                      minLength={8}
                      required
                    />
                  </div>
                </div>
              </fieldset>

              {error && (
                <div className={styles.error} role="alert">
                  <p>{error}</p>

                  {existingAccount && (
                    <p>
                      <Link href="/sign-in">Sign in</Link> or{" "}
                      <Link href="/forgot-password">
                        reset your password
                      </Link>
                      .
                    </p>
                  )}
                </div>
              )}

              {message && (
                <div
                  className={styles.success}
                  role="status"
                >
                  <p>{message}</p>

                  <Link
                    href={
                      hasSession
                        ? "/welcome"
                        : "/sign-in"
                    }
                  >
                    {hasSession
                      ? "Continue setting up →"
                      : "Sign in after confirming my email →"}
                  </Link>

                  <p>
                    <Link href="/assessment">
                      Skip setup and take the quiz
                    </Link>
                  </p>
                </div>
              )}

              <div className={styles.action}>
                <button
                  type="submit"
                  className={styles.submit}
                  disabled={loading || Boolean(message)}
                  aria-busy={loading}
                >
                  {loading
                    ? "Creating account…"
                    : "Create account"}
                </button>

                <p className={styles.legal}>
                  After signing in, choose whether to bring
                  your guest progress into your account.{" "}
                  <Link href="/privacy">
                    Read how your data is stored
                  </Link>
                  .
                </p>
              </div>
            </form>

            <p className={styles.alternative}>
              Already have an account?{" "}
              <Link href="/sign-in">Sign in</Link>
              <br />

              <Link href="/assessment">
                Explore without an account
              </Link>
            </p>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <p>© {new Date().getFullYear()} Lantern</p>
        <p>Your next chapter starts with you</p>
      </footer>
    </div>
  );
}