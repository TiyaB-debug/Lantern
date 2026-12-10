"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { checksFor, firstSentence, formatWage, readJourney, zoneText } from "@/lib/journey";
import type { Occupation } from "@/lib/types";
import PriorityBanner from "./PriorityBanner";
import styles from "./journey.module.css";

const topSkills = (role: Occupation) =>
  [...role.skills]
    .sort((a, b) => b.importance - a.importance)
    .slice(0, 4)
    .map((skill) => skill.name)
    .join(", ") || "Skills data unavailable";

// A pop-up that dims the page and compares two or three careers side by side.
export default function CompareModal({
  roles,
  open,
  onClose,
}: {
  roles: Occupation[];
  open: boolean;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [questions, setQuestions] = useState<string[]>([]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const journey = readJourney();
    setQuestions(journey ? checksFor(journey.priorities) : []);
  }, [open]);

  const hasTasks = roles.some((role) => role.tasks && role.tasks.length > 0);

  const rows: { label: string; cell: (role: Occupation) => React.ReactNode }[] = [
    { label: "The work", cell: (role) => firstSentence(role.description) },
    ...(hasTasks
      ? [
          {
            label: "Day to day",
            cell: (role: Occupation) =>
              role.tasks && role.tasks.length > 0 ? (
                <ul>
                  {role.tasks.slice(0, 3).map((task) => (
                    <li key={task}>{task}</li>
                  ))}
                </ul>
              ) : (
                "Not available"
              ),
          },
        ]
      : []),
    { label: "Typical preparation", cell: (role) => zoneText(role.job_zone) },
    { label: "Skills used", cell: topSkills },
    {
      label: "Typical pay",
      cell: (role) => formatWage(role.median_wage) ?? "Not available yet",
    },
  ];

  return (
    <dialog
      ref={ref}
      className={styles.cmpDialog}
      aria-labelledby="compare-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {open && (
        <div className={styles.cmpBody}>
          <div className={styles.cmpHead}>
            <div>
              <h2 id="compare-title">Compare your directions</h2>
              <p className={styles.muted}>
                Weigh up the same questions, side by side. A way to think, not a verdict. Pay is the occupation’s median,
                not a career changer’s starting pay.
              </p>
            </div>
            <button type="button" className={styles.cmpClose} onClick={onClose} aria-label="Close comparison">
              ×
            </button>
          </div>

          <PriorityBanner />

          <div className={styles.cmpScroll}>
            <table className={styles.cmpTable}>
              <caption className="sr-only">Comparison of the selected careers</caption>
              <thead>
                <tr>
                  <td />
                  {roles.map((role) => (
                    <th scope="col" key={role.onet_code}>
                      {role.title}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.label}>
                    <th scope="row">{row.label}</th>
                    {roles.map((role) => (
                      <td key={role.onet_code}>{row.cell(role)}</td>
                    ))}
                  </tr>
                ))}
                <tr>
                  <th scope="row">Next</th>
                  {roles.map((role) => (
                    <td key={role.onet_code}>
                      <Link href={`/career/${encodeURIComponent(role.onet_code)}`}>View role</Link>
                      <br />
                      <Link href={`/transition?role=${encodeURIComponent(role.onet_code)}`}>Plan next steps</Link>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>

          {questions.length > 0 && (
            <section className={styles.tip} aria-labelledby="decide-heading">
              <h3 id="decide-heading">Which question would help you decide?</h3>
              <ul style={{ margin: 0, paddingLeft: 18 }}>
                {questions.map((question) => (
                  <li key={question}>{question}</li>
                ))}
              </ul>
            </section>
          )}

          <div className={styles.actions}>
            <button type="button" className="btn btn-primary" onClick={onClose}>
              Done
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}