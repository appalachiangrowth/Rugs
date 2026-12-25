"use client";

import { useRef, useState } from "react";
import type { Point } from "@/lib/types";

const NAMES = ["Top left", "Top right", "Bottom right", "Bottom left"];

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
  const [aspect, setAspect] = useState(1.5);
  /* corners that lie outside the photo get room around it */
  const [area] = useState(() => {
    const out = corners.length === 4 && corners.some((c) => c.x < 0 || c.y < 0 || c.x > 1 || c.y > 1),
      side = (k: "x" | "y") =>
        out ? [Math.min(-0.15, ...corners.map((c) => c[k] - 0.12)), Math.max(1.15, ...corners.map((c) => c[k] + 0.12))] : [0, 1];
    return { x: side("x"), y: side("y"), out };
  });
  const W = area.x[1] - area.x[0],
    H = area.y[1] - area.y[0];
  const inX = (v: number) => (v - area.x[0]) / W,
    inY = (v: number) => (v - area.y[0]) / H;
  const point = (x: number, y: number) => ({
    x: Math.min(area.x[1], Math.max(area.x[0], x)),
    y: Math.min(area.y[1], Math.max(area.y[0], y)),
  });

  function move(e: React.PointerEvent, i: number) {
    if (active !== i) return;
    const r = box.current!.getBoundingClientRect();
    const p = point(area.x[0] + ((e.clientX - r.left) / r.width) * W, area.y[0] + ((e.clientY - r.top) / r.height) * H);
    onChange(corners.map((c, k) => (k === i ? p : c)));
  }

  function nudge(e: React.KeyboardEvent, i: number) {
    const s = e.shiftKey ? 0.01 : 0.002;
    const d = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key];
    if (!d) return;
    e.preventDefault();
    onChange(corners.map((c, k) => (k === i ? point(c.x + d[0], c.y + d[1]) : c)));
  }

  const a = active === null ? null : corners[active];
  return (
    <div
      className={"corners" + (area.out ? " out" : "")}
      ref={box}
      style={area.out ? { aspectRatio: `${(aspect * W) / H}` } : undefined}
    >
      <img
        src={src}
        alt="Your photo of the rug"
        draggable={false}
        onError={onBroken}
        onLoad={(e) => setAspect(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)}
        style={
          area.out
            ? { left: inX(0) * 100 + "%", top: inY(0) * 100 + "%", width: 100 / W + "%", height: 100 / H + "%" }
            : undefined
        }
      />
      {corners.length === 4 && (
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path
            d={"M0 0H100V100H0Z M" + corners.map((c) => `${inX(c.x) * 100} ${inY(c.y) * 100}`).join("L") + "Z"}
            fillRule="evenodd"
            className="dim"
          />
          <polygon points={corners.map((c) => `${inX(c.x) * 100},${inY(c.y) * 100}`).join(" ")} />
        </svg>
      )}
      {corners.map((c, i) => (
        <button
          key={i}
          type="button"
          className={"dot" + (active === i ? " on" : "")}
          style={{ left: inX(c.x) * 100 + "%", top: inY(c.y) * 100 + "%" }}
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
      {a && box.current && !area.out && (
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
