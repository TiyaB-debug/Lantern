"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import QuizResults from "@/components/journey/QuizResults";
import { parseJourney } from "@/lib/journey";
import { createClient } from "@/lib/supabase/client";
import { JOURNEY_KEY } from "@/lib/journey";
import { readProgress, writeProgress } from "@/lib/progress-store";
import {
  INTEREST_COUNT,
  INTEREST_INDEX,
  INTEREST_OPTIONS,
  PREPARATION_INDEX,
  SECTIONS,
  SETUP_FIELDS,
  askedSections,
  MODES,
  type Mode,
  buildSteps,
  emptyState,
  finishQuiz,
  isValidChoice,
  maxZoneFor,
  stepAnswered,
  toggleChoice,
  type QuizState,
} from "@/lib/quiz";
import { questions } from "@/lib/matching.mjs";
import { readProfile, readQuickDraft, saveProfile, saveQuickDraft } from "@/lib/storage";
import styles from "@/app/assessment/priorities/priorities.module.css";

export default function Quiz({ mode }: { mode: Mode }) {
  const [ready, setReady] = useState(false);
  const [state, setState] = useState<QuizState>(emptyState);
  const [skipped, setSkipped] = useState<Set<number>>(new Set());
  const [position, setPosition] = useState(0);
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState<string[][] | null>(null);
  const [error, setError] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);

  const steps = useMemo(() => buildSteps(skipped), [skipped]);
  const step = steps[Math.min(position, steps.length - 1)];

  const asked = useMemo(() => askedSections(mode), [mode]);
  const fallbackZone = useRef(5);

  // Start empty for the sections this run asks about. Sections it doesn't ask about keep the person's saved
  // answers. Only an unfinished run of this same quiz is resumed, so finished answers are never pre-selected.
  useEffect(() => {
    let cancelled = false;

    async function load() {
      const next = emptyState();
      const draft = readQuickDraft();
      const profile = readProfile();
      fallbackZone.current = profile?.maxZone ?? 5;

      let saved: { answers: string[][]; mode?: string } | null = null;
      try {
        const parsed = JSON.parse(readProgress(JOURNEY_KEY) ?? "null");
        if (Array.isArray(parsed?.answers)) {
          saved = {
            mode: parsed.mode,
            answers: SECTIONS.map((section, index) => {
              const values: unknown = parsed.answers[index];
              return Array.isArray(values) && index !== INTEREST_INDEX
                ? values.filter((v): v is string => isValidChoice(index, v)).slice(0, section.limit)
                : [];
            }),
          };
        }
      } catch {
        // Treated as nothing saved.
      }

      const resuming = Boolean(draft) && saved?.mode === mode;

      if (saved) {
        SECTIONS.forEach((_, index) => {
          if (resuming || !asked.has(index)) next.answers[index] = saved.answers[index];
        });
      }

      if (resuming && draft) next.interests = draft.answers;
      else if (!asked.has(INTEREST_INDEX) && profile) next.interests = profile.answers;

      const fromProfile = new Set<number>();
      try {
        const supabase = createClient();
        const { data: auth } = await supabase.auth.getUser();
        if (auth.user) {
          const { data: row } = await supabase
            .from("profiles")
            .select("starting_point, weekly_time, work_setting")
            .eq("user_id", auth.user.id)
            .maybeSingle();

          for (const { key, section } of SETUP_FIELDS) {
            const value = row?.[key];
            if (asked.has(section) && isValidChoice(section, value)) {
              next.answers[section] = [value];
              fromProfile.add(section);
            }
          }
        }
      } catch {
        // Guests and offline visitors simply answer every question.
      }

      if (cancelled) return;

      // Sections this run doesn't ask about are skipped, as are ones already answered in the profile.
      const skip = new Set<number>(fromProfile);
      SECTIONS.forEach((_, index) => {
        if (!asked.has(index)) skip.add(index);
      });

      const list = buildSteps(skip);
      const firstOpen = list.findIndex((item) => !stepAnswered(item, next));

      setState(next);
      setSkipped(skip);
      setPosition(firstOpen < 0 ? 0 : firstOpen);
      setStarted(resuming);
      setReady(true);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [mode, asked]);

  // Save after every change so a refresh never loses progress.
  useEffect(() => {
    if (!started) return;
    try {
      const preparation = state.answers[PREPARATION_INDEX][0];
      saveQuickDraft({ answers: state.interests, maxZone: preparation ? maxZoneFor(preparation) : fallbackZone.current, step: 0 });
      writeProgress(JOURNEY_KEY, JSON.stringify({ answers: state.answers, mode }));
      setError("");
    } catch {
      setError("Your progress couldn’t be saved. Keep this page open, or enable site storage before continuing.");
    }
  }, [state, started, mode]);

  useEffect(() => {
    heading.current?.focus();
  }, [position, finished]);

  if (!ready) {
    return (
      <div className={styles.page}>
        <p role="status" style={{ padding: 32 }}>
          Loading your quiz…
        </p>
      </div>
    );
  }

  const currentSection = step.kind === "interest" ? INTEREST_INDEX : step.section;
  const hasAnswer = (index: number) =>
    index === INTEREST_INDEX ? state.interests.every((v) => v >= 0) : state.answers[index].length > 0;
  const answeredSections = SECTIONS.filter((_, index) => hasAnswer(index)).length;
  const isLast = position === steps.length - 1;

  function choose(sectionIndex: number, choice: string) {
    setStarted(true);
    setState((old) => ({
      ...old,
      answers: old.answers.map((values, index) =>
        index === sectionIndex ? toggleChoice(values, choice, SECTIONS[index].limit) : values,
      ),
    }));
  }

  function chooseInterest(index: number, value: number) {
    setStarted(true);
    setState((old) => ({ ...old, interests: old.interests.map((v, i) => (i === index ? value : v)) }));
  }

  function next() {
    if (!isLast) return setPosition(position + 1);

    const result = finishQuiz(state, mode, fallbackZone.current);
    if (!result) return setError("Please answer every question before seeing your results.");

    try {
      saveProfile(result.profile);
      writeProgress(JOURNEY_KEY, JSON.stringify({ answers: result.journeyAnswers, mode }));
      setError("");
      setFinished(result.journeyAnswers);
    } catch {
      setError("Your browser couldn’t save your answers. Enable site storage and try again.");
    }
  }

  const answered = stepAnswered(step, state);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.identity}>
          <Link className={styles.brand} href="/dashboard">
            <span aria-hidden="true">↗</span> Lantern
          </Link>
          <span className={styles.subtitle}>{MODES[mode].label}</span>
        </div>
        <Link className={styles.exit} href="/dashboard">
          {finished ? "Back to dashboard" : "Exit quiz ×"}
        </Link>
      </header>

      <div className={styles.layout}>
        <aside className={styles.sidebar} aria-label="Quiz progress">
          <h2>Your progress</h2>
          <p className={styles.preview}>{answeredSections} of {SECTIONS.length} answered</p>
          <progress className={styles.progress} aria-label="Quiz progress" max={SECTIONS.length} value={answeredSections} />

          <ol className={styles.steps}>
            {SECTIONS.map(({ section }, index) => {
              const done = hasAnswer(index);
              const current = !finished && index === currentSection;
              return (
                <li key={section} aria-current={current ? "step" : undefined}>
                  <span aria-hidden="true">{done && !current ? "✓" : index + 1}</span>
                  <div>
                    {section}
                    {skipped.has(index) && asked.has(index) && <small>From your profile</small>}
                    {!asked.has(index) && <small>{done ? "Kept from your last answers" : "Not in this version"}</small>}
                    {index === INTEREST_INDEX && !skipped.has(index) && current && step.kind === "interest" && (
                      <small>
                        Question {step.index + 1} of {INTEREST_COUNT}
                      </small>
                    )}
                  </div>
                </li>
              );
            })}
            {finished && (
              <li aria-current="step">
                <span aria-hidden="true">✓</span> Results
              </li>
            )}
          </ol>

          <p className={styles.tagline}>
            Big questions.
            <br />
            Manageable next steps.
          </p>
        </aside>

        <main className={styles.main}>
          <p className={styles.eyebrow}>
            <strong>
              {finished
                ? "Your starting point"
                : step.kind === "interest"
                  ? `Question ${step.index + 1} of ${INTEREST_COUNT}`
                  : `Section ${currentSection + 1} of ${SECTIONS.length}`}
            </strong>
            <span aria-hidden="true">/</span>
            {finished ? "Results" : SECTIONS[currentSection].section}
          </p>

          <h1 ref={heading} tabIndex={-1}>
            {finished
              ? "Here’s what we’ve learned about you"
              : step.kind === "interest"
                ? questions[step.index][1]
                : SECTIONS[step.section].title}
          </h1>

          {finished ? (
            <>
              <p className={styles.intro}>Use this summary to decide what to look for as you explore career directions.</p>
              {parseJourney({ answers: finished }) ? (
                <QuizResults answers={finished} />
              ) : (
                <section className="card" style={{ display: "grid", gap: 12 }}>
                  <h2>Your interests are saved</h2>
                  <p>
                    That’s enough to suggest directions to explore. Add your priorities and preferences any time to
                    make the suggestions fit your life, too.
                  </p>
                  <div>
                    <Link className="btn btn-secondary" href="/assessment/preferences">
                      Add priorities and preferences
                    </Link>
                  </div>
                </section>
              )}
              <footer className={styles.actions}>
                <button
                  type="button"
                  onClick={() => {
                    setFinished(null);
                    setPosition(0);
                    setStarted(true);
                  }}
                >
                  ← Review answers
                </button>
                <Link className="btn btn-primary" href="/explore">
                  Explore these directions →
                </Link>
              </footer>
            </>
          ) : (
            <>
              {step.kind === "interest" ? (
                <fieldset className={styles.fieldset}>
                  <legend>How interesting does this sound?</legend>
                  <p className={styles.intro}>Think about the activity itself, regardless of salary or your current skills.</p>
                  <div className={styles.options}>
                    {INTEREST_OPTIONS.map((label, value) => (
                      <label className={styles.option} key={label}>
                        <input
                          type="radio"
                          name={`interest-${step.index}`}
                          checked={state.interests[step.index] === value}
                          onChange={() => chooseInterest(step.index, value)}
                        />
                        <span>
                          <strong>{label}</strong>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              ) : (
                <>
                  {SECTIONS[step.section].limit > 1 && (
                    <p className={styles.intro}>Think about what would make a role work for your life right now.</p>
                  )}
                  <fieldset className={styles.fieldset}>
                    <legend>
                      {SECTIONS[step.section].limit > 1
                        ? `Choose up to ${SECTIONS[step.section].limit} priorities.`
                        : "Choose one option."}
                    </legend>
                    {SECTIONS[step.section].limit > 1 && (
                      <p className={styles.count} aria-live="polite">
                        {state.answers[step.section].length} of {SECTIONS[step.section].limit} selected
                      </p>
                    )}
                    <div className={styles.options}>
                      {SECTIONS[step.section].choices.map((choice, index) => {
                        const section = SECTIONS[step.section];
                        const selected = state.answers[step.section];
                        const checked = selected.includes(choice);
                        return (
                          <label className={styles.option} key={choice}>
                            <input
                              type={section.limit === 1 ? "radio" : "checkbox"}
                              name={section.limit === 1 ? `section-${step.section}` : undefined}
                              checked={checked}
                              disabled={section.limit > 1 && !checked && selected.length >= section.limit}
                              onChange={() => choose(step.section, choice)}
                            />
                            <span>
                              <strong>{choice}</strong>
                              {section.descriptions && <small>{section.descriptions[index]}</small>}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                  {SECTIONS[step.section].limit > 1 && (
                    <p className={styles.note}>ⓘ Your priorities can change. Choose what matters to you today.</p>
                  )}
                </>
              )}

              {error && <p role="alert">{error}</p>}

              <footer className={styles.actions}>
                {position === 0 ? (
                  <Link href="/assessment">← Back</Link>
                ) : (
                  <button type="button" onClick={() => setPosition(position - 1)}>
                    ← Back
                  </button>
                )}
                <button type="button" disabled={!answered} onClick={next}>
                  {isLast ? "See results" : "Continue"} →
                </button>
              </footer>
            </>
          )}
          {finished && error && <p role="alert">{error}</p>}

          <p className="fine-print" style={{ marginTop: 24 }}>
            Prototype: original interest prompts, not a validated assessment. Progress is saved in this browser. Sign in
            and bring your browser progress into your account to access it on another device.
          </p>
        </main>
      </div>
    </div>
  );
}