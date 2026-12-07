import raw from "../occupations.json";
import type { Occupation } from "./types";
export const occupations = raw.occupations as Occupation[];
export const catalogMeta = raw.meta;

