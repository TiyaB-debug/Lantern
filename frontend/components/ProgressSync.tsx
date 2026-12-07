"use client";

import {
  Fragment,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  type AccountProgress,
  progressLabel,
} from "@/lib/progress-keys";
import {
  PROGRESS_CHANGED,
  setProgressOwner,
  pendingProgress,
  receiveProgress,
  acknowledgeProgress,
  guestProgress,
  importGuestProgress,
  cachedProgress,
  resolveProgressConflict,
} from "@/lib/progress-store";
import styles from "./progress.module.css";

type User = {
  id: string;
  email?: string;
};

type Conflict = {
  key: string;
  remote: AccountProgress;
};

type SyncStatus =
  | "guest"
  | "loading"
  | "saving"
  | "saved"
  | "error"
  | "conflict";

export default function ProgressSync({
  children,
}: {
  children: ReactNode;
}) {
  const path = usePathname();
  const [user, setUser] = useState<User | null>();
  const [status, setStatus] = useState<SyncStatus>("loading");
  const [message, setMessage] = useState("");
  const [offerImport, setOfferImport] = useState(false);
  const [conflicts, setConflicts] = useState<Conflict[]>([]);
  const [viewVersion, setViewVersion] = useState(0);

  const reload = useRef<() => void>(() => {});
  const save = useRef<() => void>(() => {});
  const account = useRef<User | null>(null);

  useEffect(() => {
    let mounted = true;
    let generation = 0;
    let busyGeneration: number | null = null;
    let timer: ReturnType<typeof setTimeout>;
    let loadController: AbortController | undefined;
    let saveController: AbortController | undefined;

    async function flush() {
      if (
        !mounted ||
        !account.current ||
        busyGeneration === generation
      ) {
        return;
      }

      const userId = account.current.id;
      const requestGeneration = generation;
      busyGeneration = requestGeneration;

      const controller = new AbortController();
      saveController = controller;

      const timeout = setTimeout(() => controller.abort(), 15000);

      try {
        const pending = pendingProgress();

        if (!pending.length) {
          setStatus("saved");
          return;
        }

        setStatus("saving");
        const blocked: Conflict[] = [];

        for (const item of pending) {
          if (!mounted || generation !== requestGeneration) return;

          const response = await fetch("/api/progress", {
            method: "POST",
            credentials: "same-origin",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              ...item,
              accountId: userId,
            }),
            signal: controller.signal,
          });

          const result = await response.json();

          if (!mounted || generation !== requestGeneration) return;

          if (response.status === 409 && result.current) {
            const current = cachedProgress(item.key);

            if (current && current.value === result.current.value) {
              acknowledgeProgress(current, result.current);
            } else {
              blocked.push({
                key: item.key,
                remote: result.current,
              });
            }
          } else if (!response.ok) {
            throw new Error(
              result.message ||
                "Account saving failed. Your changes stay on this device.",
            );
          } else {
            acknowledgeProgress(item, result.saved);
          }
        }

        setConflicts(blocked);

        if (blocked.length) {
          setStatus("conflict");
        } else if (pendingProgress().length) {
          timer = setTimeout(flush, 250);
        } else {
          setStatus("saved");
        }
      } catch (error) {
        if (!mounted || generation !== requestGeneration) return;

        setMessage(
          error instanceof Error
            ? error.message
            : "Account saving failed. Retry when connected.",
        );

        setStatus("error");
      } finally {
        clearTimeout(timeout);

        if (busyGeneration === requestGeneration) {
          busyGeneration = null;
        }
      }
    }

    async function load(expectedUser?: string | null) {
      const requestGeneration = ++generation;

      setConflicts([]);
      loadController?.abort();
      saveController?.abort();

      const controller = new AbortController();
      loadController = controller;

      const timeout = setTimeout(() => controller.abort(), 15000);

      try {
        const response = await fetch("/api/progress", {
          cache: "no-store",
          signal: controller.signal,
        });

        const result = await response.json();

        if (!mounted || generation !== requestGeneration) return;

        if (response.status === 401) {
          if (expectedUser) {
            throw new Error(
              "Your account session changed. Try signing in again.",
            );
          }

          account.current = null;
          setProgressOwner(null);
          setUser(null);
          setConflicts([]);
          setOfferImport(false);
          setStatus("guest");
          return;
        }

        if (
          !result.user ||
          (expectedUser !== undefined &&
            result.user.id !== expectedUser)
        ) {
          throw new Error(
            result.message ||
              "Your account session could not be loaded.",
          );
        }

        account.current = result.user;
        setProgressOwner(result.user.id);

        if (Array.isArray(result.rows)) {
          receiveProgress(result.rows);
        }

        setUser(result.user);
        setViewVersion((version) => version + 1);
        setOfferImport(guestProgress().length > 0);

        if (!response.ok) {
          throw new Error(result.message);
        }

        setStatus(pendingProgress().length ? "saving" : "saved");
        timer = setTimeout(flush, 0);
      } catch (error) {
        if (!mounted || generation !== requestGeneration) return;

        setMessage(
          error instanceof Error
            ? error.message
            : "Progress couldn’t load. Try again.",
        );

        setStatus("error");
      } finally {
        clearTimeout(timeout);
      }
    }

    function queue() {
      clearTimeout(timer);

      if (!account.current) return;

      setStatus("saving");
      timer = setTimeout(flush, 250);
    }

    function authChanged(userId: string | null) {
      if (userId === (account.current?.id ?? null)) return;

      generation++;
      loadController?.abort();
      saveController?.abort();

      setUser(undefined);
      setStatus("loading");
      clearTimeout(timer);

      // Finish the auth callback before making another Supabase request.
      timer = setTimeout(() => load(userId), 0);
    }

    reload.current = () => {
      void load();
    };

    save.current = () => {
      void flush();
    };

    const client = createClient();

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") {
        authChanged(session?.user.id ?? null);
      }
    });

    void load();

    window.addEventListener(PROGRESS_CHANGED, queue);
    window.addEventListener("online", queue);
    window.addEventListener("focus", queue);
    window.addEventListener("storage", queue);

    return () => {
      mounted = false;
      generation++;

      clearTimeout(timer);
      loadController?.abort();
      saveController?.abort();
      subscription.unsubscribe();

      window.removeEventListener(PROGRESS_CHANGED, queue);
      window.removeEventListener("online", queue);
      window.removeEventListener("focus", queue);
      window.removeEventListener("storage", queue);
    };
  }, []);

  const bringProgress = useCallback(() => {
    try {
      importGuestProgress();
      setOfferImport(false);
      setViewVersion((version) => version + 1);
      save.current();
    } catch {
      setStatus("error");
      setMessage(
        "Some browser progress couldn’t be copied. It is still available here. Retry after enabling site storage.",
      );
    }
  }, []);

  function resolve(conflict: Conflict, useLocal: boolean) {
    try {
      resolveProgressConflict(
        conflict.key,
        conflict.remote,
        useLocal,
      );

      setConflicts((items) =>
        items.filter((item) => item.key !== conflict.key),
      );

      setViewVersion((version) => version + 1);
      save.current();
    } catch {
      setMessage(
        "The local copy couldn’t be updated. Enable site storage and try again.",
      );
      setStatus("error");
    }
  }

  if (user === undefined) {
    return (
      <main className="workspace narrow">
        <h1>Opening Lantern</h1>

        <p role="status">
          {status === "error"
            ? message
            : "Checking your saved progress…"}
        </p>

        {status === "error" && (
          <div className="actions">
            <button
              className="btn btn-primary"
              onClick={() => reload.current()}
            >
              Retry
            </button>

            <button
              className="btn btn-secondary"
              onClick={() => {
                account.current = null;
                setProgressOwner(null);
                setUser(null);
                setStatus("guest");
              }}
            >
              Continue as guest
            </button>
          </div>
        )}
      </main>
    );
  }

  return (
    <>
      {user && (
        <section
          className={styles.bar}
          aria-label="Account progress"
        >
          <p role="status">
            {status === "saving"
              ? "Saving to your account…"
              : status === "saved"
                ? "Progress saved to your account"
                : status === "conflict"
                  ? "Choose which copy of your progress to keep."
                  : message}
          </p>

          {status === "error" && (
            <button onClick={() => reload.current()}>
              Retry account saving
            </button>
          )}

          {offerImport && (
            <div className={styles.import}>
              <p>
                Bring your guest progress into{" "}
                {user.email || "this account"}? For matching
                items, this browser’s work will replace the
                account copy.
              </p>

              <button onClick={bringProgress}>
                Bring browser progress
              </button>

              <button onClick={() => setOfferImport(false)}>
                Keep account progress
              </button>
            </div>
          )}

          {conflicts.map((conflict) => (
            <div
              className={styles.import}
              key={conflict.key}
            >
              <p>
                {progressLabel(conflict.key)} changed on
                another device.
              </p>

              <button onClick={() => resolve(conflict, false)}>
                Keep account copy
              </button>

              <button onClick={() => resolve(conflict, true)}>
                Use this browser’s copy
              </button>
            </div>
          ))}
        </section>
      )}

      <Fragment
        key={(user?.id ?? "guest") + ":" + viewVersion}
      >
        {children}
      </Fragment>

      {!user &&
        ["/results", "/assessment", "/saved", "/transition"].some(
          (route) => path.startsWith(route),
        ) && (
          <aside className={styles.guest}>
            Work stays in this browser.{" "}
            <Link href="/sign-up">Create an account</Link>{" "}
            or <Link href="/sign-in">sign in</Link> to bring
            it into your account.
          </aside>
        )}
    </>
  );
}