import Link from "next/link";
import { notFound } from "next/navigation";
import LanternNav from "@/components/LanternNav";
import PriorityBanner from "@/components/journey/PriorityBanner";
import { WhatToCheck } from "@/components/journey/RoleFit";
import styles from "@/components/journey/journey.module.css";
import { occupations } from "@/lib/catalog";
import { formatWage, zoneText } from "@/lib/journey";

export default async function Career({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const o = occupations.find((o) => o.onet_code === code);
  if (!o) notFound();

  const bySkill = (type: string) =>
    o.skills
      .filter((s) => s.type === type)
      .sort((a, b) => b.importance - a.importance)
      .slice(0, 5);

  const essential = bySkill("essential");
  const transferable = bySkill("transferable");

  return (
    <>
      <LanternNav />
      <main className="workspace narrow">
        <Link href="/explore" className="text-button">
          ← Back to directions
        </Link>
        <p className="eyebrow">Role details · {o.onet_code}</p>
        <h1>{o.title}</h1>
        <p>{o.description}</p>

        <div className="actions">
          <Link className="btn btn-primary" href={`/transition?role=${encodeURIComponent(o.onet_code)}`}>
            Plan my next step
          </Link>
          <Link className="btn btn-secondary" href="/saved">
            Compare with another role
          </Link>
        </div>

        <div className={styles.stack} style={{ marginTop: 24 }}>
          <PriorityBanner />
          {o.tasks && o.tasks.length > 0 && (
            <section className={styles.card} aria-labelledby="day-heading">
              <h2 id="day-heading">What you’d do day to day</h2>
              <ul className={styles.checks}>
                {o.tasks.map((task) => (
                  <li key={task}>{task}</li>
                ))}
              </ul>
              <p className={styles.muted}>The exact work depends on the employer and the team.</p>
            </section>
          )}

          <WhatToCheck title={o.title} />

          <section className={styles.card} aria-labelledby="prep-heading">
            <h2 id="prep-heading">What might the move involve?</h2>
            <p>{zoneText(o.job_zone)}</p>
            <p className={styles.muted}>
              Job Zone {o.job_zone} of 5. This describes typical preparation for the role. It doesn’t decide whether you’re
              eligible, or how long your own move would take.
            </p>
          </section>

          <section className={styles.card} aria-labelledby="skills-heading">
            <h2 id="skills-heading">Skills to explore</h2>
            <div className={styles.two}>
              {essential.length > 0 && (
                <div>
                  <h3>Core to the role</h3>
                  <ul className={styles.chips}>
                    {essential.map((s) => (
                      <li key={s.name}>{s.name}</li>
                    ))}
                  </ul>
                </div>
              )}
              {transferable.length > 0 && (
                <div>
                  <h3>Often carries over from other work</h3>
                  <ul className={styles.chips}>
                    {transferable.map((s) => (
                      <li key={s.name}>{s.name}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <details className={styles.details}>
              <summary>See all skill scores</summary>
              <p className={styles.muted}>
                Scores are normalized to 0–1. Importance and required level are different things, and neither is a rating
                of your ability.
              </p>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Skill</th>
                      <th>Importance</th>
                      <th>Required level</th>
                    </tr>
                  </thead>
                  <tbody>
                    {o.skills.map((s) => (
                      <tr key={s.name}>
                        <th>{s.name}</th>
                        <td>{s.importance.toFixed(2)}</td>
                        <td>{s.level.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </section>

          <section className={styles.tip} aria-labelledby="commit-heading">
            <h3 id="commit-heading">Before committing time or money</h3>
            <p className={styles.muted}>
              Read a few real job listings, ask what training would really cost, and talk to someone who does this work.
            </p>
          </section>

          <p className="fine-print">
            {formatWage(o.median_wage)
              ? `Typical pay across this occupation: ${formatWage(o.median_wage)} (median, not a career changer’s starting pay). `
              : "Pay data isn’t available for this role. "}
            Contains O*NET Database 31.0 information, used under CC BY 4.0; source scores transformed by Lantern.{" "}
            <a href="https://www.onetcenter.org/database.html">Source and license details</a>.
          </p>
        </div>
      </main>
    </>
  );
}