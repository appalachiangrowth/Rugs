"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { isPart, lookAll, partSpan, type Look, type Part } from "@/lib/compose";
import { FRINGE, pictureKind, rugShape, surface, TAGS, type Tag } from "@/lib/rugSurface";
import { loadPic, work } from "./pic";
import { COLLECTIONS, type AdminPhoto, type AdminRug, type Point, type Rug, type Unit } from "@/lib/types";
import { api, errorText } from "./api";
import CornerPicker from "./CornerPicker";
import PhotoManager, { MAX_PHOTOS, type Shot } from "./PhotoManager";
import { convert, fromFeet, toFeet, UNITS } from "./units";
import { flatRug, goodCorners } from "./warp";

const PATTERNS = {
  persian: "Medallion or floral (Persian, Tabriz)",
  heriz: "Heriz",
  kazak: "Kazak (geometric)",
  bokhara: "Bokhara (rows of guls)",
  gabbeh: "Gabbeh (simple, open field)",
  lattice: "Lattice or garden",
  prayer: "Prayer rug",
  kilim: "Kilim (flatwoven)",
  runner: "Runner",
  runnerk: "Runner, Kazak pattern",
};
const COLLECTION_NAMES: Record<string, string> = { Wool: "Wool Rugs", Silk: "Silk Rugs", Tribal: "Tribal & Kazak" };
/* the photos that make the best picture: a title, what to do, and a small drawing */
const HOWTO = [
  ["1. The whole rug", "Stand back and get as much of it in as you can.", "M2 34 18 10h26l14 24zM10 32 21 14h20l9 18z"],
  ["2. The centre", "From above, over the middle.", "M6 4h48v36H6zM30 9l16 13-16 13-16-13zM30 16l8 6-8 6-8-6z"],
  ["3. A side", "From above, with the edge of the rug.", "M14 4h40v36H14zM20 4v36M30 4v36"],
  ["4. A corner", "From above, with a little floor.", "M14 40V10h42M20 40V16h36M29 40V25h27"],
] as const;

const START: Point[] = [
  { x: 0.12, y: 0.08 },
  { x: 0.88, y: 0.08 },
  { x: 0.88, y: 0.92 },
  { x: 0.12, y: 0.92 },
];

const EMPTY = {
  name: "",
  collection: "New Arrivals",
  width: "",
  length: "",
  unit: "ft" as Unit,
  repeatMode: "auto",
  pattern: "persian",
  origin: "",
  material: "Hand‑spun wool",
  availability: "Available",
  description: "",
  knotDensity: "",
  featured: false,
  published: true,
  hasFringe: true,
};

export default function RugForm({ rug }: { rug?: AdminRug }) {
  const router = useRouter();
  const [f, setF] = useState(() =>
    rug
      ? {
          name: rug.name,
          collection: rug.collection as string,
          width: fromFeet(rug.widthFt, rug.unit),
          length: fromFeet(rug.lengthFt, rug.unit),
          unit: rug.unit,
          repeatMode: rug.repeatMode as string,
          pattern: rug.pattern,
          origin: rug.origin,
          material: rug.material,
          availability: rug.availability,
          description: rug.description ?? "",
          knotDensity: rug.knotDensity ?? "",
          featured: rug.featured,
          published: rug.published,
          hasFringe: rug.hasFringe,
        }
      : EMPTY,
  );
  const files = useRef(new Map<string, File>());
  const [shots, setShots] = useState<Shot[]>(() =>
    (rug?.photos ?? []).map((p) => ({
      ...p,
      key: "p" + p.id,
      caption: p.caption ?? "",
      span: p.spanFt === null ? "" : fromFeet(p.spanFt, rug!.unit),
    })),
  );
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [flat, setFlat] = useState<{ url: string; width: number; height: number } | null>(null);
  const [preview, setPreview] = useState<{ kind: "room" | "showroom"; n: number } | null>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const t = e.currentTarget;
    setF((p) => ({ ...p, [k]: t instanceof HTMLInputElement && t.type === "checkbox" ? t.checked : t.value }));
  };
  const w = toFeet(f.width, f.unit),
    l = toFeet(f.length, f.unit),
    sized = w >= 1 && l >= 1 && w <= 30 && l <= 40;
  const cover = shots.find((s) => s.isCover);
  const kind = pictureKind(f.repeatMode, shots);
  const corners = cover?.corners?.length === 4 ? cover.corners : START;
  const parts = shots.filter((s) => isPart(s.tag));
  const room = shots.find((s) => s.tag === "angle");
  const [finding, setFinding] = useState(false);
  const [making, setMaking] = useState(false);
  /* the options that are normally found automatically */
  const [expert, setExpert] = useState(false);
  const [made, setMade] = useState("");
  const [waiting, setWaiting] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  function setUnit(unit: Unit) {
    setShots((all) => all.map((s) => ({ ...s, span: convert(s.span, f.unit, unit) })));
    setF((p) => ({ ...p, unit, width: convert(p.width, p.unit, unit), length: convert(p.length, p.unit, unit) }));
  }

  /* each photo is sent on its own, so many big photos never make one request that is too large */
  async function send(key: string) {
    const file = files.current.get(key)!;
    const change = (c: Partial<Shot>) => setShots((all) => all.map((s) => (s.key === key ? { ...s, ...c } : s)));
    change({ error: undefined });
    try {
      const form = new FormData();
      form.set("photo", file);
      const { id, url, thumbUrl } = await api<AdminPhoto>("/admin/rugs/photos", { method: "POST", form });
      change({ id, url, thumbUrl });
      files.current.delete(key);
    } catch (e) {
      change({ error: errorText(e) });
    }
  }

  /* the photos say what they show; whatever the admin chose by hand stays */
  function named(all: Shot[]): Shot[] {
    const open = all.filter((s) => s.seen),
      taken = all.some((s) => !s.seen && s.tag === "centre");
    const found = new Map(lookAll(open.map((s) => s.seen!)).map((v, i) => [open[i].key, v]));
    const next = all.map((s) => {
      const v = found.get(s.key);
      if (!v) return s;
      const tag = taken && v.tag === "centre" ? "detail" : v.tag;
      const b = v.box;
      const four = b && [
        { x: b[0], y: b[1] },
        { x: b[2], y: b[1] },
        { x: b[2], y: b[3] },
        { x: b[0], y: b[3] },
      ];
      /* corners that were found in a view of the room stay; they are looked for below, once the size is known */
      if (tag === "angle") return { ...s, tag, corners: s.tag === "angle" ? s.corners : null };
      return { ...s, tag, corners: four ?? (v.spot && tag !== "detail" ? [v.spot] : null) };
    });
    /* a photo of the whole rug is always the best main photo, then the centre */
    const main = next.find((s) => s.isCover);
    const better = next.find((s) => s.seen && s.tag === "cover") ?? next.find((s) => s.seen && s.tag === "centre");
    if (!better || !main?.seen || main.tag === "cover") return next;
    return next.map((s) => ({ ...s, isCover: s === better }));
  }

  async function setTag(key: string, tag: Tag) {
    const shot = shots.find((s) => s.key === key)!;
    setShots((all) => named(all.map((s) => (s.key === key ? { ...s, tag, corners: null, seen: undefined } : s))));
    if (!isPart(tag)) return;
    const pic = await loadPic(shot.url).catch(() => null);
    const spot = pic && (await work("spot", { pic, tag }).catch(() => null));
    if (spot) setShots((all) => all.map((s) => (s.key === key && s.tag === tag && !s.corners ? { ...s, corners: [spot] } : s)));
  }

  async function addFiles(list: File[]) {
    const room = MAX_PHOTOS - shots.length,
      big = list.filter((x) => x.size > 25 * 1024 * 1024),
      ok = list.filter((x) => x.size <= 25 * 1024 * 1024).slice(0, room);
    setError(
      big.length
        ? `${big.map((x) => x.name).join(", ")}: too big. Please use photos under 25 MB.`
        : list.length > room
          ? `A rug can have up to ${MAX_PHOTOS} photos, so not all of them were added.`
          : "",
    );
    const added = ok.map((x, i): Shot => {
      const key = crypto.randomUUID?.() ?? `n${Date.now()}-${i}`;
      files.current.set(key, x);
      const first = !shots.length && i === 0,
        url = URL.createObjectURL(x);
      return {
        key,
        id: 0,
        url,
        thumbUrl: url,
        tag: first ? "centre" : "detail",
        caption: "",
        isCover: first,
        span: "",
        corners: null,
      };
    });
    setShots((all) => [...all, ...added]);
    for (const s of added) {
      /* a photo that this browser can't open is left to the server */
      const pic = await loadPic(s.url).catch(() => null);
      const seen: Look | null = pic && (await work("look", { pic }).catch(() => null));
      if (seen) setShots((all) => named(all.map((x) => (x.key === s.key ? { ...x, seen } : x))));
    }
    for (const s of added) await send(s.key);
  }

  /* a photo of the room shows the real layout: find the rug in it, as soon as its size is known */
  const sizedRatio = sized ? (l / w).toFixed(2) : "";
  const roomKey = room && !(room.corners && !room.found) ? room.key : "";
  useEffect(() => {
    if (!roomKey || !sizedRatio || room?.found === sizedRatio) return;
    let late = false;
    const t = setTimeout(async () => {
      setFinding(true);
      const pic = await loadPic(room!.url).catch(() => null);
      const r = pic && (await work("find", { pic, w, l }).catch(() => null));
      if (late) return;
      setFinding(false);
      setShots((all) =>
        all.map((s) => (s.key === roomKey ? { ...s, found: sizedRatio, corners: r && r.score > 1.2 ? r.quad : null } : s)),
      );
    }, 700);
    return () => {
      late = true;
      clearTimeout(t);
      setFinding(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomKey, sizedRatio]);

  /* the main photo, loaded for the preview */
  const coverUrl = cover?.url ?? "";
  useEffect(() => {
    setImg(null);
    if (!coverUrl) return;
    const im = new Image();
    im.onload = () => setImg(im);
    im.src = coverUrl;
    return () => {
      im.onload = null;
    };
  }, [coverUrl]);

  /* make the rug's picture again a moment after the last change */
  const shape = JSON.stringify([
    w,
    l,
    kind,
    kind === "flat"
      ? [f.hasFringe, corners]
      : kind === "tile"
        ? cover?.span
        : [kind === "view" && room?.corners, parts.map((s) => [s.key, s.tag, s.corners, s.span])],
  ]);
  /* everything is ready when the photos are uploaded and the picture belongs to what is on the form now */
  const settled = made === shape || kind === "flat" || !shots.length || !sized;
  const working = shots.some((s) => !s.id && !s.error) || finding || making || !settled;
  useEffect(() => {
    if (!waiting || working) return;
    setWaiting(false);
    form.current?.requestSubmit();
  }, [waiting, working]);

  useEffect(() => {
    if (!sized || !cover) return setFlat(null);
    /* the room photo comes first; until the rug is found in it there is nothing to show */
    if (kind === "build" && roomKey && room?.found !== sizedRatio) return setFlat(null);
    if (kind === "flat" && (!img || !goodCorners(corners))) return setFlat(null);
    let late = false;
    const done = (c: HTMLCanvasElement) => {
      setMaking(false);
      setMade(shape);
      setFlat({ url: c.toDataURL("image/webp", 0.9), width: c.width, height: c.height });
    };
    const t = setTimeout(async () => {
      if (kind === "flat") return setFlat(flatRug(img!, corners, w, l, f.hasFringe));
      if (kind === "tile") {
        const span = toFeet(cover.span, f.unit) || (img ? partSpan(img.naturalWidth, img.naturalHeight) : 0);
        if (img) done(surface(img, { widthFt: w, lengthFt: l }, "tile", span));
        return;
      }
      setMaking(true);
      try {
        const list = await Promise.all(
          parts.map(async (s): Promise<Part | null> => {
            const pic = await loadPic(s.url).catch(() => null);
            return pic && { pic, tag: s.tag as Part["tag"], spot: s.corners?.[0], spanFt: toFeet(s.span, f.unit) || null };
          }),
        );
        const ready = list.filter((p) => p !== null);
        if (late || (!ready.length && kind !== "view")) return;
        const view = kind === "view" && room?.corners ? { pic: await loadPic(room.url), quad: room.corners } : null;
        const H = 1200,
          W = Math.max(40, Math.round(H * rugShape(w, l))),
          whole = await work("make", { view, parts: ready, W, H, inset: FRINGE / (1 + 2 * FRINGE), widthFt: w, lengthFt: l }),
          c = document.createElement("canvas");
        if (late) return;
        c.width = W;
        c.height = H;
        c.getContext("2d")!.putImageData(new ImageData(whole.d as Uint8ClampedArray<ArrayBuffer>, W, H), 0, 0);
        done(c);
      } catch {
        if (late) return;
        /* the server tries it again when the rug is saved */
        setMaking(false);
        setMade(shape);
      }
    }, 300);
    return () => {
      late = true;
      clearTimeout(t);
      setMaking(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [img, shape, sized, room?.found]);

  /* how the marked shape compares with the size that was typed */
  let hint = "";
  if (sized && w > l * 1.05) hint = "The width is usually the shorter side. Please check that width and length are not swapped.";
  else if (img && sized && kind === "flat" && goodCorners(corners)) {
    const side = (a: Point, b: Point) => Math.hypot((a.x - b.x) * img.naturalWidth, (a.y - b.y) * img.naturalHeight);
    const seen =
      (side(corners[0], corners[1]) + side(corners[3], corners[2])) /
      (side(corners[0], corners[3]) + side(corners[1], corners[2]));
    const ratio = seen / (f.hasFringe ? rugShape(w, l) : w / l);
    if (ratio > 1.3 || ratio < 0.77)
      hint = `The rug in the photo looks ${ratio > 1 ? "wider" : "narrower"} than ${f.width} × ${f.length} ${f.unit}. Please check the size and the four points. If the photo is lying on its side, turn it first.`;
  }

  /* the rug as the website would show it now */
  function draft(): Rug | null {
    const picture = flat ?? (rug && !shots.length ? { url: rug.imageUrl, width: rug.imageWidth, height: rug.imageHeight } : null);
    if (!picture || !sized) return null;
    /* the backend tidies text the same way */
    const text = (v: string) =>
      v
        .replace(/[<>]/g, "")
        .replace(/(^|[\s(])"/g, "$1“")
        .replace(/"/g, "”")
        .trim();
    return {
      id: 0,
      slug: rug?.slug ?? "new-rug",
      name: text(f.name) || autoName,
      collection: f.collection as Rug["collection"],
      widthFt: w,
      lengthFt: l,
      pattern: f.pattern,
      origin: text(f.origin) || "Origin",
      material: text(f.material),
      availability: text(f.availability),
      description: text(f.description),
      knotDensity: text(f.knotDensity),
      featured: f.featured,
      samplePicture: false,
      imageUrl: picture.url,
      imageWidth: picture.width,
      imageHeight: picture.height,
      tiledPicture: kind !== "flat",
      photos: shots
        .filter((s) => !s.error)
        .map((s) => ({ ...s, caption: text(s.caption), spanFt: toFeet(s.span, f.unit) || null, id: s.id })),
    };
  }

  type PreviewWindow = Window & { TRG_RUG?: Rug; TRG_PREVIEW?: (r: Rug) => void };
  function show(kind: "room" | "showroom") {
    const d = draft();
    if (!d) return setError("Add a photo and the size first, then the 3D preview can be shown.");
    setError("");
    (window as PreviewWindow).TRG_RUG = d;
    setPreview((p) => ({ kind, n: (p?.n ?? 0) + 1 }));
  }

  /* an open preview follows every change: the room at once, the showroom by building it again */
  const live = JSON.stringify([
    flat?.url.length,
    flat?.url.slice(-80),
    w,
    l,
    f.name,
    f.collection,
    f.pattern,
    shots.map((s) => [s.url, s.tag, s.span, s.isCover, s.caption]),
  ]);
  useEffect(() => {
    if (!preview) return;
    const t = setTimeout(() => {
      const d = draft();
      if (!d) return;
      (window as PreviewWindow).TRG_RUG = d;
      const inside = frame.current?.contentWindow as PreviewWindow | null | undefined;
      if (preview.kind === "room" && inside?.TRG_PREVIEW) inside.TRG_PREVIEW(d);
      else setPreview((p) => p && { ...p, n: p.n + 1 });
    }, 700);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!rug && !shots.length) return setError("Please add at least one photo of the rug.");
    if (rug?.photos.length && !shots.length) return setError("Please keep at least one photo of the rug.");
    if (shots.some((s) => s.error)) return setError("One photo was not uploaded. Please try it again or delete it.");
    if (!sized) return setError("Please check the size: 1 to 30 ft wide and 1 to 40 ft long.");
    /* saved by itself as soon as the photos and the picture are ready */
    if (working) {
      setError("");
      return setWaiting(true);
    }
    if (cover && kind === "flat" && !goodCorners(corners))
      return setError("Please put the four points on the four corners of the rug.");
    setBusy(true);
    setError("");
    const d = new FormData();
    for (const [k, v] of Object.entries(f)) d.set(k, String(v));
    if (!f.name.trim()) d.set("name", autoName);
    d.set(
      "photos",
      JSON.stringify(
        shots.map((s) => ({
          id: s.id,
          tag: s.tag,
          caption: s.caption,
          isCover: s.isCover,
          spanFt: toFeet(s.span, f.unit) || null,
          corners: s.isCover && kind === "flat" ? corners : s.corners,
        })),
      ),
    );
    try {
      await api(rug ? `/admin/rugs/${rug.id}` : "/admin/rugs", { method: rug ? "PUT" : "POST", form: d });
      sessionStorage.setItem("saved", "1");
      router.push("/admin/rugs");
    } catch (x) {
      setError(errorText(x));
      setBusy(false);
    }
  }

  const autoName = sized ? `Handmade Rug ${fromFeet(w, "ft")} × ${fromFeet(l, "ft")} ft` : "Handmade Rug";
  /* the width is the shorter side; nobody has to think about that */
  const inOrder = () => {
    if (sized && w > l) setF((p) => ({ ...p, width: p.length, length: p.width }));
  };

  /* what the full picture is made of, and what would make it truer */
  const NEEDED = { centre: "the centre", detail: "the field pattern", border: "a side border", corner: "a corner" };
  const words = (there: boolean) =>
    Object.entries(NEEDED)
      .filter(([tag]) => parts.some((s) => s.tag === tag) === there)
      .map(([, name]) => name)
      .join(", ")
      .replace(/, ([^,]*)$/, " and $1");
  const POINT: Partial<Record<Tag, string>> = {
    angle: "Put the four points on the corners of the rug. A corner that is not in the photo goes beside it, where it would be.",
    centre: "Put the point on the exact middle of the pattern.",
    border: "Put the point on the outer edge of the rug.",
    corner: "Put the point on the rug’s corner, not on the fringe.",
  };

  return (
    <form ref={form} onSubmit={save} className="rugform">
      <header className="top">
        <div>
          <Link href="/admin/rugs" className="back">
            ← All rugs
          </Link>
          <h1>{rug ? rug.name : "Add a rug"}</h1>
        </div>
        <button className="button main" disabled={busy || waiting}>
          {waiting ? "Finishing the picture…" : busy ? "Saving…" : rug ? "Save changes" : "Save rug"}
        </button>
      </header>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <section className="panel">
        <h2>1. Photos and size</h2>
        <p className="muted">
          Take these photos with your phone, add them all, and type the size. Everything else happens by itself.
        </p>
        <ol className="howto">
          {HOWTO.map(([title, text, drawing]) => (
            <li key={title}>
              <svg viewBox="0 0 60 44" aria-hidden="true">
                <path d={drawing} />
              </svg>
              <b>{title}</b>
              <span>{text}</span>
            </li>
          ))}
        </ol>
        {rug && !shots.length && (
          <div className="now">
            <img src={rug.imageUrl} alt={`Current picture of ${rug.name}`} />
            <p>
              {rug.samplePicture
                ? "This is a sample picture. Add photos of the real rug to replace it."
                : "This is the picture on the website now."}
            </p>
          </div>
        )}
        <PhotoManager shots={shots} expert={expert} onChange={setShots} onTag={setTag} onFiles={addFiles} onRetry={send} />

        <div className="grid size">
          <label className="field">
            Width
            <input
              value={f.width}
              onChange={set("width")}
              onBlur={inOrder}
              type="number"
              min="0"
              step="any"
              required
              placeholder={fromFeet(8, f.unit)}
            />
          </label>
          <label className="field">
            Length
            <input
              value={f.length}
              onChange={set("length")}
              onBlur={inOrder}
              type="number"
              min="0"
              step="any"
              required
              placeholder={fromFeet(10, f.unit)}
            />
          </label>
          <label className="field">
            Unit
            <select value={f.unit} onChange={(e) => setUnit(e.target.value as Unit)}>
              {Object.entries(UNITS).map(([k, u]) => (
                <option key={k} value={k}>
                  {u.name}
                </option>
              ))}
            </select>
          </label>
          <p className="muted wide">
            {sized
              ? `${fromFeet(w, "ft")} × ${fromFeet(l, "ft")} ft = ${fromFeet(w, "m")} × ${fromFeet(l, "m")} m. `
              : "From 1 to 30 ft wide and 1 to 40 ft long. "}
            Measure without the fringe.
          </p>
        </div>
        {hint && <p className="hint">{hint}</p>}

        {cover && (
          <>
            <h3>Your rug</h3>
            {expert && (
              <label className="field mode">
                How to make the full view
                <select value={f.repeatMode} onChange={set("repeatMode")}>
                  <option value="auto">Automatically, from your photos (recommended)</option>
                  <option value="full">Cut the main photo out at the rug’s four corners</option>
                  <option value="tile">Repeat the main photo over the whole rug</option>
                </select>
              </label>
            )}
            <div className="photo">
              <div>
                {kind === "tile" ? (
                  <p className="note">
                    The main photo is repeated over the whole rug. This only suits rugs with one small pattern and no border.
                  </p>
                ) : kind === "build" || kind === "view" ? (
                  <>
                    {finding && <p className="note">Finding the rug in your room photo. This takes a few seconds…</p>}
                    {kind === "view" ? (
                      <p className="note">
                        This picture was made from your photos, at the size you typed. Places that no photo shows clearly are
                        filled in with matching pieces of the same rug, and the website says that it is made from photos.
                      </p>
                    ) : (
                      <p className="note">
                        The rug is put together from your photos of {words(true)}, at the size you typed.
                        {words(false) && ` For a truer result, add a photo of ${words(false)}.`} Areas you did not photograph are
                        filled in from the pattern, and the website says that this view is made from photos.{" "}
                        <b>For the real layout, add one photo of the room that shows as much of the rug as possible.</b>
                      </p>
                    )}
                    {expert && (
                      <div className="adjust">
                        <p className="muted">
                          First check that “This photo shows” is right for every photo above. Then you can move a point or type
                          how much of the rug a photo shows.
                        </p>
                        <div className="parts">
                          {[...(room ? [room] : []), ...parts].map((s) => (
                            <div key={s.key} className={s === room ? "wide" : ""}>
                              <b>{TAGS[s.tag]}</b>
                              {POINT[s.tag] && s.corners && (
                                <>
                                  <p className="muted">{POINT[s.tag]}</p>
                                  <CornerPicker
                                    src={s.url}
                                    corners={s.corners}
                                    onChange={(corners) =>
                                      setShots((all) =>
                                        all.map((x) =>
                                          x.key === s.key ? { ...x, corners, seen: undefined, found: undefined } : x,
                                        ),
                                      )
                                    }
                                    onBroken={() => {}}
                                  />
                                </>
                              )}
                              {s === room && !s.corners && !finding && (
                                <button
                                  type="button"
                                  className="button"
                                  onClick={() =>
                                    setShots((all) =>
                                      all.map((x) => (x.key === s.key ? { ...x, corners: START, found: undefined } : x)),
                                    )
                                  }
                                >
                                  Mark the four corners myself
                                </button>
                              )}
                              {s !== room && (
                                <label>
                                  Rug visible from left to right ({f.unit})
                                  <input
                                    type="number"
                                    min="0"
                                    step="any"
                                    value={s.span}
                                    placeholder="Automatic"
                                    onChange={(e) => {
                                      const span = e.target.value;
                                      setShots((all) => all.map((x) => (x.key === s.key ? { ...x, span } : x)));
                                    }}
                                  />
                                </label>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <p className="muted">
                      Drag the four points onto the corners of the rug. A photo taken at an angle is straightened.
                    </p>
                    <CornerPicker
                      key={cover.key}
                      src={cover.url}
                      corners={corners}
                      onChange={(c) => setShots((all) => all.map((s) => (s.isCover ? { ...s, corners: c } : s)))}
                      onBroken={() => setError("This browser can’t open that photo. Please save it as a JPG and try again.")}
                    />
                    <label className="check">
                      <input type="checkbox" checked={f.hasFringe} onChange={set("hasFringe")} />
                      The rug has fringe, and I put the points at the ends of the fringe
                    </label>
                  </>
                )}
              </div>
              <figure className="flat">
                {flat ? (
                  <img src={flat.url} alt="The rug as it will look in 3D" />
                ) : (
                  <span>
                    {sized
                      ? kind === "flat"
                        ? "Place the four points on the corners."
                        : "Putting the rug together…"
                      : "Enter the size to see the result."}
                  </span>
                )}
                <figcaption>{making || finding ? "Working on it…" : "Result"}</figcaption>
              </figure>
            </div>
          </>
        )}
        {shots.length > 0 && (
          <>
            <h3>What customers will see</h3>
            <ol className="order">
              <li>
                {flat ? <img src={flat.url} alt="The full view of the rug" className="whole" /> : <i />}
                <span>1. Full view, made for you</span>
              </li>
              {shots.map((s, i) => (
                <li key={s.key}>
                  <img src={s.thumbUrl} alt="" />
                  <span>
                    {i + 2}. {s.caption || TAGS[s.tag]}
                  </span>
                </li>
              ))}
            </ol>
            <button type="button" className="plain" aria-expanded={expert} onClick={() => setExpert((v) => !v)}>
              {expert ? "Hide the extra options" : "Something not right? Show the extra options"}
            </button>
          </>
        )}
        <h3>See it on the website</h3>
        <p className="muted">This is the real website with your rug, before it is saved. It follows your changes.</p>
        <div className="row">
          <button type="button" className="button" onClick={() => show("room")}>
            See it in a room
          </button>
          <button type="button" className="button" onClick={() => show("showroom")}>
            See it in the 3D showroom
          </button>
        </div>
        {preview && <iframe ref={frame} key={preview.n} src={`/?preview=${preview.kind}`} title="3D preview" />}
      </section>

      <section className="panel">
        <h2>2. Details</h2>
        <div className="grid">
          <label className="field">
            Name
            <input value={f.name} onChange={set("name")} maxLength={100} placeholder={autoName} />
          </label>
          <label className="field">
            Collection
            <select value={f.collection} onChange={set("collection")}>
              {COLLECTIONS.map((c) => (
                <option key={c} value={c}>
                  {COLLECTION_NAMES[c] ?? c}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Made in
            <input value={f.origin} onChange={set("origin")} required maxLength={120} placeholder="Iran (city of Tabriz)" />
          </label>
          <label className="field">
            Material
            <input value={f.material} onChange={set("material")} required maxLength={160} />
          </label>
          <label className="field">
            Pattern
            <select value={f.pattern} onChange={set("pattern")}>
              {Object.entries(PATTERNS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Availability
            <input value={f.availability} onChange={set("availability")} required maxLength={80} list="states" />
          </label>
          <datalist id="states">
            <option value="Available" />
            <option value="Only one available" />
            <option value="On hold" />
            <option value="Sold" />
          </datalist>
          <label className="field">
            Knot density (optional)
            <input value={f.knotDensity} onChange={set("knotDensity")} maxLength={120} placeholder="About 120 knots/in²" />
          </label>
          <label className="field wide">
            Description (optional)
            <textarea
              value={f.description}
              onChange={set("description")}
              maxLength={1200}
              rows={3}
              placeholder="Leave empty and the website writes a short one from the pattern and origin."
            />
          </label>
        </div>
        <label className="check">
          <input type="checkbox" checked={f.published} onChange={set("published")} />
          Show this rug on the website
        </label>
        <label className="check">
          <input type="checkbox" checked={f.featured} onChange={set("featured")} />
          Also show it on the home page, under “On the gallery floor now”
        </label>
      </section>
    </form>
  );
}
