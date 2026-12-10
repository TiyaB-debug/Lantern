"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { readProgress, writeProgress } from "@/lib/progress-store";
import { hoursText, listPriorities, readJourney, type Journey } from "@/lib/journey";
import PriorityBanner from "@/components/journey/PriorityBanner";
import styles from "@/components/journey/journey.module.css";

const milestones = [
  {
    short: "Validate the role",
    title: "Validate the role and working conditions",
    body: "Compare a few current job descriptions, then speak with someone who does this work. Ask about their schedule, typical tasks, and what surprised them.",
  },
  {
    short: "Check requirements",
    title: "Identify entry requirements and skills",
    body: "Read three job descriptions and write down the requirements that appear more than once.",
  },
  {
    short: "Choose a route",
    title: "Choose a feasible learning or entry route",
    body: "Compare the time, cost, and support available for two ways into the role.",
  },
  {
    short: "Build evidence",
    title: "Build relevant practice and evidence",
    body: "Try a small project that reflects the work and write down what you learned.",
  },
  {
    short: "Prepare and review",
    title: "Prepare applications and review your plan",
    body: "Update your résumé with relevant evidence and pick a date to review your progress.",
  },
];

const roleKey = "lantern-transition-role-v1";

export default function TransitionPlan({
  roles,
  initialRole,
}: {
  roles: { code: string; title: string }[];
  initialRole: string;
}) {
  const [code, setCode] = useState(initialRole);
  const [completed, setCompleted] = useState<number[]>([]);
  const [notes, setNotes] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [active, setActive] = useState(0);
  const [message, setMessage] = useState("");
  const [journey, setJourney] = useState<Journey | null>(null);

  const role = roles.find((item) => item.code === code);

  useEffect(() => {
    setJourney(readJourney());

    try {
      const current = initialRole || readProgress(roleKey) || "";
      setCode(current);

      const plan = JSON.parse(readProgress(`${roleKey}:${current}`) ?? "null");

      const done: number[] = Array.isArray(plan?.completed)
        ? milestones.map((_, i) => i).filter((i) => plan.completed.includes(i))
        : [];

      setCompleted(done);
      setNotes(typeof plan?.notes === "string" ? plan.notes : "");
      setTargetDate(typeof plan?.targetDate === "string" ? plan.targetDate : "");

      const firstOpen = milestones.findIndex((_, i) => !done.includes(i));
      setActive(firstOpen < 0 ? 0 : firstOpen);
    } catch {
      setMessage("Your saved plan couldn’t be loaded.");
    }
  }, [initialRole]);

  function save(nextCompleted: number[], nextNotes: string, nextDate: string) {
    try {
      writeProgress(
        `${roleKey}:${code}`,
        JSON.stringify({ completed: nextCompleted, notes: nextNotes, targetDate: nextDate }),
      );
      writeProgress(roleKey, code);
      setCompleted(nextCompleted);
      setMessage("Saved on this device. Account save status appears above.");
    } catch {
      setMessage("Your browser couldn’t save the plan. Try again.");
    }
  }

  function toggle(index: number) {
    const next = completed.includes(index) ? completed.filter((v) => v !== index) : [...completed, index];
    save(next, notes, targetDate);
    if (!completed.includes(index) && index < milestones.length - 1) setActive(index + 1);
  }

  if (!role) {
    return (
      <main className="workspace">
        <section className={styles.card}>
          <h2>Choose a direction to explore</h2>
          <p className={styles.muted}>Open a role’s details and choose “Plan my next step” to start a roadmap for it.</p>
          <div className={styles.actions}>
            <Link className="btn btn-primary" href="/explore">
              Explore career directions
            </Link>
          </div>
          {message && <p role="status">{message}</p>}
        </section>
      </main>
    );
  }

  const milestone = milestones[active];

  return (
    <main className="workspace">
      <Link href={`/career/${encodeURIComponent(role.code)}`} className="text-button">
        ← Back to role
      </Link>
      <p className="eyebrow">Plan your next steps</p>
      <h1>Plan your next steps</h1>
      <p>
        Exploring <strong>{role.title}</strong>. Test the day-to-day reality first, then decide whether the preparation is
        worth your time and money.
      </p>

      <div className={styles.stack}>
        <PriorityBanner />

        <ol className={styles.stepper} aria-label="Roadmap milestones">
          {milestones.map((m, index) => (
            <li key={m.short}>
              <button
                type="button"
                aria-current={index === active ? "step" : undefined}
                data-done={completed.includes(index)}
                onClick={() => setActive(index)}
              >
                {index + 1}. {m.short}
              </button>
            </li>
          ))}
        </ol>
        <p className={styles.muted}>
          {completed.length} of {milestones.length} milestones completed
        </p>

        <div className={styles.road}>
          <section className={`${styles.card} ${styles.milestone}`} aria-labelledby="milestone-heading">
            <p className={styles.label}>
              Step {active + 1} of {milestones.length}
              {completed.includes(active) ? " · Done" : ""}
            </p>
            <h2 id="milestone-heading">{milestone.title}</h2>
            <p>{milestone.body}</p>
            <div className={styles.actions}>
              <button type="button" className="btn btn-primary" onClick={() => toggle(active)}>
                {completed.includes(active) ? "Mark as not done" : "Mark as done"}
              </button>
              {active < milestones.length - 1 && (
                <button type="button" className="btn btn-secondary" onClick={() => setActive(active + 1)}>
                  Next step
                </button>
              )}
              <Link href={`/career/${encodeURIComponent(role.code)}`}>Review the role</Link>
            </div>
          </section>

          <aside className={`${styles.card} ${styles.side}`}>
            <h2>Make room for your plan</h2>
            <dl>
              <div>
                <dt>Time available</dt>
                <dd>{journey ? hoursText(journey.time) : "Not set"}</dd>
              </div>
              <div>
                <dt>Target date</dt>
                <dd>{targetDate || "Not set"}</dd>
              </div>
            </dl>

            <div className={styles.field}>
              <label htmlFor="target-date">Target date to decide</label>
              <input id="target-date" type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
            </div>

            <div className={styles.field}>
              <label htmlFor="plan-notes">Support and questions to investigate</label>
              <textarea id="plan-notes" value={notes} maxLength={4000} onChange={(e) => setNotes(e.target.value)} />
            </div>

            <button type="button" className="btn btn-primary" onClick={() => save(completed, notes, targetDate)}>
              Save plan
            </button>
            <p role="status" className={styles.muted}>
              {message}
            </p>

            {journey && (
              <p className={styles.muted}>
                <strong>Keep in view:</strong> {listPriorities(journey.priorities)}
              </p>
            )}

            <Link href="/saved" className="text-button">
              Compare saved roles →
            </Link>
          </aside>
        </div>
      </div>
    </main>
  );
}