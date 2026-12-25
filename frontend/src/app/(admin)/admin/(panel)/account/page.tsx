"use client";

import { useState } from "react";
import { api, errorText } from "@/components/admin/api";

export default function Account() {
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget,
      f = new FormData(form);
    if (f.get("next") !== f.get("again")) return setNote({ text: "The two new passwords are not the same.", bad: true });
    try {
      await api("/auth/password", { method: "POST", json: { current: f.get("current"), next: f.get("next") } });
      form.reset();
      setNote({ text: "Your password is changed. Other devices are signed out." });
    } catch (x) {
      setNote({ text: errorText(x), bad: true });
    }
  }

  return (
    <form onSubmit={save} className="narrow">
      <header className="top">
        <h1>Change password</h1>
      </header>
      {note && (
        <p className={note.bad ? "error" : "good"} role="status">
          {note.text}
        </p>
      )}
      <section className="panel">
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
        <button className="button main">Change password</button>
      </section>
    </form>
  );
}
