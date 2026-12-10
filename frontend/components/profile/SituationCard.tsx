"use client";

import { useState } from "react";
import { SECTIONS, SETTING_INDEX, STARTING_POINT_INDEX, TIME_INDEX } from "@/lib/quiz";
import type { ProfileRow, SaveProfile } from "@/lib/profile";
import styles from "./profile.module.css";

const FIELDS = [
  { key: "starting_point", label: "Where are you starting from?", section: STARTING_POINT_INDEX },
  { key: "weekly_time", label: "How much time can you set aside each week?", section: TIME_INDEX },
  { key: "work_setting", label: "What work settings are realistic for you?", section: SETTING_INDEX },
] as const;

// Three answers that rarely change. Saving them here means the quiz won't ask again.
export default function SituationCard({
  profile,
  save,
  heading = "Your situation",
  submitLabel = "Save",
  onSaved,
  secondary,
}: {
  profile: ProfileRow;
  save: SaveProfile;
  heading?: string;
  submitLabel?: string;
  onSaved?: () => void;
  secondary?: React.ReactNode;
}) {
  const [values, setValues] = useState({
    starting_point: profile.starting_point ?? "",
    weekly_time: profile.weekly_time ?? "",
    work_setting: profile.work_setting ?? "",
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setMessage(null);
    setBusy(true);
    const error = await save({
      starting_point: values.starting_point || null,
      weekly_time: values.weekly_time || null,
      work_setting: values.work_setting || null,
    });
    setBusy(false);

    if (error) return setMessage({ ok: false, text: error });
    setMessage({ ok: true, text: "Saved." });
    onSaved?.();
  }

  return (
    <section className={styles.card} aria-labelledby="situation-heading">
      <h2 id="situation-heading">{heading}</h2>
      <p className={styles.hint}>
        Optional. Answers you save here are used in your quiz, so you won’t be asked them again.
      </p>
      <form className={styles.form} style={{ maxWidth: "none" }} onSubmit={onSubmit}>
        {FIELDS.map(({ key, label, section }) => (
          <div className={styles.field} key={key}>
            <label htmlFor={`situation-${key}`}>{label}</label>
            <select
              id={`situation-${key}`}
              value={values[key]}
              onChange={(event) => setValues((old) => ({ ...old, [key]: event.target.value }))}
            >
              <option value="">Not set</option>
              {SECTIONS[section].choices.map((choice) => (
                <option key={choice} value={choice}>
                  {choice}
                </option>
              ))}
            </select>
          </div>
        ))}
        <div className={styles.row}>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? "Saving…" : submitLabel}
          </button>
          {secondary}
        </div>
        {message && (
          <p className={message.ok ? styles.ok : styles.err} role={message.ok ? "status" : "alert"}>
            {message.text}
          </p>
        )}
      </form>
    </section>
  );
}