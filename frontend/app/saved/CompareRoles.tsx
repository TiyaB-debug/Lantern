"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { readSaved, writeSaved } from "@/lib/storage";
import type { Occupation } from "@/lib/types";
import PriorityBanner from "@/components/journey/PriorityBanner";
import { firstSentence, readJourney, zoneText, checksFor } from "@/lib/journey";
import styles from "./compare.module.css";

const rows = [
  { label: "The work", value: (role: Occupation) => firstSentence(role.description) },
  { label: "Typical preparation", value: (role: Occupation) => zoneText(role.job_zone) },
  { label: "Skills used in the role", value: (role: Occupation) => [...role.skills]
    .sort((a, b) => b.importance - a.importance)
    .slice(0, 4)
    .map((skill) => skill.name)
    .join(", ") || "Skills data unavailable" },
];

function WeighUp() {
  const [questions, setQuestions] = useState<string[]>([]);
  useEffect(() => {
    const journey = readJourney();
    setQuestions(journey ? checksFor(journey.priorities) : []);
  }, []);
  if (!questions.length) return null;
  return (
    <section className={styles.banner} aria-labelledby="weigh-heading">
      <h2 id="weigh-heading" style={{ fontSize: 16, margin: "0 0 6px" }}>Which question would help you decide?</h2>
      <ul style={{ margin: 0, paddingLeft: 18 }}>
        {questions.map((question) => <li key={question}>{question}</li>)}
      </ul>
    </section>
  );
}

export default function CompareRoles() {
  const [roles, setRoles] = useState<Occupation[] | null>(null);
  const [selection, setSelection] = useState(["", ""]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const codes = readSaved();
    if (!codes.length) {
      setRoles([]);
      return;
    }
    const controller = new AbortController();
    fetch("/api/occupations", { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Career catalog unavailable");
        return response.json();
      })
      .then(({ occupations }: { occupations: Occupation[] }) => {
        const byCode = new Map(occupations.map((role) => [role.onet_code, role]));
        const savedRoles = codes.flatMap((code) => byCode.get(code) ?? []);
        setRoles(savedRoles);
        setSelection([savedRoles[0]?.onet_code ?? "", savedRoles[1]?.onet_code ?? ""]);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError("Career information couldn’t load. Reload to try again.");
      });
    return () => controller.abort();
  }, []);

  function removeRole(code: string) {
    try {
      writeSaved(readSaved().filter((saved) => saved !== code));
      setRoles((current) => current?.filter((role) => role.onet_code !== code) ?? []);
      setSelection((current) => current.map((selected) => selected === code ? "" : selected));
      setNotice("Role removed from your saved list.");
    } catch {
      setNotice("Changes couldn’t be saved in this browser.");
    }
  }

  const selectedRoles = selection.map((code) => roles?.find((role) => role.onet_code === code));

  return (
    <>
      <Link href="/explore" className="text-button">← Back to Explore</Link>
      <header className={styles.intro}>
        <h1>Compare your directions</h1>
        <p>Put two saved roles side by side to see how the work and typical preparation differ.</p>
      </header>
      {error && <p role="alert">{error}</p>}
      {!roles && !error && <p role="status">Loading saved roles…</p>}
      {roles?.length === 0 && (
        <section className={styles.empty}>
          <h2>No saved roles yet</h2>
          <p>Save two roles in Explore to compare them here.</p>
          <Link className="btn btn-primary" href="/explore">Explore career directions</Link>
        </section>
      )}
      {!!roles?.length && (
        <>
          <PriorityBanner />
          <p className={styles.note}>
            {roles.length === 1 ? "Save another role in Explore to compare it with this one." : "Your saved roles are stored in this browser."}
          </p>
          <div className={styles.scroll} tabIndex={0} role="region" aria-label="Side-by-side comparison">
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">What to compare</th>
                  {selectedRoles.map((role, index) => (
                    <th key={index} scope="col">
                      <label htmlFor={`compare-role-${index}`}>Role {index + 1}</label>
                      <select
                        id={`compare-role-${index}`}
                        value={selection[index]}
                        onChange={(event) => setSelection(selection.map((code, slot) =>
                          slot === index ? event.target.value : code
                        ))}
                      >
                        <option value="">Choose a saved role</option>
                        {roles.map(({ onet_code, title }) => (
                          <option key={onet_code} value={onet_code} disabled={selection[1 - index] === onet_code}>
                            {title}
                          </option>
                        ))}
                      </select>
                      {role && (
                        <div className={styles.actions}>
                          <Link href={`/career/${encodeURIComponent(role.onet_code)}`}>View role →</Link>
                          <button type="button" onClick={() => removeRole(role.onet_code)}>Unsave</button>
                        </div>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(({ label, value }) => (
                  <tr key={label}>
                    <th scope="row">{label}</th>
                    {selectedRoles.map((role, index) => <td key={index}>{role ? value(role) : "—"}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <WeighUp />
          <p className={styles.note}>Job Zones describe the education, experience, and training typically needed for a role.</p>
        </>
      )}
      <p role="status">{notice}</p>
    </>
  );
}