"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { rankOccupations } from "@/lib/matching.mjs";
import { bestProfile, checksFor, firstSentence, readJourney, zoneText, type Journey } from "@/lib/journey";
import { applyRules, defaultRules, readRules, type Rules } from "@/lib/rules";
import type { Match, Occupation, Profile } from "@/lib/types";
import CompareModal from "./CompareModal";
import styles from "./journey.module.css";

const INTEREST_WORDS: Record<string, string> = {
  realistic: "hands-on, practical work",
  investigative: "problem-solving and analysis",
  artistic: "creative work",
  social: "helping and working with people",
  enterprising: "leading and persuading",
  conventional: "organized, detail-focused work",
};

/** Two different directions: the closest match, then the closest one from a different occupation family. */
export function pickTwo(ranked: Match[]): Match[] {
  if (ranked.length < 2) return ranked;
  const family = (m: Match) => String(m.occupation.soc7 ?? m.occupation.onet_code).slice(0, 2);
  const other = ranked.slice(1).find((m) => family(m) !== family(ranked[0])) ?? ranked[1];
  return [ranked[0], other];
}

export default function Directions() {
  const [comparing, setComparing] = useState(false);
  const [state, setState] = useState<
    | { status: "loading" }
    | { status: "none" }
    | { status: "error" }
    | { status: "ready"; ranked: Match[]; journey: Journey | null; rough: boolean }
  >({ status: "loading" });
  const [rules, setRules] = useState<Rules>(defaultRules);

  useEffect(() => {
    setRules(readRules());
    const onChange = () => setRules(readRules());
    window.addEventListener("lantern-rules-changed", onChange);
    return () => window.removeEventListener("lantern-rules-changed", onChange);
  }, []);

  const filtered = useMemo(
    () =>
      state.status === "ready"
        ? applyRules(state.ranked, (m) => m.occupation, rules)
        : { kept: [] as Match[], hidden: 0 },
    [state, rules],
  );

  useEffect(() => {
    const journey = readJourney();
    const best = bestProfile(journey);
    if (!best) {
      setState({ status: "none" });
      return;
    }

    const controller = new AbortController();
    fetch("/api/occupations", { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then(({ occupations }: { occupations: Occupation[] }) => {
        const ranked = rankOccupations(occupations, best.profile as Profile);
        setState({ status: "ready", ranked, journey, rough: best.rough });
      })
      .catch((error) => {
        if (error.name !== "AbortError") setState({ status: "error" });
      });

    return () => controller.abort();
  }, []);

  if (state.status === "loading") return <p role="status">Finding directions…</p>;
  if (state.status === "error") return <p role="alert">Career data could not load. Reload to try again.</p>;

  if (state.status === "none") {
    return (
      <section className={styles.card}>
        <h2>Start with a few questions</h2>
        <p className={styles.muted}>
          Eight short questions help us suggest two directions that fit what matters to you.
        </p>
        <div className={styles.actions}>
          <Link className="btn btn-primary" href="/assessment">
            Start the quiz
          </Link>
        </div>
      </section>
    );
  }

  const { journey, rough } = state;
  const picks = pickTwo(filtered.kept);

  if (picks.length === 0) {
    return (
      <section className={styles.card}>
        <h2>Your non-negotiables hide every match</h2>
        <p className={styles.muted}>
          Try loosening one of them above. Nothing is lost. Your rules only change what is shown.
        </p>
      </section>
    );
  }

  const checks = journey ? checksFor(journey.priorities) : [];

  return (
    <div className={styles.stack}>
      <div className={styles.pair}>
        {picks.map(({ occupation, reasons }, index) => (
          <article className={`${styles.card} ${styles.path}`} key={occupation.onet_code}>
            <p className={styles.label}>Path {index + 1}</p>
            <h3>{occupation.title}</h3>
            <p>{firstSentence(occupation.description)}</p>

            <ul className={styles.rows}>
              <li>
                <strong>Why investigate</strong>
                <span className={styles.muted}>
                  {reasons.length
                    ? `Matches your interest in ${reasons.map((r) => INTEREST_WORDS[r] ?? r).join(" and ")}.`
                    : "Close to your interests overall. Check the day-to-day work to see if it feels right."}
                </span>
              </li>
              <li>
                <strong>Hours and pay to check</strong>
                <span className={styles.muted}>{checks[index % Math.max(checks.length, 1)] ?? "Ask about typical hours and pay for people starting out."}</span>
              </li>
              <li>
                <strong>Entry and training</strong>
                <span className={styles.muted}>{zoneText(occupation.job_zone)}</span>
              </li>
            </ul>

            <div className={styles.actions}>
              <Link className="btn btn-primary" href={`/career/${encodeURIComponent(occupation.onet_code)}`}>
                View this path
              </Link>
            </div>
          </article>
        ))}
      </div>

      {picks.length === 2 && (
        <div className={styles.actions}>
          <button type="button" className="btn btn-secondary" onClick={() => setComparing(true)}>
            Compare these two
          </button>
          <Link href="/results">See more matches</Link>
        </div>
      )}

      {filtered.hidden > 0 && (
        <p className={styles.muted}>
          {filtered.hidden} {filtered.hidden === 1 ? "role is" : "roles are"} hidden by your non-negotiables.
        </p>
      )}

      <CompareModal
        roles={picks.map((p) => p.occupation)}
        open={comparing}
        onClose={() => setComparing(false)}
      />

      <p className={styles.muted}>
        {rough
          ? "These come from your quiz answers. For sharper suggestions, take the "
          : "These come from your interest check. Not a verdict on what you should do. You choose the direction. "}
        {rough && <Link href="/assessment/quick">quick interest check</Link>}
        {rough && "."}
      </p>
    </div>
  );
}