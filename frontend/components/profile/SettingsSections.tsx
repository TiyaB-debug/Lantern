"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { PASSWORD_RULE, isEmailLike, isStrongPassword, type ProfileRow, type SaveProfile } from "@/lib/profile";
import SignOutButton from "@/components/SignOutButton";
import DeleteProgressButton from "@/components/DeleteProgressButton";
import DeleteAccount from "./DeleteAccount";
import Modal from "./Modal";
import styles from "./profile.module.css";

type Msg = { ok: boolean; text: string } | null;

function Note({ message }: { message: Msg }) {
  if (!message) return null;
  return (
    <p className={message.ok ? styles.ok : styles.err} role={message.ok ? "status" : "alert"}>
      {message.text}
    </p>
  );
}

export function AccountSecurity({ email }: { email: string }) {
  const [dialog, setDialog] = useState<"email" | "password" | null>(null);
  const close = () => setDialog(null);

  return (
    <section className={styles.card} aria-labelledby="security-heading">
      <h2 id="security-heading">Account and security</h2>
      <p className={styles.hint}>Your sign-in details. Nothing changes unless you choose to.</p>

      <div>
        <div className={styles.settingRow}>
          <div>
            <p className={styles.settingLabel}>Email</p>
            <p>{email}</p>
          </div>
          <button type="button" className="btn btn-secondary" onClick={() => setDialog("email")}>
            Change email
          </button>
        </div>
        <div className={styles.settingRow}>
          <div>
            <p className={styles.settingLabel}>Password</p>
            <p>••••••••</p>
          </div>
          <button type="button" className="btn btn-secondary" onClick={() => setDialog("password")}>
            Change password
          </button>
        </div>
      </div>

      <p className={styles.hint}>
        Lantern doesn’t store payment details. If paid features are added later, payment information will be handled by a payment provider.
      </p>

      <Modal open={dialog === "email"} onClose={close} title="Change email">
        <ChangeEmailForm email={email} onCancel={close} />
      </Modal>
      <Modal open={dialog === "password"} onClose={close} title="Change password">
        <ChangePasswordForm email={email} onCancel={close} />
      </Modal>
    </section>
  );
}

function ChangeEmailForm({ email, onCancel }: { email: string; onCancel: () => void }) {
  const supabase = createClient();
  const [newEmail, setNewEmail] = useState("");
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setMsg(null);

    if (!isEmailLike(newEmail)) return setMsg({ ok: false, text: "Enter a valid email address." });
    if (newEmail.trim().toLowerCase() === email.toLowerCase()) {
      return setMsg({ ok: false, text: "That is already your email." });
    }

    setBusy(true);
    const { error } = await supabase.auth.updateUser(
      { email: newEmail.trim() },
      { emailRedirectTo: `${window.location.origin}/auth/callback?next=/profile` },
    );
    setBusy(false);

    if (error) {
      return setMsg({
        ok: false,
        text: /already|registered|exists/i.test(error.message)
          ? "That email is already used by another account."
          : "Your email couldn’t be changed. Try again.",
      });
    }

    setSent(true);
    setMsg({
      ok: true,
      text: "Check your inbox. We sent a confirmation link. Your email changes once you open it (you may need to confirm from both the old and new address).",
    });
  }

  return (
    <form className={styles.form} style={{ maxWidth: "none" }} onSubmit={onSubmit} noValidate>
      <p>
        Current email: <strong>{email}</strong>
      </p>
      <div className={styles.field}>
        <label htmlFor="new-email">New email</label>
        <input
          id="new-email"
          type="email"
          autoComplete="email"
          disabled={sent}
          value={newEmail}
          onChange={(event) => setNewEmail(event.target.value)}
        />
      </div>
      <div className={styles.row}>
        {!sent && (
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? "Sending…" : "Send confirmation"}
          </button>
        )}
        <button type="button" className="btn btn-secondary" disabled={busy} onClick={onCancel}>
          {sent ? "Close" : "Cancel"}
        </button>
      </div>
      <Note message={msg} />
    </form>
  );
}

function ChangePasswordForm({ email, onCancel }: { email: string; onCancel: () => void }) {
  const supabase = createClient();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setMsg(null);

    if (!current) return setMsg({ ok: false, text: "Enter your current password." });
    if (!isStrongPassword(next)) return setMsg({ ok: false, text: PASSWORD_RULE });
    if (next !== confirm) {
      document.getElementById("confirm-new-password")?.focus();
      return setMsg({ ok: false, text: "The passwords don’t match. Enter the same password in both fields." });
    }

    setBusy(true);
    const { error: checkError } = await supabase.auth.signInWithPassword({ email, password: current });
    if (checkError) {
      setBusy(false);
      return setMsg({ ok: false, text: "Your current password isn’t right." });
    }

    const { error } = await supabase.auth.updateUser({ password: next });
    setBusy(false);

    if (error) {
      return setMsg({
        ok: false,
        text: /different|same/i.test(error.message)
          ? "Choose a password you haven’t used for this account."
          : "Your password couldn’t be changed. Try again.",
      });
    }

    setDone(true);
    setMsg({ ok: true, text: "Password changed." });
  }

  return (
    <form className={styles.form} style={{ maxWidth: "none" }} onSubmit={onSubmit} noValidate>
      <div className={styles.field}>
        <label htmlFor="current-password">Current password</label>
        <input id="current-password" type="password" autoComplete="current-password" disabled={done} value={current} onChange={(e) => setCurrent(e.target.value)} />
      </div>
      <div className={styles.field}>
        <label htmlFor="new-password">New password</label>
        <input id="new-password" type="password" autoComplete="new-password" disabled={done} value={next} onChange={(e) => setNext(e.target.value)} aria-describedby="password-rule" />
        <p className={styles.hint} id="password-rule">{PASSWORD_RULE}</p>
      </div>
      <div className={styles.field}>
        <label htmlFor="confirm-new-password">Confirm new password</label>
        <input id="confirm-new-password" type="password" autoComplete="new-password" disabled={done} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      </div>
      <div className={styles.row}>
        {!done && (
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? "Changing…" : "Change password"}
          </button>
        )}
        <button type="button" className="btn btn-secondary" disabled={busy} onClick={onCancel}>
          {done ? "Close" : "Cancel"}
        </button>
      </div>
      <Note message={msg} />
    </form>
  );
}

type TextSize = "normal" | "large" | "larger";
const ZOOM: Record<TextSize, string> = { normal: "", large: "1.15", larger: "1.3" };
const SIZE_KEY = "lantern-text-size";

export function Preferences({ profile, save }: { profile: ProfileRow; save: SaveProfile }) {
  const [size, setSize] = useState<TextSize>("normal");
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(SIZE_KEY);
      if (stored === "large" || stored === "larger") setSize(stored);
    } catch {
      // Storage can be blocked; the default size is fine.
    }
  }, []);

  function chooseSize(value: TextSize) {
    setSize(value);
    document.documentElement.style.zoom = ZOOM[value];
    try {
      if (value === "normal") localStorage.removeItem(SIZE_KEY);
      else localStorage.setItem(SIZE_KEY, value);
    } catch {
      // Not saved on this device, but it still applies for this visit.
    }
  }

  async function update(patch: Parameters<SaveProfile>[0]) {
    setBusy(true);
    setMsg(null);
    const error = await save(patch);
    setBusy(false);
    setMsg(error ? { ok: false, text: error } : { ok: true, text: "Saved." });
  }

  return (
    <section className={styles.card} aria-labelledby="prefs-heading">
      <h2 id="prefs-heading">Preferences and privacy</h2>

      <fieldset className={styles.radioGroup}>
        <legend className={styles.legend}>Text size (this device)</legend>
        {(["normal", "large", "larger"] as const).map((value) => (
          <label className={styles.toggle} key={value}>
            <input type="radio" name="text-size" checked={size === value} onChange={() => chooseSize(value)} />
            <span>{value === "normal" ? "Standard" : value === "large" ? "Large" : "Extra large"}</span>
          </label>
        ))}
      </fieldset>

      <fieldset className={styles.radioGroup}>
        <legend className={styles.legend}>Profile visibility</legend>
        <label className={styles.toggle}>
          <input type="radio" name="visibility" disabled={busy} checked={profile.visibility === "private"} onChange={() => update({ visibility: "private" })} />
          <span>
            Private
            <span className={styles.hint}>Only you can see your profile.</span>
          </span>
        </label>
        <label className={styles.toggle}>
          <input type="radio" name="visibility" disabled={busy} checked={profile.visibility === "shared"} onChange={() => update({ visibility: "shared" })} />
          <span>
            Shareable with advisors
            <span className={styles.hint}>Saved as your preference. Lantern doesn’t share profiles with anyone yet, and will ask again before it does.</span>
          </span>
        </label>
      </fieldset>

      <fieldset className={styles.radioGroup}>
        <legend className={styles.legend}>Email notifications</legend>
        <label className={styles.toggle}>
          <input type="checkbox" disabled={busy} checked={profile.notify_reminders} onChange={(e) => update({ notify_reminders: e.target.checked })} />
          <span>Reminders about my saved career plans</span>
        </label>
        <label className={styles.toggle}>
          <input type="checkbox" disabled={busy} checked={profile.notify_product} onChange={(e) => update({ notify_product: e.target.checked })} />
          <span>Product updates and new features</span>
        </label>
        <p className={styles.hint}>Both are off by default. Lantern doesn’t send these emails yet; your choice is saved for when it does.</p>
      </fieldset>

      <Note message={msg} />
    </section>
  );
}

export function SupportAndExit({ userId }: { userId: string }) {
  return (
    <>
      <section className={styles.card} aria-labelledby="help-heading">
        <h2 id="help-heading">Help</h2>
        <ul className={styles.linkList}>
          <li><Link href="/how-it-works">How Lantern works</Link></li>
          <li><Link href="/privacy">Privacy and how your data is used</Link></li>
          <li><Link href="/about">About Lantern</Link></li>
        </ul>
      </section>

      <details className={styles.exit}>
        <summary>Sign out or delete data</summary>
        <div>
          <div>
            <h2>Sign out</h2>
            <SignOutButton />
          </div>

          <div className={styles.danger}>
            <h2>Delete saved progress</h2>
            <p className={styles.hint}>Removes your quiz answers and saved careers. Your account and profile stay.</p>
            <DeleteProgressButton userId={userId} />
          </div>

          <div className={styles.danger}>
            <h2>Delete account</h2>
            <DeleteAccount userId={userId} />
          </div>
        </div>
      </details>
    </>
  );
}