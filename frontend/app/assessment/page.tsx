"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import LanternNav from "@/components/LanternNav";
import { questions } from "@/lib/matching.mjs";
import {
  readProfile,
  saveProfile,
  readQuickDraft,
  saveQuickDraft,
} from "@/lib/storage";

const options = [
  "Not interested",
  "A little interested",
  "Somewhat interested",
  "Interested",
  "Very interested",
];

export default function Assessment() {
  const router = useRouter();

  const [answers, setAnswers] = useState<number[]>(
    Array(questions.length).fill(-1),
  );

  const [step, setStep] = useState(0);
  const [maxZone, setMaxZone] = useState(5);
  const [error, setError] = useState("");
  const [started, setStarted] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const draft = readQuickDraft();

    if (draft) {
      setAnswers(draft.answers);
      setMaxZone(draft.maxZone);
      setStep(draft.step);
      return;
    }

    const profile = readProfile();

    if (profile) {
      setAnswers(profile.answers);
      setMaxZone(profile.maxZone);
    }
  }, []);

  useEffect(() => {
    if (!started) return;

    try {
      saveQuickDraft({ answers, maxZone, step });
      setError("");
    } catch {
      setError(
        "Your progress couldn’t be saved. Keep this page open, or enable site storage before continuing.",
      );
    }
  }, [answers, maxZone, step, started]);

  useEffect(() => {
    title.current?.focus();
  }, [step]);

  function finish() {
    try {
      saveProfile({
        version: 1,
        answers,
        maxZone,
      });

      router.push("/results");
    } catch {
      setError(
        "Your browser could not save your answers. Enable site storage and try again.",
      );
    }
  }

  const reviewing = step === questions.length + 1;

  return (
    <>
      <LanternNav />

      <main className="workspace narrow">
        <p className="eyebrow">Quick career exploration</p>

        <p>
          Step {step + 1} of {questions.length + 2}
        </p>

        <progress
          aria-label="Assessment progress"
          max={questions.length + 2}
          value={step + 1}
        />

        <h1 ref={title} tabIndex={-1}>
          {reviewing
            ? "Does this sound like you?"
            : step === questions.length
              ? "How much preparation would you consider?"
              : "How interesting does this sound?"}
        </h1>

        {step < questions.length ? (
          <fieldset className="question">
            <legend>{questions[step][1]}</legend>

            <p>
              Think about the activity itself, regardless of
              salary or your current skills.
            </p>

            <div className="choice-list">
              {options.map((label, value) => (
                <label
                  className={`choice ${
                    answers[step] === value ? "selected" : ""
                  }`}
                  key={label}
                >
                  <input
                    type="radio"
                    name={`question-${step}`}
                    value={value}
                    checked={answers[step] === value}
                    onChange={() => {
                      setStarted(true);

                      setAnswers((current) =>
                        current.map((old, index) =>
                          index === step ? value : old,
                        ),
                      );
                    }}
                  />

                  {label}
                </label>
              ))}
            </div>
          </fieldset>
        ) : reviewing ? (
          <>
            <p>
              Review or edit your answers before exploring
              careers. These describe interests, not
              demonstrated ability.
            </p>

            <ul className="review-list">
              {questions.map((question, index) => (
                <li key={index}>
                  <span>
                    {question[1]}
                    <br />
                    <strong>{options[answers[index]]}</strong>
                  </span>

                  <button
                    className="text-button"
                    onClick={() => setStep(index)}
                  >
                    Edit
                    <span className="sr-only">
                      {" "}answer {index + 1}
                    </span>
                  </button>
                </li>
              ))}
            </ul>

            <p>
              Preparation filter: include job zones 1 through{" "}
              {maxZone}.{" "}
              <button
                className="text-button"
                onClick={() => setStep(questions.length)}
              >
                Edit preparation
              </button>
            </p>
          </>
        ) : (
          <>
            <p>
              Job zones summarize education, experience, and
              training. This is an exploration filter, not an
              eligibility assessment or a prediction of how
              long your transition will take.
            </p>

            <label htmlFor="zone">
              Maximum preparation category
            </label>

            <select
              id="zone"
              value={maxZone}
              onChange={(event) => {
                setStarted(true);
                setMaxZone(Number(event.target.value));
              }}
            >
              {[
                "Little or no preparation",
                "Some preparation",
                "Medium preparation",
                "Considerable preparation",
                "Extensive preparation",
              ].map((label, index) => (
                <option key={label} value={index + 1}>
                  Zone {index + 1} — {label}
                  {index === 4 ? " (include all careers)" : ""}
                </option>
              ))}
            </select>
          </>
        )}

        {error && <p role="alert">{error}</p>}

        <div className="actions">
          <button
            className="btn btn-secondary"
            disabled={step === 0}
            onClick={() => setStep((current) => current - 1)}
          >
            Back
          </button>

          <button
            className="btn btn-primary"
            disabled={
              step < questions.length && answers[step] < 0
            }
            onClick={() =>
              reviewing
                ? finish()
                : setStep((current) => current + 1)
            }
          >
            {reviewing ? "Explore my matches" : "Continue"}
          </button>
        </div>

        <p className="fine-print">
          Prototype: 12 original interest prompts. This is not
          a validated assessment. Progress and completed
          answers are saved in this browser. Sign in and bring
          your browser progress into your account to access
          it on another device.
        </p>
      </main>
    </>
  );
}