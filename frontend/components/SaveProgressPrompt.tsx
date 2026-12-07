"use client";

import Link from "next/link";
import { hasAccountProgress } from "@/lib/progress-store";

export default function SaveProgressPrompt() {
  if (hasAccountProgress()) return null;

  return (
    <section className="notice" aria-label="Save your progress">
      <h2>Keep your progress</h2>

      <p>
        Create an account or sign in, then choose to bring
        these answers into your account. You can keep
        exploring below.
      </p>

      <div className="actions">
        <Link className="btn btn-primary" href="/sign-up">
          Create account
        </Link>

        <Link className="btn btn-secondary" href="/sign-in">
          Sign in
        </Link>
      </div>
    </section>
  );
}