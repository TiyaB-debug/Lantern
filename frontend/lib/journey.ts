// What the 8-step quiz learned about the person, and plain-language helpers built on it.
// Pure functions live here so they are easy to test; only readJourney touches browser storage.

import { readProgress } from "./progress-store";
import { readProfile } from "./storage";
import type { Profile } from "./types";

export const JOURNEY_KEY = "lantern-full-assessment-v1";

export type Journey = {
  startingPoint: string;
  interest: string;
  priorities: string[];
  time: string;
  setting: string;
  preparation: string;
  switchHelp: string;
  firstAction: string;
};

/** Meaning of each priority, and one concrete thing to check for it. Kept short on purpose. */
export const PRIORITY_INFO: Record<string, { meaning: string; check: string }> = {
  "Reliable income": {
    meaning: "Steady pay that covers what you need.",
    check: "Ask whether hours and pay are guaranteed, and how pay changes in slow periods.",
  },
  "Work-life balance": {
    meaning: "Space for life outside of work.",
    check: "Ask about typical hours, evenings or weekends, and how busy periods are handled.",
  },
  "Meaningful work": {
    meaning: "Work that feels worthwhile to you.",
    check: "Ask people in the role what part of the work they find worthwhile, and what wears them down.",
  },
  "Learning and progression": {
    meaning: "Room to build skills and move forward.",
    check: "Ask what the next step up looks like and how people usually get there.",
  },
  Flexibility: {
    meaning: "More say in when or how you work.",
    check: "Ask which tasks can be done remotely or at flexible times, and which can't.",
  },
  "Working close to home": {
    meaning: "A commute that fits your day.",
    check: "Look at where these jobs are actually listed near you, and the usual start times.",
  },
};

const ANSWER_SLOTS = [
  "startingPoint",
  "interest",
  "priorities",
  "time",
  "setting",
  "preparation",
  "switchHelp",
  "firstAction",
] as const;

/** Turns the saved quiz answers into a Journey, or null if the priorities step hasn't been answered. */
export function parseJourney(raw: unknown): Journey | null {
  const answers = (raw as { answers?: unknown } | null)?.answers;
  if (!Array.isArray(answers)) return null;

  const strings = (value: unknown): string[] =>
    Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];

  const slot = (index: number) => strings(answers[index]);
  const priorities = slot(2).filter((p) => p in PRIORITY_INFO).slice(0, 3);
  if (priorities.length === 0) return null;

  const first = (index: number) => slot(index)[0] ?? "";
  void ANSWER_SLOTS;

  return {
    startingPoint: first(0),
    interest: first(1),
    priorities,
    time: first(3),
    setting: first(4),
    preparation: first(5),
    switchHelp: first(6),
    firstAction: first(7),
  };
}

export function readJourney(): Journey | null {
  try {
    return parseJourney(JSON.parse(readProgress(JOURNEY_KEY) ?? "null"));
  } catch {
    return null;
  }
}

const INTEREST_DIMENSION: Record<string, string> = {
  "Solving problems": "investigative",
  "Helping people": "social",
  "Building or fixing things": "realistic",
  "Creating ideas": "artistic",
  "Organizing information": "conventional",
  "Leading projects": "enterprising",
};

// Index of each interest dimension's two questions in lib/matching.mjs (two per dimension, in this order).
const DIMENSION_ORDER = ["realistic", "investigative", "artistic", "social", "enterprising", "conventional"];

const MAX_ZONE: Record<string, number> = {
  "Learning on the job": 2,
  "A short course or certificate": 3,
  "A longer training program": 4,
  "A degree": 5,
  "Still deciding": 5,
};

/** A rough starting profile from the single "what draws you in" answer. The 12-question check is more precise. */
export function provisionalProfile(journey: Journey | null): Profile | null {
  const dimension = journey ? INTEREST_DIMENSION[journey.interest] : undefined;
  if (!journey || !dimension) return null;

  const answers = DIMENSION_ORDER.flatMap((name) => (name === dimension ? [4, 4] : [1, 1]));
  return { version: 1, answers, maxZone: MAX_ZONE[journey.preparation] ?? 5 };
}

/** The finished 12-question check if there is one, otherwise a rough profile from the quiz. */
export function bestProfile(journey: Journey | null): { profile: Profile; rough: boolean } | null {
  const full = readProfile();
  if (full) return { profile: full, rough: false };
  const rough = provisionalProfile(journey);
  return rough ? { profile: rough, rough: true } : null;
}

export function zoneText(zone: number): string {
  switch (zone) {
    case 1:
      return "Usually little or no prior experience; most skills are learned on the job.";
    case 2:
      return "Some preparation helps, such as a short course or a little experience.";
    case 3:
      return "Often needs vocational training, a certificate, or related experience.";
    case 4:
      return "Often needs a degree or several years of related experience.";
    case 5:
      return "Usually needs a degree and significant experience or advanced training.";
    default:
      return "Preparation data isn’t available for this role.";
  }
}

export function firstSentence(text: string): string {
  const match = text.match(/^.*?[.!?](\s|$)/);
  return (match ? match[0] : text).trim();
}

export function hoursText(time: string): string {
  switch (time) {
    case "Under two hours":
      return "Under 2 hours a week";
    case "Two to five hours":
      return "2 to 5 hours a week";
    case "More than five hours":
      return "More than 5 hours a week";
    case "It varies":
      return "Varies week to week";
    default:
      return "Not set";
  }
}

/** One check per priority, plus the pay-and-hours questions that apply to any role. */
export function checksFor(priorities: string[]): string[] {
  return priorities.flatMap((p) => (PRIORITY_INFO[p] ? [PRIORITY_INFO[p].check] : []));
}

export function listPriorities(priorities: string[]): string {
  if (priorities.length <= 1) return priorities[0] ?? "";
  return `${priorities.slice(0, -1).join(", ")} and ${priorities[priorities.length - 1]}`;
}

export function formatWage(wage: number | null | undefined): string | null {
  if (typeof wage !== "number" || !Number.isFinite(wage) || wage <= 0) return null;
  return `$${Math.round(wage).toLocaleString("en-US")} a year`;
}