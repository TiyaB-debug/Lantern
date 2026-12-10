"use client";

import { useEffect, useState } from "react";
import { PRIORITY_INFO, readJourney, type Journey } from "@/lib/journey";
import { confirmQuestions, defaultRules, readRules, type Rules } from "@/lib/rules";
import styles from "./journey.module.css";

function useJourney() {
  const [journey, setJourney] = useState<Journey | null | undefined>(undefined);
  useEffect(() => setJourney(readJourney()), []);
  return journey;
}

// What to ask about this role, tied to what the person said matters to them.
export function WhatToCheck({ title }: { title: string }) {
  const journey = useJourney();
  const [rules, setRules] = useState<Rules>(defaultRules);
  useEffect(() => setRules(readRules()), []);
  if (journey === undefined) return null;

  const confirm = confirmQuestions(rules);

  const priorities = journey?.priorities ?? ["Reliable income", "Work-life balance"];

  return (
    <section className={styles.card} aria-labelledby="check-heading">
      <h2 id="check-heading">{journey ? "Why this path might be worth exploring" : "What to check"}</h2>
      <p className={styles.muted}>
        {journey
          ? `Based on your priorities. Ask these about ${title} before deciding.`
          : `Questions worth asking about ${title}. Take the quiz to tailor them to you.`}
      </p>
      <ul className={styles.rows}>
        {priorities.map((priority) => (
          <li key={priority}>
            <strong>{priority}</strong>
            <span className={styles.muted}>{PRIORITY_INFO[priority].check}</span>
          </li>
        ))}
      </ul>

      {confirm.length > 0 && (
        <>
          <h3>Your non-negotiables to confirm</h3>
          <p className={styles.muted}>We don’t have this data yet, so check it for {title} before going further.</p>
          <ul className={styles.checks}>
            {confirm.map((question) => (
              <li key={question}>{question}</li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}