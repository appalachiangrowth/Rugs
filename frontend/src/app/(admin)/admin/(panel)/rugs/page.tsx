"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, errorText } from "@/components/admin/api";
import type { AdminRug } from "@/lib/types";

export default function Rugs() {
  const [rugs, setRugs] = useState<AdminRug[]>();
  const [q, setQ] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const load = () => api<AdminRug[]>("/admin/rugs").then(setRugs, (e) => setError(errorText(e)));
  useEffect(() => {
    load();
    if (sessionStorage.getItem("saved")) {
      setSaved(true);
      sessionStorage.removeItem("saved");
      const t = setTimeout(() => setSaved(false), 5000);
      return () => clearTimeout(t);
    }
  }, []);

  /* show the change at once; if saving fails, go back to what the server has */
  async function change(next: AdminRug[], work: Promise<unknown>) {
    setRugs(next);
    setError("");
    try {
      await work;
    } catch (e) {
      setError(errorText(e));
      load();
    }
  }
  const flag = (r: AdminRug, json: Partial<AdminRug>) =>
    change(
      rugs!.map((x) => (x.id === r.id ? { ...x, ...json } : x)),
      api(`/admin/rugs/${r.id}`, { method: "PATCH", json }),
    );

  function move(r: AdminRug, by: number) {
    const next = [...rugs!],
      i = next.indexOf(r);
    [next[i], next[i + by]] = [next[i + by], next[i]];
    change(next, api("/admin/rugs/order", { method: "PUT", json: { ids: next.map((x) => x.id) } }));
  }

  function remove(r: AdminRug) {
    if (!confirm(`Delete “${r.name}” and its photo? This can’t be undone. To hide it instead, uncheck “On website”.`)) return;
    change(
      rugs!.filter((x) => x.id !== r.id),
      api(`/admin/rugs/${r.id}`, { method: "DELETE" }),
    );
  }

  const found = rugs?.filter((r) =>
    `${r.name} ${r.collection} ${r.origin} ${r.material} ${r.availability}`.toLowerCase().includes(q.toLowerCase().trim()),
  );
  return (
    <>
      <header className="top">
        <div>
          <h1>Rugs</h1>
          <p className="muted">
            {rugs ? `${rugs.filter((r) => r.published).length} of ${rugs.length} are on the website.` : "Loading…"}
          </p>
        </div>
        <Link className="button main" href="/admin/rugs/new">
          Add a rug
        </Link>
      </header>
      {saved && (
        <p className="good" role="status">
          Saved. The website shows it now.
        </p>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <input
        className="search"
        type="search"
        placeholder="Search by name, collection, origin…"
        aria-label="Search rugs"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <ul className="rugs">
        {found?.map((r) => {
          const i = rugs!.indexOf(r);
          return (
            <li key={r.id} className={r.published ? "" : "off"}>
              <Link className="pic" href={`/admin/rugs/${r.id}`} aria-label={`Edit ${r.name}`}>
                <img src={r.imageUrl} alt="" loading="lazy" />
              </Link>
              <div className="what">
                <Link href={`/admin/rugs/${r.id}`}>{r.name}</Link>
                <span>
                  {r.widthFt} × {r.lengthFt} ft · {r.collection} · {r.availability}
                </span>
                {r.samplePicture && <em>Sample picture</em>}
              </div>
              <label className="check">
                <input type="checkbox" checked={r.published} onChange={(e) => flag(r, { published: e.target.checked })} />
                On website
              </label>
              <label className="check">
                <input type="checkbox" checked={r.featured} onChange={(e) => flag(r, { featured: e.target.checked })} />
                Home page
              </label>
              <div className="tools">
                <button className="plain" disabled={!!q || i === 0} onClick={() => move(r, -1)} aria-label={`Move ${r.name} up`}>
                  ↑
                </button>
                <button
                  className="plain"
                  disabled={!!q || i === rugs!.length - 1}
                  onClick={() => move(r, 1)}
                  aria-label={`Move ${r.name} down`}
                >
                  ↓
                </button>
                <Link className="button" href={`/admin/rugs/${r.id}`}>
                  Edit
                </Link>
                <button className="plain red" onClick={() => remove(r)}>
                  Delete
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      {found?.length === 0 && (
        <p className="muted">{q ? "No rugs match your search." : "There are no rugs yet. Add the first one."}</p>
      )}
    </>
  );
}
