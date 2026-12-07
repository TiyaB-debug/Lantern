import {
  readProgress,
  writeProgress,
  removeProgress,
} from "./progress-store";
import { questions, validProfile } from "./matching.mjs";
import type { Profile } from "./types";

export const PROFILE_KEY = "lantern-profile-v1";
export const QUICK_DRAFT_KEY = "lantern-quick-draft-v1";

const SAVED_KEY = "lantern-saved-v1";

export function readProfile(): Profile | null {
  try {
    const profile: unknown = JSON.parse(
      readProgress(PROFILE_KEY) || "null",
    );

    return validProfile(profile) ? profile : null;
  } catch {
    return null;
  }
}

export function readSaved(): string[] {
  try {
    const saved: unknown = JSON.parse(
      readProgress(SAVED_KEY) || "[]",
    );

    return Array.isArray(saved)
      ? [...new Set(saved.filter((value): value is string =>
          typeof value === "string",
        ))]
      : [];
  } catch {
    return [];
  }
}

export function saveProfile(profile: Profile) {
  writeProgress(PROFILE_KEY, JSON.stringify(profile));
  removeProgress(QUICK_DRAFT_KEY);
}

export function writeSaved(codes: string[]) {
  writeProgress(SAVED_KEY, JSON.stringify(codes));
}

export type QuickDraft = {
  answers: number[];
  maxZone: number;
  step: number;
};

export function readQuickDraft(): QuickDraft | null {
  try {
    const draft = JSON.parse(
      readProgress(QUICK_DRAFT_KEY) || "null",
    );

    if (
      !draft ||
      !Array.isArray(draft.answers) ||
      draft.answers.length !== questions.length ||
      !draft.answers.every(
        (value: unknown) =>
          typeof value === "number" &&
          Number.isInteger(value) &&
          value >= -1 &&
          value <= 4,
      ) ||
      !Number.isInteger(draft.maxZone) ||
      draft.maxZone < 1 ||
      draft.maxZone > 5 ||
      !Number.isInteger(draft.step) ||
      draft.step < 0 ||
      draft.step > questions.length + 1
    ) {
      return null;
    }

    const firstEmpty = draft.answers.indexOf(-1);

    return {
      answers: draft.answers,
      maxZone: draft.maxZone,
      step:
        firstEmpty >= 0
          ? Math.min(draft.step, firstEmpty)
          : draft.step,
    };
  } catch {
    return null;
  }
}

export function saveQuickDraft(draft: QuickDraft) {
  writeProgress(QUICK_DRAFT_KEY, JSON.stringify(draft));
}