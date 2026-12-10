"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { readProfile, readQuickDraft } from "@/lib/storage";
import LanternNav from "@/components/LanternNav";
import "./dashboard.css";

function Icon({
  name,
  width = 20,
  height = width,
}: {
  name: string;
  width?: number;
  height?: number;
}) {
  return (
    <img
      src={`/figma/dashboard/${name}.svg`}
      width={width}
      height={height}
      alt=""
    />
  );
}

export default function DashboardClient() {
  const [history, setHistory] = useState("loading");

  useEffect(() => {
    function refresh() {
      setHistory(
        readQuickDraft()
          ? "draft"
          : readProfile()
            ? "complete"
            : "empty",
      );
    }

    refresh();

    window.addEventListener("focus", refresh);
    window.addEventListener("storage", refresh);

    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  return (
    <div className="dashboard-page">
      <LanternNav />

      <main className="dashboard-main">
        <section
          className="dashboard-welcome"
          aria-labelledby="welcome-title"
        >
          <p className="dashboard-eyebrow">
            <span />
            YOUR CAREER STARTING POINT
          </p>

          <h1 id="welcome-title">Welcome to Lantern</h1>

          <p>
            You don’t need to have it all figured out. Start
            with what matters to you, then explore what
            could come next.
          </p>
        </section>

        <div className="dashboard-start">
          <section
            className="dashboard-routes"
            aria-labelledby="route-title"
          >
            <div className="dashboard-route-intro">
              <p className="dashboard-kicker">
                ASSESS · START HERE
              </p>

              <h2 id="route-title">Choose your route</h2>

              <p>
                A little reflection now can make your next
                step clearer. Choose the depth that suits you.
              </p>
            </div>

            <div className="dashboard-route-options">
              <div className="dashboard-route">
                <h3>
                  <Icon name="clipboard" />
                  Career quiz
                </h3>

                <p className="dashboard-route-meta">
                  8 sections · About 10 minutes
                </p>

                <p>
                  Reflect on your interests, priorities, and
                  working preferences. You can pause and come
                  back any time.
                </p>

                <Link
                  className="dashboard-button"
                  href="/assessment"
                >
                  {history === "draft"
                    ? "Resume the quiz"
                    : "Start the quiz"}
                  <Icon
                    name="arrow-white"
                    width={12.5521}
                    height={12.2}
                  />
                </Link>
              </div>
            </div>

            <p className="dashboard-route-footnote">
              Your answers suggest career directions to explore,
              and what to check about each one.
            </p>
          </section>

          <aside
            className="dashboard-history"
            aria-labelledby="history-title"
          >
            <h2 id="history-title">
              Assessment progress / history
            </h2>

            <div className="dashboard-history-body">
              <Icon name="history" width={25} />

              <h3>
                {history === "loading"
                  ? "Checking your progress…"
                  : history === "draft"
                    ? "Quiz in progress"
                    : history === "complete"
                      ? "Your quiz is complete"
                      : "No quiz yet"}
              </h3>

              <p>
                {history === "draft"
                  ? "Pick up where you left off in this browser."
                  : history === "complete"
                    ? "Your completed answers are saved in this browser."
                    : "Start with a few questions about what matters to you."}
              </p>

              {history !== "loading" && (
                <Link
                  href={
                    history === "complete"
                      ? "/results"
                      : "/assessment"
                  }
                >
                  {history === "complete"
                    ? "View your results →"
                    : history === "draft"
                      ? "Resume the quiz →"
                      : "Start the quiz →"}
                </Link>
              )}
            </div>

            <div className="dashboard-reassessment">
              <h3>Revisit your answers</h3>

              <p>
                You can retake the quiz whenever your
                interests or priorities change.
              </p>

              {history === "complete" && (
                <Link href="/assessment">
                  Retake the quiz →
                </Link>
              )}


            </div>
          </aside>
        </div>

        <section
          className="dashboard-journey"
          aria-labelledby="journey-title"
        >
          <div className="dashboard-journey-intro">
            <h2 id="journey-title">
              Your next chapter, at your pace
            </h2>

            <p>
              You can explore roles before taking an
              assessment.
            </p>
          </div>

          <div className="dashboard-destinations">
            <article>
              <h3>
                <Icon name="compass" />
                Explore
              </h3>

              <p>
                Browse career directions and open role
                details to learn about the work, entry
                routes and questions to ask.
              </p>

              <Link
                href="/explore"
                className="dashboard-text-link"
              >
                Explore career directions
                <Icon
                  name="arrow-blue"
                  width={12.5521}
                  height={12.2}
                />
              </Link>
            </article>

            <article>
              <h3>
                <Icon name="columns" />
                Compare
              </h3>

              <p>
                Put roles side by side to weigh up the work
                and what matters to you. Explore roles
                first to find options.
              </p>

              <Link href="/explore">
                Start by exploring roles
              </Link>
            </article>

            <article>
              <h3>
                <Icon name="route" />
                My Transition
              </h3>

              <p>
                Turn a direction into manageable next steps.
                Choose a role to investigate before building
                your transition plan.
              </p>

              <Link href="/transition">
                Open your transition plan
              </Link>
            </article>
          </div>
        </section>

        <footer className="dashboard-footer">
          <p>
            <span />
            Big questions. Manageable next steps.
          </p>

          <p>
            A starting point, not a fixed path.
            You choose the direction.
          </p>
        </footer>
      </main>
    </div>
  );
}