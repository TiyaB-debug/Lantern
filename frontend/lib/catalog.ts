import raw from "../build_occupations.json";
import type { Occupation } from "./types";
export const occupations = raw.occupations as Occupation[];
export const catalogMeta = raw.meta;

