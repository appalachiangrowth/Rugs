"use client";

import { useEffect, useState } from "react";
import { api, errorText } from "@/components/admin/api";
import { DEFAULT_IMAGES } from "@/lib/images";
import type { ImageSlot, SiteImage } from "@/lib/types";

const PICTURES: { slot: ImageSlot; name: string; page: string; tip: string }[] = [
  {
    slot: "homeHero",
    name: "Home",
    page: "/",
    tip: "The gallery’s name is part of the current picture, so a new one should have it too. Best size: 2200 × 950.",
  },
  {
    slot: "storyHero",
    name: "Our Story",
    page: "/our-story",
    tip: "The words “Our Story” are part of the current picture. Best size: 1700 × 950 or larger.",
  },
  {
    slot: "rugsHero",
    name: "Our Rugs",
    page: "/our-rugs",
    tip: "A wide strip. The title sits on the left side. Best size: 2400 × 400.",
  },
  { slot: "jewelryHero", name: "Jewelry", page: "/jewelry", tip: "The title sits on the left side. Best size: 2000 × 1150." },
  {
    slot: "cleaningHero",
    name: "Rug Cleaning & Repair",
    page: "/rug-cleaning-repair",
    tip: "The title sits on the left side, so keep people on the right. Best size: 1700 × 950 or larger.",
  },
  {
    slot: "cleaningHeroPhone",
    name: "Rug Cleaning & Repair, on phones",
    page: "/rug-cleaning-repair",
    tip: "A tall picture: title at the top, buttons at the bottom. Best size: 800 × 1400. Without one, phones use the picture above.",
  },
  {
    slot: "contactHero",
    name: "Contact Us",
    page: "/contact",
    tip: "A wide picture. The title sits on the left side. Best size: 2200 × 540.",
  },
  {
    slot: "contactMap",
    name: "Map picture on Contact Us",
    page: "/contact",
    tip: "If the gallery moves, put a picture of the new map here. Best size: 800 × 530.",
  },
];

export default function Pictures() {
  const [own, setOwn] = useState<Partial<Record<ImageSlot, SiteImage>>>();
  const [busy, setBusy] = useState<ImageSlot | null>(null);
  const [note, setNote] = useState<{ slot: ImageSlot; text: string; bad?: boolean } | null>(null);

  useEffect(() => {
    api<Partial<Record<ImageSlot, SiteImage>>>("/admin/images").then(setOwn, (e) =>
      setNote({ slot: "homeHero", text: errorText(e), bad: true }),
    );
  }, []);

  async function work(slot: ImageSlot, text: string, job: () => Promise<SiteImage | undefined>) {
    setBusy(slot);
    setNote(null);
    try {
      const image = await job();
      setOwn((o) => ({ ...o, [slot]: image }));
      setNote({ slot, text });
    } catch (e) {
      setNote({ slot, text: errorText(e), bad: true });
    }
    setBusy(null);
  }
  function upload(slot: ImageSlot, file?: File) {
    if (!file) return;
    const form = new FormData();
    form.set("photo", file);
    work(slot, "Saved. The website shows it now.", () => api<SiteImage>(`/admin/images/${slot}`, { method: "PUT", form }));
  }
  function reset(slot: ImageSlot) {
    work(slot, "The original picture is back.", async () => {
      await api(`/admin/images/${slot}`, { method: "DELETE" });
      return undefined;
    });
  }

  return (
    <>
      <header className="top">
        <div>
          <h1>Hero pictures</h1>
          <p className="muted">The large pictures at the top of each page.</p>
        </div>
      </header>
      {!own && !note && <p className="loading">Loading…</p>}
      <div className="pictures">
        {own &&
          PICTURES.map(({ slot, name, page, tip }) => {
            const now = own[slot] ?? (slot === "cleaningHeroPhone" && own.cleaningHero) ?? DEFAULT_IMAGES[slot];
            return (
              <section className="panel" key={slot}>
                <a href={page} target="_blank" className="hero">
                  <img src={(now || DEFAULT_IMAGES[slot]).url} alt={`Current picture for ${name}`} loading="lazy" />
                </a>
                <h2>{name}</h2>
                <p className="muted">{tip}</p>
                <div className="row">
                  <label className={"button main" + (busy ? " wait" : "")}>
                    {busy === slot ? "Saving…" : "Change picture"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      disabled={!!busy}
                      onChange={(e) => {
                        upload(slot, e.target.files?.[0]);
                        e.target.value = "";
                      }}
                    />
                  </label>
                  {own[slot] && (
                    <button className="plain" disabled={!!busy} onClick={() => reset(slot)}>
                      Use the original
                    </button>
                  )}
                </div>
                {note?.slot === slot && (
                  <p className={note.bad ? "error" : "good"} role="status">
                    {note.text}
                  </p>
                )}
              </section>
            );
          })}
      </div>
    </>
  );
}
