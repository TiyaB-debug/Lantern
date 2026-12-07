<<<<<<< HEAD
import raw from "../build_occupations.json";
import type { Occupation } from "./supabase/types";
=======
import raw from "../occupations.json";
import type { Occupation } from "./types";
>>>>>>> 0162a576cb56157c510edfa32f710c0abe9aa58e
export const occupations = raw.occupations as Occupation[];
export const catalogMeta = raw.meta;

