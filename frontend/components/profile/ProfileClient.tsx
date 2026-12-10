"use client";

import { useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { resizeAvatar } from "@/lib/avatar-resize";
import {
  LIMITS,
  PROFILE_FILES_BUCKET,
  checkAvatarFile,
  checkResumeFile,
  displayFilename,
  initialsFor,
  toProfileRow,
  validateDetails,
  validateLinks,
  type ProfileLink,
  type ProfileRow,
  type SaveProfile,
} from "@/lib/profile";
import Modal from "./Modal";
import SituationCard from "./SituationCard";
import { AccountSecurity, Preferences, SupportAndExit } from "./SettingsSections";
import styles from "./profile.module.css";

type Props = {
  userId: string;
  email: string;
  initial: ProfileRow;
  avatarUrl: string | null;
};

export default function ProfileClient({ userId, email, initial, avatarUrl: firstAvatarUrl }: Props) {
  const supabase = createClient();
  const [profile, setProfile] = useState<ProfileRow>(initial);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(firstAvatarUrl);
  const [dialog, setDialog] = useState<"photo" | "details" | null>(null);
  const closeDialog = () => setDialog(null);

  const save: SaveProfile = async (patch) => {
    const { data, error } = await supabase
      .from("profiles")
      .upsert({ user_id: userId, ...patch }, { onConflict: "user_id" })
      .select()
      .single();

    if (error) return "Your changes couldn’t be saved. Check your connection and try again.";
    setProfile(toProfileRow(userId, data, null));
    return null;
  };

  return (
    <div className={styles.page}>
      <Header
        profile={profile}
        email={email}
        avatarUrl={avatarUrl}
        onPhoto={() => setDialog("photo")}
        onEdit={() => setDialog("details")}
      />
      <Modal open={dialog === "photo"} onClose={closeDialog} title="Profile photo">
        <PhotoEditor
          userId={userId}
          email={email}
          profile={profile}
          avatarUrl={avatarUrl}
          setAvatarUrl={setAvatarUrl}
          save={save}
          onDone={closeDialog}
        />
      </Modal>
      <Modal open={dialog === "details"} onClose={closeDialog} title="Edit profile">
        <DetailsForm profile={profile} save={save} onDone={closeDialog} onCancel={closeDialog} />
      </Modal>
      <SituationCard profile={profile} save={save} />
      <ResumeCard userId={userId} profile={profile} save={save} />
      <LinksCard profile={profile} save={save} />
      <AccountSecurity email={email} />
      <Preferences profile={profile} save={save} />
      <SupportAndExit userId={userId} />
    </div>
  );
}

function Avatar({ name, email, url }: { name: string | null; email: string; url: string | null }) {
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className={styles.avatar} src={url} alt="" width={96} height={96} />;
  }
  return (
    <div className={styles.avatar} aria-hidden="true">
      {initialsFor(name, email)}
    </div>
  );
}

function Header({
  profile,
  email,
  avatarUrl,
  onPhoto,
  onEdit,
}: {
  profile: ProfileRow;
  email: string;
  avatarUrl: string | null;
  onPhoto: () => void;
  onEdit: () => void;
}) {
  const meta = [profile.headline, profile.location].filter(Boolean).join(" · ");

  return (
    <section className={styles.card} aria-labelledby="profile-heading">
      <div className={styles.header}>
        <button type="button" className={styles.avatarBtn} onClick={onPhoto} aria-label="Change profile photo">
          <Avatar name={profile.display_name} email={email} url={avatarUrl} />
          <span className={styles.avatarBadge} aria-hidden="true">Edit</span>
        </button>
        <div className={styles.who}>
          <h1 id="profile-heading">{profile.display_name || "Your profile"}</h1>
          {meta && <p>{meta}</p>}
          <p>{email}</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={onEdit}>
          Edit profile
        </button>
      </div>
      {profile.bio ? (
        <p className={styles.bioText}>{profile.bio}</p>
      ) : (
        <p className={styles.hint}>Add a short bio so Lantern can personalize your experience.</p>
      )}
    </section>
  );
}

function PhotoEditor({
  userId,
  email,
  profile,
  avatarUrl,
  setAvatarUrl,
  save,
  onDone,
}: {
  userId: string;
  email: string;
  onDone: () => void;
  profile: ProfileRow;
  avatarUrl: string | null;
  setAvatarUrl: (url: string | null) => void;
  save: SaveProfile;
}) {
  const supabase = createClient();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function removeOld(path: string | null) {
    if (path) await supabase.storage.from(PROFILE_FILES_BUCKET).remove([path]);
  }

  async function onPick(file: File | undefined) {
    if (!file) return;
    setMessage(null);

    const problem = checkAvatarFile(file);
    if (problem) return setMessage({ ok: false, text: problem });

    setBusy(true);
    try {
      const blob = await resizeAvatar(file);
      const path = `${userId}/avatar-${Date.now()}.jpg`;
      const bucket = supabase.storage.from(PROFILE_FILES_BUCKET);

      const { error: uploadError } = await bucket.upload(path, blob, { contentType: "image/jpeg" });
      if (uploadError) throw uploadError;

      const oldPath = profile.avatar_path;
      const saveError = await save({ avatar_path: path });
      if (saveError) {
        await removeOld(path);
        throw new Error(saveError);
      }
      await removeOld(oldPath);

      const { data } = await bucket.createSignedUrl(path, 3600);
      setAvatarUrl(data?.signedUrl ?? null);
      setMessage({ ok: true, text: "Photo updated." });
    } catch {
      setMessage({ ok: false, text: "That photo couldn’t be used. Try a different one." });
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  async function onRemove() {
    setBusy(true);
    setMessage(null);
    const oldPath = profile.avatar_path;
    const saveError = await save({ avatar_path: null });
    if (saveError) {
      setMessage({ ok: false, text: saveError });
    } else {
      await removeOld(oldPath);
      setAvatarUrl(null);
      setMessage({ ok: true, text: "Photo removed." });
    }
    setBusy(false);
  }

  return (
    <div className={styles.form} style={{ maxWidth: "none" }}>
      <div className={`${styles.avatar} ${styles.avatarLarge}`} style={avatarUrl ? { background: "none" } : undefined}>
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatarUrl} alt="" width={160} height={160} style={{ width: "100%", height: "100%", borderRadius: "50%", objectFit: "cover" }} />
        ) : (
          <span aria-hidden="true">{initialsFor(profile.display_name, email)}</span>
        )}
      </div>
      <p className={styles.hint}>
        Only you can see your photo. It is cropped to a square and resized so it stays sharp at small sizes.
      </p>
      <div className={styles.row}>
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          hidden
          onChange={(event) => onPick(event.target.files?.[0])}
        />
        <button type="button" className="btn btn-primary" disabled={busy} onClick={() => input.current?.click()}>
          {busy ? "Working…" : avatarUrl ? "Choose a new photo" : "Upload photo"}
        </button>
        {profile.avatar_path && (
          <button type="button" className="btn btn-secondary" disabled={busy} onClick={onRemove}>
            Remove photo
          </button>
        )}
        <button type="button" className="btn btn-secondary" disabled={busy} onClick={onDone}>
          Done
        </button>
      </div>
      {message && (
        <p className={message.ok ? styles.ok : styles.err} role={message.ok ? "status" : "alert"}>
          {message.text}
        </p>
      )}
    </div>
  );
}

function DetailsForm({
  profile,
  save,
  onDone,
  onCancel,
}: {
  profile: ProfileRow;
  save: SaveProfile;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState({
    displayName: profile.display_name ?? "",
    age: profile.age?.toString() ?? "",
    headline: profile.headline ?? "",
    location: profile.location ?? "",
    bio: profile.bio ?? "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const set = (key: keyof typeof form) => (value: string) => setForm((old) => ({ ...old, [key]: value }));

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setMessage(null);

    const result = validateDetails(form);
    if (!result.ok) {
      setErrors(result.errors);
      const first = Object.keys(result.errors)[0];
      document.getElementById(`field-${first}`)?.focus();
      return;
    }
    setErrors({});

    setBusy(true);
    const error = await save(result.value);
    setBusy(false);
    if (error) return setMessage({ ok: false, text: error });
    onDone();
  }

  const field = (
    key: keyof typeof form,
    label: string,
    props: React.InputHTMLAttributes<HTMLInputElement> = {},
  ) => (
    <div className={styles.field}>
      <label htmlFor={`field-${key}`}>{label}</label>
      <input
        id={`field-${key}`}
        value={form[key]}
        onChange={(event) => set(key)(event.target.value)}
        aria-invalid={Boolean(errors[key])}
        aria-describedby={errors[key] ? `error-${key}` : undefined}
        {...props}
      />
      {errors[key] && (
        <p className={styles.fieldError} id={`error-${key}`}>
          {errors[key]}
        </p>
      )}
    </div>
  );

  return (
    <>
      <form className={styles.form} style={{ maxWidth: "none" }} onSubmit={onSubmit} noValidate>
        {field("displayName", "Name", { autoComplete: "name", maxLength: 200 })}
        {field("age", "Age (optional)", { inputMode: "numeric", autoComplete: "off", maxLength: 3 })}
        {field("headline", "Role or status (optional)", {
          placeholder: "For example: Teacher exploring data careers",
          maxLength: 300,
        })}
        {field("location", "Location (optional)", { autoComplete: "address-level2", maxLength: 300 })}
        <div className={styles.field}>
          <label htmlFor="field-bio">Short bio (optional)</label>
          <textarea
            id="field-bio"
            value={form.bio}
            onChange={(event) => set("bio")(event.target.value)}
            aria-invalid={Boolean(errors.bio)}
            aria-describedby={errors.bio ? "error-bio" : "hint-bio"}
          />
          <p className={styles.hint} id="hint-bio">
            {form.bio.length}/{LIMITS.bio}
          </p>
          {errors.bio && (
            <p className={styles.fieldError} id="error-bio">
              {errors.bio}
            </p>
          )}
        </div>
        <div className={styles.row}>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? "Saving…" : "Save changes"}
          </button>
          <button type="button" className="btn btn-secondary" disabled={busy} onClick={onCancel}>
            Cancel
          </button>
        </div>
        {message && (
          <p className={message.ok ? styles.ok : styles.err} role={message.ok ? "status" : "alert"}>
            {message.text}
          </p>
        )}
      </form>
    </>
  );
}

export function ResumeCard({ userId, profile, save }: { userId: string; profile: ProfileRow; save: SaveProfile }) {
  const supabase = createClient();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function onPick(file: File | undefined) {
    if (!file) return;
    setMessage(null);

    const check = checkResumeFile(file);
    if (!check.ok) return setMessage({ ok: false, text: check.error });

    setBusy(true);
    try {
      const bucket = supabase.storage.from(PROFILE_FILES_BUCKET);
      const path = `${userId}/resume-${Date.now()}.${check.ext}`;

      const { error: uploadError } = await bucket.upload(path, file, { contentType: check.contentType });
      if (uploadError) throw uploadError;

      const oldPath = profile.resume_path;
      const saveError = await save({ resume_path: path, resume_filename: displayFilename(file.name) });
      if (saveError) {
        await bucket.remove([path]);
        throw new Error(saveError);
      }
      if (oldPath) await bucket.remove([oldPath]);
      setMessage({ ok: true, text: "Resume saved." });
    } catch {
      setMessage({ ok: false, text: "Your resume couldn’t be uploaded. Try again." });
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  async function onDownload() {
    if (!profile.resume_path) return;
    setMessage(null);
    const { data, error } = await supabase.storage
      .from(PROFILE_FILES_BUCKET)
      .createSignedUrl(profile.resume_path, 60, { download: profile.resume_filename ?? true });

    if (error || !data?.signedUrl) return setMessage({ ok: false, text: "The download couldn’t start. Try again." });
    window.location.assign(data.signedUrl);
  }

  async function onRemove() {
    if (!profile.resume_path) return;
    setBusy(true);
    setMessage(null);
    const oldPath = profile.resume_path;
    const saveError = await save({ resume_path: null, resume_filename: null });
    if (saveError) {
      setMessage({ ok: false, text: saveError });
    } else {
      await supabase.storage.from(PROFILE_FILES_BUCKET).remove([oldPath]);
      setMessage({ ok: true, text: "Resume removed." });
    }
    setBusy(false);
  }

  return (
    <section className={styles.card} aria-labelledby="resume-heading">
      <h2 id="resume-heading">Resume</h2>
      <p className={styles.hint}>
        PDF or Word file, up to 5 MB. It is stored privately and only you can open it.
      </p>
      {profile.resume_path && (
        <p>
          Current file: <strong>{profile.resume_filename ?? "resume"}</strong>
        </p>
      )}
      <div className={styles.row}>
        <input
          ref={input}
          type="file"
          accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          hidden
          onChange={(event) => onPick(event.target.files?.[0])}
        />
        <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => input.current?.click()}>
          {busy ? "Working…" : profile.resume_path ? "Replace resume" : "Upload resume"}
        </button>
        {profile.resume_path && (
          <>
            <button type="button" className="btn btn-secondary" disabled={busy} onClick={onDownload}>
              Download
            </button>
            <button type="button" className="btn btn-secondary" disabled={busy} onClick={onRemove}>
              Remove
            </button>
          </>
        )}
      </div>
      {message && (
        <p className={message.ok ? styles.ok : styles.err} role={message.ok ? "status" : "alert"}>
          {message.text}
        </p>
      )}
    </section>
  );
}

function LinksCard({ profile, save }: { profile: ProfileRow; save: SaveProfile }) {
  const [rows, setRows] = useState<ProfileLink[]>(
    profile.links.length ? profile.links : [{ label: "", url: "" }],
  );
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const update = (index: number, key: keyof ProfileLink, value: string) =>
    setRows((old) => old.map((row, i) => (i === index ? { ...row, [key]: value } : row)));

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setMessage(null);

    const result = validateLinks(rows);
    if (!result.ok) return setMessage({ ok: false, text: result.errors.links });

    setBusy(true);
    const error = await save({ links: result.value });
    setBusy(false);

    if (error) return setMessage({ ok: false, text: error });
    setRows(result.value.length ? result.value : [{ label: "", url: "" }]);
    setMessage({ ok: true, text: "Links saved." });
  }

  return (
    <section className={styles.card} aria-labelledby="links-heading">
      <h2 id="links-heading">Links</h2>
      <p className={styles.hint}>Add up to {LIMITS.links}: LinkedIn, a portfolio, or anything else you want to keep handy.</p>
      <form className={styles.form} style={{ maxWidth: "none" }} onSubmit={onSubmit} noValidate>
        {rows.map((row, index) => (
          <div className={styles.linkRow} key={index}>
            <div className={styles.field}>
              <label htmlFor={`link-label-${index}`}>Name</label>
              <input
                id={`link-label-${index}`}
                value={row.label}
                maxLength={100}
                placeholder="LinkedIn"
                onChange={(event) => update(index, "label", event.target.value)}
              />
            </div>
            <div className={styles.field}>
              <label htmlFor={`link-url-${index}`}>Web address</label>
              <input
                id={`link-url-${index}`}
                type="url"
                inputMode="url"
                value={row.url}
                placeholder="https://"
                onChange={(event) => update(index, "url", event.target.value)}
              />
            </div>
            <button
              type="button"
              className="btn btn-secondary"
              aria-label={`Remove link ${index + 1}`}
              onClick={() => setRows((old) => (old.length > 1 ? old.filter((_, i) => i !== index) : [{ label: "", url: "" }]))}
            >
              Remove
            </button>
          </div>
        ))}
        <div className={styles.row}>
          {rows.length < LIMITS.links && (
            <button type="button" className="btn btn-secondary" onClick={() => setRows((old) => [...old, { label: "", url: "" }])}>
              Add a link
            </button>
          )}
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? "Saving…" : "Save links"}
          </button>
        </div>
        {message && (
          <p className={message.ok ? styles.ok : styles.err} role={message.ok ? "status" : "alert"}>
            {message.text}
          </p>
        )}
      </form>
    </section>
  );
}