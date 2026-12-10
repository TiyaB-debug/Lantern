// "Non-negotiables": things a role must satisfy for this person.
// Some can be checked against our data today (preparation level, pay). Others can't be verified yet,
// so they become questions to confirm for each role instead of silently filtering anything out.

import { readProgress, writeProgress } from "./progress-store";

export const RULES_KEY = "lantern-rules-v1";

export type Rules = {
  noDegree: boolean; // checked: O*NET Job Zone 3 or lower
  minPay: number | null; // checked only where pay data exists
  remote: boolean; // can't be verified yet
  predictableHours: boolean; // can't be verified yet
  nearHome: boolean; // can't be verified yet
};

export const defaultRules: Rules = {
  noDegree: false,
  minPay: null,
  remote: false,
  predictableHours: false,
  nearHome: false,
};

export const MAX_ZONE_WITHOUT_DEGREE = 3;
export const MAX_MIN_PAY = 500000;

export function parseRules(raw: unknown): Rules {
  const r = (raw ?? {}) as Record<string, unknown>;
  const flag = (value: unknown) => value === true;
  const pay =
    typeof r.minPay === "number" && Number.isFinite(r.minPay) && r.minPay > 0 && r.minPay <= MAX_MIN_PAY
      ? Math.round(r.minPay)
      : null;

  return {
    noDegree: flag(r.noDegree),
    minPay: pay,
    remote: flag(r.remote),
    predictableHours: flag(r.predictableHours),
    nearHome: flag(r.nearHome),
  };
}

export function readRules(): Rules {
  try {
    return parseRules(JSON.parse(readProgress(RULES_KEY) ?? "null"));
  } catch {
    return defaultRules;
  }
}

/** Throws if the browser can't save, so the caller can tell the person. */
export function writeRules(rules: Rules) {
  writeProgress(RULES_KEY, JSON.stringify(rules));
}

export function activeRuleCount(rules: Rules): number {
  return [rules.noDegree, rules.minPay !== null, rules.remote, rules.predictableHours, rules.nearHome].filter(Boolean)
    .length;
}

type RoleFacts = { job_zone: number; median_wage: number | null };

export function passesRules(role: RoleFacts, rules: Rules): boolean {
  if (rules.noDegree && role.job_zone > MAX_ZONE_WITHOUT_DEGREE) return false;
  if (rules.minPay !== null && role.median_wage !== null && role.median_wage < rules.minPay) return false;
  return true;
}

/** Splits items into those that satisfy the checkable rules and those that don't. */
export function applyRules<T>(items: T[], facts: (item: T) => RoleFacts, rules: Rules) {
  const kept: T[] = [];
  let hidden = 0;
  for (const item of items) {
    if (passesRules(facts(item), rules)) kept.push(item);
    else hidden += 1;
  }
  return { kept, hidden };
}

/** Rules we can't check yet, phrased as questions to confirm for a specific role. */
export function confirmQuestions(rules: Rules): string[] {
  const out: string[] = [];
  if (rules.remote) out.push("Can most of this work be done remotely or hybrid?");
  if (rules.predictableHours) out.push("Are hours predictable, without regular nights or weekends?");
  if (rules.nearHome) out.push("Are these jobs available close to where you live?");
  return out;
}

/** True when a pay rule is set but this role has no pay data, so we couldn't check it. */
export function payUnchecked(role: RoleFacts, rules: Rules): boolean {
  return rules.minPay !== null && role.median_wage === null;
}