import { isProgressKey, type AccountProgress } from "./progress-keys";

export const PROGRESS_CHANGED = "lantern-progress-changed";

type CacheEntry = AccountProgress & {
  dirty: boolean;
  mutation: string;
  writer: string;
};

let owner: string | null = null;
const observedVersions = new Map<string, number>();
const writer = crypto.randomUUID();

export function setProgressOwner(userId: string | null) {
  owner = userId;
  observedVersions.clear();
}

export function hasAccountProgress() {
  return owner !== null;
}

function prefix() {
  return `lantern-account:${owner}:`;
}

function cacheKey(key: string) {
  return prefix() + key;
}

export function cachedProgress(key: string): CacheEntry | null {
  const raw = localStorage.getItem(cacheKey(key));
  if (!raw) return null;

  const entry = JSON.parse(raw);

  if (
    !entry ||
    entry.key !== key ||
    !Number.isSafeInteger(entry.version) ||
    entry.version < 0 ||
    (entry.value !== null && typeof entry.value !== "string") ||
    typeof entry.dirty !== "boolean" ||
    typeof entry.mutation !== "string" ||
    typeof entry.writer !== "string"
  ) {
    throw new Error("The local account copy could not be read.");
  }

  return entry;
}

function writeCache(entry: CacheEntry) {
  localStorage.setItem(cacheKey(entry.key), JSON.stringify(entry));
}

export function readProgress(key: string): string | null {
  if (!owner) return localStorage.getItem(key);

  const current = cachedProgress(key);
  observedVersions.set(key, current?.version ?? 0);

  return current?.value ?? null;
}

export function writeProgress(key: string, value: string | null) {
  if (!isProgressKey(key)) {
    throw new Error("Unknown progress item");
  }

  if (owner) {
    writeCache({
      key,
      value,
      version: observedVersions.get(key) ?? cachedProgress(key)?.version ?? 0,
      dirty: true,
      mutation: crypto.randomUUID(),
      writer,
    });
  } else if (value === null) {
    localStorage.removeItem(key);
  } else {
    localStorage.setItem(key, value);
  }

  window.dispatchEvent(new Event(PROGRESS_CHANGED));
}

export function removeProgress(key: string) {
  writeProgress(key, null);
}

export function pendingProgress(): CacheEntry[] {
  return Object.keys(localStorage)
    .filter(
      (key) =>
        key.startsWith(prefix()) &&
        isProgressKey(key.slice(prefix().length)),
    )
    .map((key) => cachedProgress(key.slice(prefix().length)))
    .filter((entry): entry is CacheEntry => Boolean(entry?.dirty));
}

export function receiveProgress(rows: AccountProgress[]) {
  for (const row of rows) {
    const current = cachedProgress(row.key);

    if (!current || (!current.dirty && row.version >= current.version)) {
      writeCache({
        ...row,
        dirty: false,
        mutation: crypto.randomUUID(),
        writer: "remote",
      });
    }
  }
}

export function acknowledgeProgress(
  sent: CacheEntry,
  saved: AccountProgress,
) {
  const current = cachedProgress(sent.key);

  if (!current || current.version > saved.version) return;

  if (current.mutation === sent.mutation) {
    writeCache({
      ...saved,
      dirty: false,
      mutation: current.mutation,
      writer: current.writer,
    });

    observedVersions.set(sent.key, saved.version);
  } else if (current.dirty && current.writer === sent.writer) {
    // Preserve an edit made while the previous save was in flight.
    writeCache({ ...current, version: saved.version });
    observedVersions.set(sent.key, saved.version);
  }
}

export function resolveProgressConflict(
  key: string,
  remote: AccountProgress,
  useLocal: boolean,
) {
  observedVersions.set(key, remote.version);
  const current = cachedProgress(key);

  if (useLocal && current) {
    writeCache({
      ...current,
      version: remote.version,
      dirty: true,
      mutation: crypto.randomUUID(),
      writer,
    });
  } else {
    writeCache({
      ...remote,
      dirty: false,
      mutation: crypto.randomUUID(),
      writer: "remote",
    });
  }

  window.dispatchEvent(new Event(PROGRESS_CHANGED));
}

export function guestProgress(): AccountProgress[] {
  return Object.keys(localStorage)
    .filter(isProgressKey)
    .flatMap((key) => {
      const value = localStorage.getItem(key);

      return value === null ? [] : [{ key, value, version: 0 }];
    });
}

export function importGuestProgress() {
  const items = guestProgress();

  for (const item of items) {
    writeProgress(item.key, item.value);
  }

  // Clear guest data only after every account copy has been stored locally.
  for (const item of items) {
    localStorage.removeItem(item.key);
  }

  window.dispatchEvent(new Event(PROGRESS_CHANGED));
}