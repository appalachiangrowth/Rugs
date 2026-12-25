"use client";

import { useRef, useState } from "react";
import type { Point } from "@/lib/types";

const NAMES = ["Top left", "Top right", "Bottom right", "Bottom left"];
const clamp = (v: number) => Math.min(1, Math.max(0, v));

type Props = {
  src: string;
  corners: Point[];
  onChange: (c: Point[]) => void;
  onBroken: () => void;
};

/* The photo with four points to drag onto the rug's corners, or one point for a photo of a part. A magnifier helps with exact placing. */
export default function CornerPicker({ src, corners, onChange, onBroken }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<number | null>(null);

  function move(e: React.PointerEvent, i: number) {
    if (active !== i) return;
    const r = box.current!.getBoundingClientRect();
    const p = { x: clamp((e.clientX - r.left) / r.width), y: clamp((e.clientY - r.top) / r.height) };
    onChange(corners.map((c, k) => (k === i ? p : c)));
  }

  function nudge(e: React.KeyboardEvent, i: number) {
    const s = e.shiftKey ? 0.01 : 0.002;
    const d = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key];
    if (!d) return;
    e.preventDefault();
    onChange(corners.map((c, k) => (k === i ? { x: clamp(c.x + d[0]), y: clamp(c.y + d[1]) } : c)));
  }

  const a = active === null ? null : corners[active];
  return (
    <div className="corners" ref={box}>
      <img src={src} alt="Your photo of the rug" draggable={false} onError={onBroken} />
      {corners.length === 4 && (
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path
            d={"M0 0H100V100H0Z M" + corners.map((c) => `${c.x * 100} ${c.y * 100}`).join("L") + "Z"}
            fillRule="evenodd"
            className="dim"
          />
          <polygon points={corners.map((c) => `${c.x * 100},${c.y * 100}`).join(" ")} />
        </svg>
      )}
      {corners.map((c, i) => (
        <button
          key={i}
          type="button"
          className={"dot" + (active === i ? " on" : "")}
          style={{ left: c.x * 100 + "%", top: c.y * 100 + "%" }}
          aria-label={(corners.length === 4 ? NAMES[i] + " corner" : "Point") + ". Drag it, or use the arrow keys."}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setActive(i);
          }}
          onPointerMove={(e) => move(e, i)}
          onPointerUp={() => setActive(null)}
          onPointerCancel={() => setActive(null)}
          onKeyDown={(e) => nudge(e, i)}
        />
      ))}
      {a && box.current && (
        <div
          className="loupe"
          style={{
            left: a.x < 0.5 ? "auto" : 10,
            right: a.x < 0.5 ? 10 : "auto",
            backgroundImage: `url("${src}")`,
            backgroundSize: `${box.current.clientWidth * 4}px ${box.current.clientHeight * 4}px`,
            backgroundPosition: `${65 - a.x * box.current.clientWidth * 4}px ${65 - a.y * box.current.clientHeight * 4}px`,
          }}
        />
      )}
    </div>
  );
}
