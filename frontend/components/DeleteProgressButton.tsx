"use client";

import { useState } from "react";

// Local copies of account progress are stored under this prefix (see lib/progress-store.ts).
const cachePrefix = (userId: string) => `lantern-account:${userId}:`;

export default function DeleteProgressButton({ userId }: { userId: string }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function deleteProgress() {
    setBusy(true);
    setError("");

    try {
      const response = await fetch("/api/progress", { method: "DELETE" });

      if (!response.ok) {
        let message = "Your saved progress could not be deleted. Try again.";
        try {
          const body = await response.json();
          if (typeof body?.message === "string") message = body.message;
        } catch {
          // Keep the default message.
        }
        throw new Error(message);
      }

      // Remove this account's copy on this device too, so nothing is uploaded again.
      const prefix = cachePrefix(userId);
      Object.keys(localStorage)
        .filter((key) => key.startsWith(prefix))
        .forEach((key) => localStorage.removeItem(key));

      // A full page load also resets the sync code's in-memory version numbers.
      window.location.assign("/profile?deleted=1");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Your saved progress could not be deleted. Try again.",
      );
      setBusy(false);
    }
  }

  if (!confirming) {
    return (
      <button
        type="button"
        className="btn btn-secondary"
        onClick={() => setConfirming(true)}
      >
        Delete my saved progress
      </button>
    );
  }

  return (
    <div role="group" aria-label="Confirm deleting saved progress">
      <p>
        This permanently deletes your quick check, saved careers, and
        transition plans from your account and this device. Your sign-in
        stays. This cannot be undone.
      </p>

      <button
        type="button"
        className="btn btn-secondary"
        onClick={deleteProgress}
        disabled={busy}
      >
        {busy ? "Deleting…" : "Yes, delete my progress"}
      </button>{" "}
      <button
        type="button"
        className="btn btn-secondary"
        onClick={() => {
          setConfirming(false);
          setError("");
        }}
        disabled={busy}
      >
        Keep my progress
      </button>

      {error && <p role="alert">{error}</p>}
    </div>
  );
}