"use client";

import { useRef, useState } from "react";
import { TAGS, type Tag } from "@/lib/rugSurface";
import type { Point } from "@/lib/types";

export type Shot = {
  key: string;
  /** 0 while it is still uploading */
  id: number;
  url: string;
  thumbUrl: string;
  tag: Tag;
  caption: string;
  isCover: boolean;
  /** how much of the rug the photo shows from side to side, as typed, in the unit of the form */
  span: string;
  /** the four corners of the rug, only when marked by hand */
  corners: Point[] | null;
  /** how well the photo shows the whole rug; 0 = no rug found in it. Empty = not looked at yet */
  seen?: number;
  /** how many times longer than wide the rug looks; whole: both ends are in the photo */
  shape?: { long: number; whole: boolean };
  /** chosen as main photo by hand */
  chosen?: boolean;
  error?: string;
};

export const MAX_PHOTOS = 12;

type Props = {
  shots: Shot[];
  /** also show the options that are normally found automatically */
  expert: boolean;
  /** the whole list again, after any change */
  onChange: (change: (shots: Shot[]) => Shot[]) => void;
  onTag: (key: string, tag: Tag) => void;
  onFiles: (files: File[]) => void;
  onRetry: (key: string) => void;
};

/* The rug's photos: add many at once, drag or use the arrows to sort, choose the main one, say what each one shows */
export default function PhotoManager({ shots, expert, onChange, onTag, onFiles, onRetry }: Props) {
  const pick = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState<string | null>(null);
  const [over, setOver] = useState(false);

  const edit = (key: string, change: Partial<Shot>) => onChange((l) => l.map((s) => (s.key === key ? { ...s, ...change } : s)));
  const move = (key: string, to: number) =>
    onChange((l) => {
      const from = l.findIndex((s) => s.key === key);
      if (from < 0 || to < 0 || to >= l.length || from === to) return l;
      const next = [...l];
      next.splice(to, 0, ...next.splice(from, 1));
      return next;
    });
  const remove = (key: string) =>
    onChange((l) => {
      const next = l.filter((s) => s.key !== key);
      return next.length && !next.some((s) => s.isCover) ? next.map((s, i) => ({ ...s, isCover: i === 0 })) : next;
    });

  return (
    <div
      className={"shots" + (over ? " over" : "")}
      onDragOver={(e) => {
        e.preventDefault();
        if (e.dataTransfer.types.includes("Files")) setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        if (e.dataTransfer.files.length) onFiles([...e.dataTransfer.files]);
      }}
    >
      <input
        ref={pick}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/avif"
        hidden
        aria-label="Photos of the rug"
        onChange={(e) => {
          onFiles([...(e.target.files ?? [])]);
          e.target.value = "";
        }}
      />
      {shots.length > 0 && (
        <ol>
          {shots.map((s, i) => (
            <li
              key={s.key}
              className={(s.isCover ? "main " : "") + (drag === s.key ? "dragged" : "")}
              onDragOver={(e) => {
                if (!drag || drag === s.key) return;
                e.preventDefault();
                move(drag, i);
              }}
            >
              <div
                className="shot"
                draggable
                title="Drag to change the order"
                onDragStart={(e) => {
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", s.key);
                  setDrag(s.key);
                }}
                onDragEnd={() => setDrag(null)}
              >
                <img src={s.thumbUrl} alt={`Photo ${i + 1}: ${s.caption || TAGS[s.tag]}`} draggable={false} />
                {!s.id && !s.error && <span className="state">Uploading…</span>}
                {s.isCover && <b>Main photo</b>}
              </div>
              {s.error && (
                <p className="error">
                  {s.error}{" "}
                  <button type="button" className="plain red" onClick={() => onRetry(s.key)}>
                    Try again
                  </button>
                </p>
              )}
              {!expert && (
                <p className="what">
                  {s.seen === undefined && !s.id
                    ? "Looking at the photo…"
                    : s.isCover
                      ? "Used for the full view"
                      : s.caption || TAGS[s.tag]}
                </p>
              )}
              {expert && (
                <>
                  {" "}
                  <label>
                    This photo shows
                    <select value={s.tag} onChange={(e) => onTag(s.key, e.target.value as Tag)}>
                      {Object.entries(TAGS).map(([k, name]) => (
                        <option key={k} value={k}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Label (optional)
                    <input
                      value={s.caption}
                      maxLength={120}
                      placeholder={TAGS[s.tag]}
                      onChange={(e) => edit(s.key, { caption: e.target.value })}
                    />
                  </label>
                </>
              )}
              <div className="tools">
                {expert && (
                  <>
                    {" "}
                    <button
                      type="button"
                      className="plain"
                      disabled={i === 0}
                      onClick={() => move(s.key, i - 1)}
                      aria-label={`Move photo ${i + 1} earlier`}
                    >
                      ←
                    </button>
                    <button
                      type="button"
                      className="plain"
                      disabled={i === shots.length - 1}
                      onClick={() => move(s.key, i + 1)}
                      aria-label={`Move photo ${i + 1} later`}
                    >
                      →
                    </button>
                  </>
                )}
                {!s.isCover && (
                  <button
                    type="button"
                    className="plain"
                    onClick={() => onChange((l) => l.map((x) => ({ ...x, isCover: x.key === s.key, chosen: x.key === s.key })))}
                  >
                    Use this one
                  </button>
                )}
                <button type="button" className="plain red" onClick={() => remove(s.key)} aria-label={`Delete photo ${i + 1}`}>
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}
      {shots.length < MAX_PHOTOS && (
        <div className="add">
          <button type="button" className={"button" + (shots.length ? "" : " main")} onClick={() => pick.current?.click()}>
            {shots.length ? "Add more photos" : "Choose photos"}
          </button>
          <p className="muted">One photo of the whole rug is enough. More photos are shown next to it.</p>
        </div>
      )}
    </div>
  );
}
