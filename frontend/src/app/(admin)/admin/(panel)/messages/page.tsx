"use client";

import { useEffect, useState } from "react";
import { api, errorText } from "@/components/admin/api";
import type { Message } from "@/components/admin/types";

const KINDS = { all: "All", pickup: "Pick‑up requests", contact: "Messages", jewelry: "Jewelry sign‑ups" };
const day = (d: string) =>
  new Date(d + "T12:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
const when = (d: string) =>
  new Date(d).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

export default function Messages() {
  const [list, setList] = useState<Message[]>();
  const [kind, setKind] = useState<keyof typeof KINDS>("all");
  const [error, setError] = useState("");

  const load = () => api<Message[]>("/admin/messages").then(setList, (e) => setError(errorText(e)));
  useEffect(() => {
    load();
  }, []);

  async function change(next: Message[], work: Promise<unknown>) {
    setList(next);
    try {
      await work;
      window.dispatchEvent(new Event("messages-changed"));
    } catch (e) {
      setError(errorText(e));
      load();
    }
  }

  const shown = list?.filter((m) => kind === "all" || m.type === kind);
  return (
    <>
      <header className="top">
        <div>
          <h1>Messages</h1>
          <p className="muted">Everything sent through the website’s forms.</p>
        </div>
      </header>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="tabs">
        {(Object.keys(KINDS) as (keyof typeof KINDS)[]).map((k) => (
          <button key={k} className={k === kind ? "on" : ""} onClick={() => setKind(k)}>
            {KINDS[k]}
          </button>
        ))}
      </div>
      {shown?.length === 0 && <p className="muted">Nothing here yet.</p>}
      {shown?.map((m) => (
        <article className={"panel message" + (m.done ? " done" : "")} key={m.id}>
          <header>
            <h2>{m.name || m.email}</h2>
            <span className="tag">{{ pickup: "Pick‑up", contact: "Message", jewelry: "Jewelry sign‑up" }[m.type]}</span>
            <time dateTime={m.createdAt}>{when(m.createdAt)}</time>
          </header>
          <dl>
            {m.preferredDate && (
              <>
                <dt>Day</dt>
                <dd>
                  {day(m.preferredDate)}
                  {m.preferredTime ? `, ${m.preferredTime}` : ""}
                </dd>
              </>
            )}
            {m.service && (
              <>
                <dt>Service</dt>
                <dd>{m.service}</dd>
              </>
            )}
            {m.address && (
              <>
                <dt>Address</dt>
                <dd>{m.address}</dd>
              </>
            )}
            {m.phone && (
              <>
                <dt>Phone</dt>
                <dd>
                  <a href={`tel:${m.phone.replace(/[^\d+]/g, "")}`}>{m.phone}</a>
                </dd>
              </>
            )}
            {m.email && (
              <>
                <dt>Email</dt>
                <dd>
                  <a href={`mailto:${m.email}`}>{m.email}</a>
                </dd>
              </>
            )}
          </dl>
          {m.message && <p className="text">{m.message}</p>}
          <div className="row">
            <button
              className="button"
              onClick={() =>
                change(
                  list!.map((x) => (x.id === m.id ? { ...x, done: !m.done } : x)),
                  api(`/admin/messages/${m.id}`, { method: "PATCH", json: { done: !m.done } }),
                )
              }
            >
              {m.done ? "Mark as not done" : "Mark as done"}
            </button>
            <button
              className="plain red"
              onClick={() =>
                confirm("Delete this message? This can’t be undone.") &&
                change(
                  list!.filter((x) => x.id !== m.id),
                  api(`/admin/messages/${m.id}`, { method: "DELETE" }),
                )
              }
            >
              Delete
            </button>
          </div>
        </article>
      ))}
    </>
  );
}
