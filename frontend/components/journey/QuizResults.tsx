import { PRIORITY_INFO, checksFor, listPriorities, parseJourney } from "@/lib/journey";
import styles from "./journey.module.css";

// The short "here's what we learned" summary at the end of the quiz.
export default function QuizResults({ answers }: { answers: string[][] }) {
  const journey = parseJourney({ answers });
  if (!journey) return null;

  return (
    <div className={styles.stack}>
      <section className={styles.card} aria-labelledby="suggest-heading">
        <h2 id="suggest-heading">What your answers suggest</h2>
        <p>
          You’ve highlighted {listPriorities(journey.priorities).toLowerCase()}. A good next step is to compare roles on
          those points, not only on job title.
        </p>
        <p className={styles.callout}>Does this feel like you? You can review your answers and change your priorities.</p>
      </section>

      <section className={styles.card} aria-labelledby="matters-heading">
        <h2 id="matters-heading">What matters to you</h2>
        <ul className={styles.rows}>
          {journey.priorities.map((priority) => (
            <li key={priority}>
              <strong>{priority}</strong>
              <span className={styles.muted}>{PRIORITY_INFO[priority].meaning}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.card} aria-labelledby="next-heading">
        <h2 id="next-heading">What to look for next</h2>
        <ul className={styles.checks}>
          {checksFor(journey.priorities).map((check) => (
            <li key={check}>{check}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}