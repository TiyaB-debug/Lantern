"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import styles from "./profile.module.css";

export default function DeleteAccount({ userId }: { userId: string }) {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");

    if (confirm !== "DELETE") return setError("Type DELETE in capital letters to confirm.");
    if (!password) return setError("Enter your password to confirm.");

    setBusy(true);
    try {
      const response = await fetch("/api/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm, password }),
      });

      if (!response.ok) {
        let message = "Your account could not be deleted. Try again.";
        try {
          const body = await response.json();
          if (typeof body?.message === "string") message = body.message;
        } catch {
          // Keep the default message.
        }
        throw new Error(message);
      }

      // The account is gone. Clear everything this browser kept for it.
      const prefix = `lantern-account:${userId}:`;
      Object.keys(localStorage)
        .filter((key) => key.startsWith(prefix))
        .forEach((key) => localStorage.removeItem(key));
      await createClient().auth.signOut({ scope: "local" }).catch(() => undefined);

      window.location.assign("/");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Your account could not be deleted. Try again.");
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <>
        <p className={styles.hint}>
          Permanently deletes your account, profile, photo, resume, and saved progress. This can’t be undone.
        </p>
        <div>
          <button type="button" className={styles.dangerBtn} onClick={() => setOpen(true)}>
            Delete my account…
          </button>
        </div>
      </>
    );
  }

  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate>
      <p role="alert">
        <strong>This permanently deletes your account and everything in it.</strong> You won’t be able to get it back.
      </p>
      <div className={styles.field}>
        <label htmlFor="delete-confirm">Type DELETE to confirm</label>
        <input id="delete-confirm" autoComplete="off" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      </div>
      <div className={styles.field}>
        <label htmlFor="delete-password">Your password</label>
        <input id="delete-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      <div className={styles.row}>
        <button type="submit" className={styles.dangerBtn} disabled={busy}>
          {busy ? "Deleting…" : "Permanently delete my account"}
        </button>
        <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => { setOpen(false); setError(""); setPassword(""); setConfirm(""); }}>
          Cancel
        </button>
      </div>
      {error && <p className={styles.err} role="alert">{error}</p>}
    </form>
  );
}