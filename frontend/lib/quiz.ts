// The single quiz: its eight sections, their choices, and the pure logic that turns answers into a result.
// Kept free of React and storage so it is easy to test.

import { dimensions, questions as interestQuestions } from "./matching.mjs";
import type { Profile } from "./types";

export type Section = {
  /** Sidebar label. */
  section: string;
  title: string;
  choices: string[];
  /** Short line under each choice (priorities only). */
  descriptions?: string[];
  /** How many choices can be picked. */
  limit: number;
};

export const SECTIONS: Section[] = [
  {
    section: "Your starting point",
    title: "Where are you starting from?",
    choices: ["Exploring my options", "Entering the workforce", "Changing careers", "Returning to work"],
    limit: 1,
  },
  { section: "Your interests", title: "", choices: [], limit: 1 }, // the 12 interest questions
  {
    section: "Your priorities",
    title: "What matters most in your next role?",
    choices: [
      "Reliable income",
      "Work-life balance",
      "Meaningful work",
      "Learning and progression",
      "Flexibility",
      "Working close to home",
    ],
    descriptions: [
      "Steady pay that covers what you need.",
      "Space for life outside of work.",
      "Work that feels worthwhile to you.",
      "Room to build skills and move forward.",
      "More say in when or how you work.",
      "A commute that fits your day.",
    ],
    limit: 3,
  },
  {
    section: "Your time",
    title: "How much time can you set aside each week?",
    choices: ["Under two hours", "Two to five hours", "More than five hours", "It varies"],
    limit: 1,
  },
  {
    section: "Where you can work",
    title: "What work settings are realistic for you?",
    choices: ["On-site", "Hybrid", "Remote", "Open to any setting"],
    limit: 1,
  },
  {
    section: "Education and experience",
    title: "What preparation would you consider?",
    choices: [
      "Learning on the job",
      "A short course or certificate",
      "A longer training program",
      "A degree",
      "Still deciding",
    ],
    limit: 1,
  },
  {
    section: "Making the switch",
    title: "What would make a change easier?",
    choices: [
      "A clear entry route",
      "Keeping my current income",
      "Building experience first",
      "Support from someone in the field",
    ],
    limit: 1,
  },
  {
    section: "Looking ahead",
    title: "What would you like to do first?",
    choices: ["Research roles", "Talk to someone in the field", "Try a small project", "Compare training options"],
    limit: 1,
  },
];

export const INTEREST_INDEX = 1;
export const STARTING_POINT_INDEX = 0;
export const TIME_INDEX = 3;
export const SETTING_INDEX = 4;
export const PREPARATION_INDEX = 5;

/** Profile fields that can be answered once at set-up and then skipped in the quiz. */
export const SETUP_FIELDS = [
  { key: "starting_point", section: STARTING_POINT_INDEX },
  { key: "weekly_time", section: TIME_INDEX },
  { key: "work_setting", section: SETTING_INDEX },
] as const;

export type SetupKey = (typeof SETUP_FIELDS)[number]["key"];

export function isValidChoice(sectionIndex: number, value: unknown): value is string {
  return typeof value === "string" && SECTIONS[sectionIndex].choices.includes(value);
}

export const INTEREST_OPTIONS = [
  "Not interested",
  "A little interested",
  "Somewhat interested",
  "Interested",
  "Very interested",
];

export const INTEREST_COUNT = interestQuestions.length;

const ZONE_FOR_PREPARATION: Record<string, number> = {
  "Learning on the job": 2,
  "A short course or certificate": 3,
  "A longer training program": 4,
  "A degree": 5,
  "Still deciding": 5,
};

export function maxZoneFor(preparation: string): number {
  return ZONE_FOR_PREPARATION[preparation] ?? 5;
}

const DIMENSION_LABEL: Record<string, string> = {
  investigative: "Solving problems",
  social: "Helping people",
  realistic: "Building or fixing things",
  artistic: "Creating ideas",
  conventional: "Organizing information",
  enterprising: "Leading projects",
};

/** The interest area the person scored highest, as the wording used elsewhere in the app. */
export function topInterestLabel(interests: number[]): string {
  const totals = Object.fromEntries(dimensions.map((d) => [d, 0]));
  interestQuestions.forEach(([dimension], index) => {
    totals[dimension] += Math.max(interests[index] ?? 0, 0);
  });
  // Ties go to the earlier dimension in the standard list, so the result is stable.
  const best = [...dimensions].sort((a, b) => totals[b] - totals[a] || dimensions.indexOf(a) - dimensions.indexOf(b))[0];
  return DIMENSION_LABEL[best];
}

export type Mode = "quick" | "full" | "preferences";

export const MODES: Record<Mode, { label: string; minutes: string; blurb: string }> = {
  quick: {
    label: "Quick check",
    minutes: "About 3 minutes",
    blurb: "Your interests and the preparation you’d consider. Enough to suggest career directions.",
  },
  full: {
    label: "Full quiz",
    minutes: "About 10 minutes",
    blurb: "Adds your priorities, time, work setting and what would make a change easier.",
  },
  preferences: {
    label: "Update priorities and preferences",
    minutes: "About 5 minutes",
    blurb: "Keeps your interests. Asks only about priorities, time, setting and next steps.",
  },
};

export function isMode(value: unknown): value is Mode {
  return value === "quick" || value === "full" || value === "preferences";
}

/** The sections a run of the quiz asks about. Everything else keeps the person's saved answers. */
export function askedSections(mode: Mode): Set<number> {
  const all = SECTIONS.map((_, index) => index);
  switch (mode) {
    case "quick":
      return new Set([INTEREST_INDEX, PREPARATION_INDEX]);
    case "preferences":
      return new Set(all.filter((i) => i !== INTEREST_INDEX && i !== PREPARATION_INDEX));
    default:
      return new Set(all);
  }
}

export type QuizState = {
  /** One list of chosen options per section; the interests section is left empty here. */
  answers: string[][];
  /** 12 interest answers, 0 to 4, or -1 when unanswered. */
  interests: number[];
};

export function emptyState(): QuizState {
  return {
    answers: SECTIONS.map(() => []),
    interests: Array(INTEREST_COUNT).fill(-1),
  };
}

/** The ordered steps the person walks through. Sections already answered in the profile are left out. */
export type Step = { kind: "section"; section: number } | { kind: "interest"; index: number };

export function buildSteps(skipped: ReadonlySet<number>): Step[] {
  const steps: Step[] = [];
  SECTIONS.forEach((_, section) => {
    if (skipped.has(section)) return;
    if (section === INTEREST_INDEX) {
      interestQuestions.forEach((_q: unknown, index: number) => steps.push({ kind: "interest", index }));
    } else {
      steps.push({ kind: "section", section });
    }
  });
  return steps;
}

export function stepAnswered(step: Step, state: QuizState): boolean {
  if (step.kind === "interest") return state.interests[step.index] >= 0;
  return state.answers[step.section].length > 0;
}

export function sectionComplete(section: number, state: QuizState, skipped: ReadonlySet<number>): boolean {
  if (skipped.has(section)) return true;
  if (section === INTEREST_INDEX) return state.interests.every((v) => v >= 0);
  return state.answers[section].length > 0;
}

/**
 * Everything the rest of the app reads, built from a finished run of the quiz.
 * Only the sections that were asked must be answered; the rest carry the person's saved answers.
 * Returns null until every asked step is answered.
 */
export function finishQuiz(
  state: QuizState,
  mode: Mode = "full",
  fallbackMaxZone = 5,
): { profile: Profile; journeyAnswers: string[][] } | null {
  const asked = askedSections(mode);

  if (state.interests.some((v) => !Number.isInteger(v) || v < 0 || v > 4)) return null;
  for (const index of asked) {
    if (index !== INTEREST_INDEX && state.answers[index].length === 0) return null;
  }

  const preparation = state.answers[PREPARATION_INDEX][0];

  const journeyAnswers = state.answers.map((values, i) =>
    i === INTEREST_INDEX ? [topInterestLabel(state.interests)] : values,
  );

  return {
    profile: {
      version: 1,
      answers: state.interests,
      maxZone: preparation ? maxZoneFor(preparation) : fallbackMaxZone,
    },
    journeyAnswers,
  };
}

/** Choose or unchoose an option, respecting the section's limit. */
export function toggleChoice(current: string[], choice: string, limit: number): string[] {
  if (limit === 1) return [choice];
  if (current.includes(choice)) return current.filter((v) => v !== choice);
  return current.length < limit ? [...current, choice] : current;
}