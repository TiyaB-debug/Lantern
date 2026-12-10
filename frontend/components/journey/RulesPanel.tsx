"use client";

import { useEffect, useState } from "react";
import { activeRuleCount, defaultRules, readRules, writeRules, MAX_MIN_PAY, type Rules } from "@/lib/rules";
import styles from "./journey.module.css";

const TOGGLES: { key: "noDegree" | "remote" | "predictableHours" | "nearHome"; label: string; note: string }[] = [
  { key: "noDegree", label: "No degree required", note: "Hides roles that usually need a degree." },
  { key: "remote", label: "Must allow remote or hybrid work", note: "We can’t check this yet. We’ll ask you to confirm it for each role." },
  { key: "predictableHours", label: "Predictable hours", note: "We can’t check this yet. We’ll ask you to confirm it for each role." },
  { key: "nearHome", label: "Close to home", note: "We can’t check this yet. We’ll ask you to confirm it for each role." },
];

export default function RulesPanel() {
  const [rules, setRules] = useState<Rules>(defaultRules);
  const [payText, setPayText] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const loaded = readRules();
    setRules(loaded);
    setPayText(loaded.minPay?.toString() ?? "");
  }, []);

  function save(next: Rules) {
    try {
      writeRules(next);
      setRules(next);
      setMessage("");
      window.dispatchEvent(new Event("lantern-rules-changed"));
    } catch {
      setMessage("Your browser couldn’t save this. Try again.");
    }
  }

  function savePay(text: string) {
    setPayText(text);
    const cleaned = text.replace(/[^0-9]/g, "");
    const value = cleaned ? Number(cleaned) : null;
    if (value !== null && (value <= 0 || value > MAX_MIN_PAY)) {
      return setMessage(`Enter a yearly amount up to $${MAX_MIN_PAY.toLocaleString()}.`);
    }
    save({ ...rules, minPay: value });
  }

  const count = activeRuleCount(rules);

  return (
    <details className={styles.details}>
      <summary>Your non-negotiables{count > 0 ? ` (${count} on)` : ""}</summary>
      <div className={styles.card} style={{ marginTop: 8 }}>
        <p className={styles.muted}>
          Things a role must have to work for you. Optional, and you can change them any time.
        </p>

        {TOGGLES.map(({ key, label, note }) => (
          <label key={key} style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
            <input
              type="checkbox"
              style={{ width: 20, height: 20, marginTop: 3, flex: "none" }}
              checked={rules[key]}
              onChange={(event) => save({ ...rules, [key]: event.target.checked })}
            />
            <span>
              {label}
              <span className={styles.muted} style={{ display: "block" }}>{note}</span>
            </span>
          </label>
        ))}

        <div className={styles.field}>
          <label htmlFor="min-pay">Minimum yearly pay (optional)</label>
          <input
            id="min-pay"
            inputMode="numeric"
            placeholder="For example 45000"
            value={payText}
            onChange={(event) => savePay(event.target.value)}
          />
          <p className={styles.muted}>Only applies to roles where we have pay data. Others are kept and marked unchecked.</p>
        </div>

        {message && <p role="alert" style={{ color: "#a61b1b", margin: 0 }}>{message}</p>}
      </div>
    </details>
  );
}