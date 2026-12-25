"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { isTiled, repeats, rugShape, surface, usualSpan } from "@/lib/rugSurface";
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
  const tiled = !!cover && isTiled(f.repeatMode, cover.tag);
  const corners = cover?.corners ?? START;
  const span = cover ? toFeet(cover.span, f.unit) || usualSpan(cover.tag) : 0;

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
        tag: first ? "cover" : "detail",
        caption: "",
        isCover: first,
        span: "",
        corners: null,
      };
    });
    setShots((all) => [...all, ...added]);
    for (const s of added) await send(s.key);
  }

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
  const shape = JSON.stringify([w, l, tiled, tiled ? span : [f.hasFringe, corners]]);
  useEffect(() => {
    if (!img || !sized || (!tiled && !goodCorners(corners))) return setFlat(null);
    const t = setTimeout(() => {
      if (!tiled) return setFlat(flatRug(img, corners, w, l, f.hasFringe));
      const c = surface(img, { widthFt: w, lengthFt: l }, "tile", span);
      setFlat({ url: c.toDataURL("image/webp", 0.9), width: c.width, height: c.height });
    }, 160);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [img, shape, sized]);

  /* how the marked shape compares with the size that was typed */
  let hint = "";
  if (sized && w > l * 1.05) hint = "The width is usually the shorter side. Please check that width and length are not swapped.";
  else if (img && sized && !tiled && goodCorners(corners)) {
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
      name: text(f.name) || "New rug",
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
      tiledPicture: tiled,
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
    if (shots.some((s) => !s.id)) return setError("The photos are still uploading. Please wait a moment.");
    if (!sized) return setError("Please check the size: 1 to 30 ft wide and 1 to 40 ft long.");
    if (cover && !tiled && !goodCorners(corners)) return setError("Please put the four points on the four corners of the rug.");
    setBusy(true);
    setError("");
    const d = new FormData();
    for (const [k, v] of Object.entries(f)) d.set(k, String(v));
    d.set(
      "photos",
      JSON.stringify(
        shots.map((s) => ({
          id: s.id,
          tag: s.tag,
          caption: s.caption,
          isCover: s.isCover,
          spanFt: toFeet(s.span, f.unit) || null,
          corners: s.isCover && !tiled ? corners : s.corners,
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

  const count = cover && sized && img ? repeats(w, l, span, img.naturalWidth / img.naturalHeight) : null;
  return (
    <form onSubmit={save} className="rugform">
      <header className="top">
        <div>
          <Link href="/admin/rugs" className="back">
            ← All rugs
          </Link>
          <h1>{rug ? rug.name : "Add a rug"}</h1>
        </div>
        <button className="button main" disabled={busy}>
          {busy ? "Saving…" : rug ? "Save changes" : "Save rug"}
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
          Add 4 or 5 photos: the whole rug if you can, a close-up of the weave, a border or corner, and one from an angle. Choose
          the main photo and type the size. We work out the shape and scale for the 3D showroom and the rooms.
        </p>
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
        <PhotoManager shots={shots} unit={f.unit} onChange={setShots} onFiles={addFiles} onRetry={send} />

        <div className="grid size">
          <label className="field">
            Width
            <input
              value={f.width}
              onChange={set("width")}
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
            Width is the shorter side, and the fringe doesn’t count.
          </p>
        </div>
        {hint && <p className="hint">{hint}</p>}

        {cover && (
          <>
            <h3>How the rug looks in 3D</h3>
            <label className="field mode">
              Use the main photo
              <select value={f.repeatMode} onChange={set("repeatMode")}>
                <option value="auto">Automatically, from what it shows (recommended)</option>
                <option value="full">As the whole rug: cut out at its four corners</option>
                <option value="tile">As a close-up: repeat it over the whole rug</option>
              </select>
            </label>
            <div className="photo">
              <div>
                {tiled ? (
                  <p className="note">
                    The main photo is a close-up, so it is repeated over the rug at its real scale
                    {count ? `: about ${count.x.toFixed(1)} × ${count.y.toFixed(1)} times` : ""}. The website says that this full
                    view is made from close-ups. For the real look, make a photo of the whole rug the main one. One taken at an
                    angle works too, as long as all four corners are visible.
                  </p>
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
                  <span>{sized ? "Place the four points on the corners." : "Enter the size to see the result."}</span>
                )}
                <figcaption>Result</figcaption>
              </figure>
            </div>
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
            <input value={f.name} onChange={set("name")} required maxLength={100} placeholder="Handmade Tabriz Rug" />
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
