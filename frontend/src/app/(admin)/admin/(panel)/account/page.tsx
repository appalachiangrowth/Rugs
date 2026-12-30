"use client";

import { useEffect, useState } from "react";
import { api, errorText } from "@/components/admin/api";

type Note = { text: string; bad?: boolean } | null;

const Notice = ({ note }: { note: Note }) =>
  note && (
    <p className={note.bad ? "error" : "good"} role="status">
      {note.text}
    </p>
  );

export default function Account() {
  const [email, setEmail] = useState("");
  const [emailNote, setEmailNote] = useState<Note>(null);
  const [passwordNote, setPasswordNote] = useState<Note>(null);

  useEffect(() => {
    api<{ email: string }>("/auth/me").then(
      (u) => setEmail(u.email),
      () => {},
    );
  }, []);

  async function saveEmail(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget,
      f = new FormData(form),
      next = String(f.get("email")).trim();
    if (next.toLowerCase() === email) return setEmailNote({ text: "This is already your email.", bad: true });
    try {
      const u = await api<{ email: string }>("/auth/email", { method: "POST", json: { current: f.get("current"), email: next } });
      form.reset();
      setEmail(u.email);
      window.dispatchEvent(new Event("email-changed"));
      setEmailNote({ text: `Your email is changed. From now on, sign in with ${u.email}. Other devices are signed out.` });
    } catch (x) {
      setEmailNote({ text: errorText(x), bad: true });
    }
  }

  async function savePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget,
      f = new FormData(form);
    if (f.get("next") !== f.get("again")) return setPasswordNote({ text: "The two new passwords are not the same.", bad: true });
    try {
      await api("/auth/password", { method: "POST", json: { current: f.get("current"), next: f.get("next") } });
      form.reset();
      setPasswordNote({ text: "Your password is changed. Other devices are signed out." });
    } catch (x) {
      setPasswordNote({ text: errorText(x), bad: true });
    }
  }

  return (
    <div className="narrow">
      <header className="top">
        <h1>Email &amp; Password</h1>
      </header>
      <form onSubmit={saveEmail} className="panel">
        <h2>Change Email</h2>
        <p className="muted">
          You sign in with <b>{email || "…"}</b>
        </p>
        <Notice note={emailNote} />
        <label className="field">
          New email
          <input name="email" type="email" autoComplete="off" maxLength={200} required />
        </label>
        <label className="field">
          Current password
          <input name="current" type="password" autoComplete="current-password" required />
          <small>To make sure it is you.</small>
        </label>
        <button className="button main">Change Email</button>
      </form>
      <form onSubmit={savePassword} className="panel">
        <h2>Change Password</h2>
        <Notice note={passwordNote} />
        <label className="field">
          Current password
          <input name="current" type="password" autoComplete="current-password" required />
        </label>
        <label className="field">
          New password
          <input name="next" type="password" autoComplete="new-password" minLength={10} required />
          <small>At least 10 characters.</small>
        </label>
        <label className="field">
          New password again
          <input name="again" type="password" autoComplete="new-password" minLength={10} required />
        </label>
        <button className="button main">Change Password</button>
      </form>
    </div>
  );
}
