"use client";

import { useEffect, useState } from "react";
import { api, errorText } from "@/components/admin/api";
import type { Settings } from "@/lib/types";

type Field = [keyof Settings, string, string, boolean?];
const GROUPS: [string, Field[]][] = [
  [
    "Phone and hours",
    [
      ["phone", "Phone number", "Every phone link and “Call” button on the website uses it."],
      ["hours", "Opening hours", "Shown on the home, contact and cleaning pages."],
    ],
  ],
  [
    "Address",
    [
      ["addressLine1", "Street address", "First line, for example 2214 Unit 1, 2 & 3 Electric Rd"],
      ["addressLine2", "City, state and ZIP", "Second line, for example Roanoke, VA 24018"],
      ["streetShort", "Short street name", "Used in small spaces, for example Electric Rd"],
      ["city", "City", ""],
      ["state", "State", "Written out, for example Virginia"],
      ["mapsQuery", "Address for Google Maps", "What the “Get directions” buttons search for. Leave the unit numbers out."],
    ],
  ],
  [
    "Social media",
    [
      ["facebookUrl", "Facebook page", "Full link, starting with https://", true],
      ["instagramUrl", "Instagram page", "Full link, starting with https://", true],
    ],
  ],
];

export default function ContactDetails() {
  const [s, setS] = useState<Settings>();
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<Settings>("/admin/settings").then(setS, (e) => setNote({ text: errorText(e), bad: true }));
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNote(null);
    try {
      setS(await api<Settings>("/admin/settings", { method: "PUT", json: s }));
      setNote({ text: "Saved. The website shows the new details now." });
    } catch (x) {
      setNote({ text: errorText(x), bad: true });
    }
    setBusy(false);
  }

  return (
    <form onSubmit={save}>
      <header className="top">
        <div>
          <h1>Contact details</h1>
          <p className="muted">Change them here once and they change everywhere on the website.</p>
        </div>
        <button className="button main" disabled={busy || !s}>
          {busy ? "Saving…" : "Save"}
        </button>
      </header>
      {note && (
        <p className={note.bad ? "error" : "good"} role="status">
          {note.text}
        </p>
      )}
      {s &&
        GROUPS.map(([title, fields]) => (
          <section className="panel" key={title}>
            <h2>{title}</h2>
            <div className="grid">
              {fields.map(([key, label, tip, optional]) => (
                <label className="field" key={key}>
                  {label}
                  <input
                    value={s[key]}
                    required={!optional}
                    type={optional ? "url" : "text"}
                    onChange={(e) => setS({ ...s, [key]: e.target.value })}
                  />
                  {tip && <small>{tip}</small>}
                </label>
              ))}
            </div>
          </section>
        ))}
    </form>
  );
}
