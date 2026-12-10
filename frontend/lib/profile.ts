// Shared profile types and validation. No React and no Supabase here, so it is easy to test.

export const PROFILE_FILES_BUCKET = "profile-files";

export const MAX_FILE_BYTES = 5 * 1024 * 1024; // matches the storage bucket limit
export const MAX_AVATAR_SOURCE_BYTES = 15 * 1024 * 1024; // photos are shrunk before upload

export const LIMITS = {
  displayName: 80,
  headline: 120,
  location: 80,
  bio: 500,
  links: 5,
  linkLabel: 40,
  linkUrl: 300,
  minAge: 18,
  maxAge: 120,
} as const;

export type ProfileLink = { label: string; url: string };

export type ProfileRow = {
  user_id: string;
  display_name: string | null;
  age: number | null;
  headline: string | null;
  location: string | null;
  bio: string | null;
  links: ProfileLink[];
  avatar_path: string | null;
  resume_path: string | null;
  resume_filename: string | null;
  starting_point: string | null;
  weekly_time: string | null;
  work_setting: string | null;
  visibility: "private" | "shared";
  notify_product: boolean;
  notify_reminders: boolean;
};

export type ProfilePatch = Partial<Omit<ProfileRow, "user_id">>;

/** Saves part of the profile. Returns an error message, or null when it worked. */
export type SaveProfile = (patch: ProfilePatch) => Promise<string | null>;

export type ProfileDetailsInput = {
  displayName: string;
  age: string;
  headline: string;
  location: string;
  bio: string;
};

export type ProfileDetails = {
  display_name: string;
  age: number | null;
  headline: string | null;
  location: string | null;
  bio: string | null;
};

export type Validation<T> =
  | { ok: true; value: T }
  | { ok: false; errors: Record<string, string> };

// Control characters other than newline and tab.
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

function singleLine(value: string) {
  return value.replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim();
}

function multiLine(value: string) {
  return value
    .replace(/\r\n?/g, "\n")
    .replace(CONTROL, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function validateDetails(input: ProfileDetailsInput): Validation<ProfileDetails> {
  const errors: Record<string, string> = {};

  const displayName = singleLine(input.displayName);
  const headline = singleLine(input.headline);
  const location = singleLine(input.location);
  const bio = multiLine(input.bio);
  const ageText = input.age.trim();

  if (!displayName) {
    errors.displayName = "Enter your name.";
  } else if (displayName.length > LIMITS.displayName) {
    errors.displayName = `Use ${LIMITS.displayName} characters or fewer for your name.`;
  }

  let age: number | null = null;
  if (ageText) {
    if (!/^\d{1,3}$/.test(ageText)) {
      errors.age = "Enter your age as a whole number.";
    } else {
      age = Number(ageText);
      if (age < LIMITS.minAge || age > LIMITS.maxAge) {
        errors.age = `Enter an age between ${LIMITS.minAge} and ${LIMITS.maxAge}. Lantern is built for adults.`;
      }
    }
  }

  if (headline.length > LIMITS.headline) {
    errors.headline = `Use ${LIMITS.headline} characters or fewer.`;
  }
  if (location.length > LIMITS.location) {
    errors.location = `Use ${LIMITS.location} characters or fewer.`;
  }
  if (bio.length > LIMITS.bio) {
    errors.bio = `Use ${LIMITS.bio} characters or fewer. You have ${bio.length}.`;
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      display_name: displayName,
      age,
      headline: headline || null,
      location: location || null,
      bio: bio || null,
    },
  };
}

/** Returns a clean http(s) address, or null if it can't be used as a link. */
export function normalizeUrl(raw: string): string | null {
  const text = raw.trim();
  if (!text || /\s/.test(text)) return null;

  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`;

  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    return null;
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.username || url.password) return null;
  if (!url.hostname.includes(".")) return null;

  const clean = url.toString();
  return clean.length <= LIMITS.linkUrl ? clean : null;
}

export function validateLinks(rows: ProfileLink[]): Validation<ProfileLink[]> {
  const filled = rows.filter((row) => row.label.trim() || row.url.trim());

  if (filled.length > LIMITS.links) {
    return { ok: false, errors: { links: `Add up to ${LIMITS.links} links.` } };
  }

  const clean: ProfileLink[] = [];

  for (let index = 0; index < filled.length; index += 1) {
    const row = filled[index];
    const url = normalizeUrl(row.url);

    if (!url) {
      return {
        ok: false,
        errors: {
          links: `Link ${index + 1}: enter a full web address, like https://example.com.`,
        },
      };
    }

    const label = singleLine(row.label);
    if (label.length > LIMITS.linkLabel) {
      return {
        ok: false,
        errors: {
          links: `Link ${index + 1}: use ${LIMITS.linkLabel} characters or fewer for the name.`,
        },
      };
    }

    clean.push({ label: label || new URL(url).hostname.replace(/^www\./, ""), url });
  }

  return { ok: true, value: clean };
}

const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"];

/** Returns an error message, or null if the photo can be used. */
export function checkAvatarFile(file: { type: string; size: number }): string | null {
  if (!AVATAR_TYPES.includes(file.type)) {
    return "Choose a JPG, PNG, or WebP photo.";
  }
  if (file.size <= 0) return "That file is empty.";
  if (file.size > MAX_AVATAR_SOURCE_BYTES) {
    return "That photo is too large. Choose one under 15 MB.";
  }
  return null;
}

const RESUME_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

export type ResumeCheck =
  | { ok: true; contentType: string; ext: string }
  | { ok: false; error: string };

/** The type comes from the file extension, not the browser's guess, so it always matches the bucket rules. */
export function checkResumeFile(file: { name: string; size: number }): ResumeCheck {
  const ext = file.name.includes(".")
    ? file.name.split(".").pop()!.toLowerCase()
    : "";

  const contentType = RESUME_TYPES[ext];
  if (!contentType) {
    return { ok: false, error: "Choose a PDF or Word file (.pdf, .doc, or .docx)." };
  }
  if (file.size <= 0) return { ok: false, error: "That file is empty." };
  if (file.size > MAX_FILE_BYTES) {
    return { ok: false, error: "That file is too large. Choose one under 5 MB." };
  }
  return { ok: true, contentType, ext };
}

/** A file name that is safe to show on screen. */
export function displayFilename(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "";
  return singleLine(base).slice(0, 120) || "resume";
}

export function initialsFor(name: string | null | undefined, email: string): string {
  const source = (name ?? "").trim();
  if (source) {
    const parts = source.split(/\s+/).filter(Boolean);
    const first = parts[0]?.[0] ?? "";
    const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
    return (first + last).toUpperCase();
  }
  return (email.trim()[0] ?? "?").toUpperCase();
}

/** Turns whatever the database returned into a complete, safe profile object. */
export function toProfileRow(
  userId: string,
  row: Partial<ProfileRow> | null | undefined,
  fallbackName: string | null,
): ProfileRow {
  const links = Array.isArray(row?.links)
    ? row.links
        .filter(
          (link): link is ProfileLink =>
            typeof link?.label === "string" && typeof link?.url === "string",
        )
        .slice(0, LIMITS.links)
    : [];

  return {
    user_id: userId,
    display_name: row?.display_name ?? fallbackName,
    age: typeof row?.age === "number" ? row.age : null,
    headline: row?.headline ?? null,
    location: row?.location ?? null,
    bio: row?.bio ?? null,
    links,
    avatar_path: row?.avatar_path ?? null,
    resume_path: row?.resume_path ?? null,
    resume_filename: row?.resume_filename ?? null,
    starting_point: row?.starting_point ?? null,
    weekly_time: row?.weekly_time ?? null,
    work_setting: row?.work_setting ?? null,
    visibility: row?.visibility === "shared" ? "shared" : "private",
    notify_product: row?.notify_product === true,
    notify_reminders: row?.notify_reminders === true,
  };
}

export const PASSWORD_RULE = "Use at least 8 characters, including a letter and a number.";

export function isStrongPassword(password: string): boolean {
  return password.length >= 8 && /[a-zA-Z]/.test(password) && /[0-9]/.test(password);
}

export function isEmailLike(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}