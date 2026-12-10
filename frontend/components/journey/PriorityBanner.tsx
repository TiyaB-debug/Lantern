"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { listPriorities, readJourney, type Journey } from "@/lib/journey";
import styles from "./journey.module.css";

// A thin strip showing what the person said matters most, so every page can speak to it.
export default function PriorityBanner() {
  const [journey, setJourney] = useState<Journey | null | undefined>(undefined);

  useEffect(() => setJourney(readJourney()), []);

  if (journey === undefined) return null;

  if (!journey) {
    return (
      <p className={styles.banner}>
        <span>Answer a few short questions to see what matters most to you.</span>
        <Link href="/assessment/priorities">Start the quiz →</Link>
      </p>
    );
  }

  return (
    <p className={styles.banner}>
      <span>
        <strong>Priorities in view:</strong> {listPriorities(journey.priorities)}
      </span>
      <Link href="/assessment/priorities">Review priorities</Link>
    </p>
  );
}