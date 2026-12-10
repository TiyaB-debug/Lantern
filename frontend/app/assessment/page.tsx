"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import LanternNav from "@/components/LanternNav";
import styles from "@/components/journey/journey.module.css";
import { JOURNEY_KEY, readJourney } from "@/lib/journey";
import { readProgress } from "@/lib/progress-store";
import { MODES, isMode, type Mode } from "@/lib/quiz";
import { readProfile, readQuickDraft } from "@/lib/storage";

type View = {
  hasInterests: boolean;
  hasPreferences: boolean;
  resumeMode: Mode | null;
};

export default function QuizHub() {
  const [view, setView] = useState<View | null>(null);

  useEffect(() => {
    let resumeMode: Mode | null = null;
    try {
      const saved = JSON.parse(readProgress(JOURNEY_KEY) ?? "null");
      const savedMode: unknown = saved?.mode;
      if (readQuickDraft() && isMode(savedMode)) resumeMode = savedMode;
    } catch {
      // No resumable quiz.
    }

    setView({
      hasInterests: Boolean(readProfile()),
      hasPreferences: Boolean(readJourney()),
      resumeMode,
    });
  }, []);

  if (!view) {
    return (
      <>
        <LanternNav />
        <main className="workspace">
          <p role="status">Loading…</p>
        </main>
      </>
    );
  }

  const option = (mode: Mode, primary = false) => (
    <article className={styles.card} key={mode}>
      <p className={styles.label}>{MODES[mode].minutes}</p>
      <h2>{MODES[mode].label}</h2>
      <p className={styles.muted}>{MODES[mode].blurb}</p>
      <div className={styles.actions}>
        <Link className={`btn ${primary ? "btn-primary" : "btn-secondary"}`} href={`/assessment/${mode}`}>
          {mode === "preferences" ? "Update" : view.hasInterests ? "Retake" : "Start"}
        </Link>
      </div>
    </article>
  );

  return (
    <>
      <LanternNav />
      <main className="workspace">
        <p className="eyebrow">Your career starting point</p>
        <h1>{view.hasInterests ? "Your quiz" : "How deep do you want to go?"}</h1>
        <p>
          {view.hasInterests
            ? "Retake only the part that has changed. Everything else stays as you saved it."
            : "Big questions, manageable next steps. You can pause any time, and add more later."}
        </p>

        <div className={styles.stack}>
          {view.resumeMode && (
            <section className={styles.banner}>
              <span>
                <strong>Unfinished:</strong> your {MODES[view.resumeMode].label.toLowerCase()} is in progress.
              </span>
              <Link href={`/assessment/${view.resumeMode}`}>Pick up where you left off →</Link>
            </section>
          )}

          <div className={styles.pair}>
            {!view.hasInterests ? (
              <>
                {option("quick", true)}
                {option("full")}
              </>
            ) : (
              <>
                {option("quick")}
                {option("preferences", !view.hasPreferences)}
              </>
            )}
          </div>

          {view.hasInterests && (
            <div className={styles.actions}>
              <Link className="btn btn-primary" href="/explore">
                See my career directions
              </Link>
              <Link href="/assessment/full">Retake everything</Link>
            </div>
          )}
        </div>
      </main>
    </>
  );
}