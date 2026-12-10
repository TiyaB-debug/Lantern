import LanternNav from "@/components/LanternNav";
import CareerExplorer from "@/components/CareerExplorer";
import Directions from "@/components/journey/Directions";
import RulesPanel from "@/components/journey/RulesPanel";
import PriorityBanner from "@/components/journey/PriorityBanner";
import styles from "@/components/journey/journey.module.css";

export const metadata = { title: "Explore career directions | Lantern" };

export default function Explore() {
  return (
    <>
      <LanternNav />
      <main className="workspace">
        <p className="eyebrow">Explore directions</p>
        <h1>Let’s explore what could work for you</h1>
        <p>These are possibilities, not prescribed matches. Compare the work and what you’d need to check.</p>

        <div className={styles.stack}>
          <PriorityBanner />
          <RulesPanel />
          <Directions />

          <details className={styles.details}>
            <summary>Browse all careers</summary>
            <p className={styles.muted}>Alphabetical, not a personalized ranking. Save roles to compare them later.</p>
            <CareerExplorer browse />
          </details>
        </div>
      </main>
    </>
  );
}