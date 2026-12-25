"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { COLLECTIONS, type AdminRug, type Point, type Rug } from "@/lib/types";
import { api, errorText } from "./api";
import CornerPicker from "./CornerPicker";
import { flatRug, goodCorners, rugShape } from "./warp";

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
  widthFt: "",
  lengthFt: "",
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
          widthFt: String(rug.widthFt),
          lengthFt: String(rug.lengthFt),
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
  const [file, setFile] = useState<File | null>(null);
  const [photo, setPhoto] = useState(rug?.originalUrl ?? "");
  const [corners, setCorners] = useState<Point[]>(rug?.corners ?? START);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [flat, setFlat] = useState<{ url: string; width: number; height: number } | null>(null);
  const [preview, setPreview] = useState<{ kind: "room" | "showroom"; n: number } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const pick = useRef<HTMLInputElement>(null);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const t = e.currentTarget;
    setF((p) => ({ ...p, [k]: t instanceof HTMLInputElement && t.type === "checkbox" ? t.checked : t.value }));
  };
  const w = Number(f.widthFt),
    l = Number(f.lengthFt),
    sized = w >= 1 && l >= 1 && w <= 30 && l <= 40;

  function choose(x?: File) {
    if (!x) return;
    if (x.size > 25 * 1024 * 1024) return setError("This photo is too big. Please use one under 25 MB.");
    setError("");
    setFile(x);
    setImg(null);
    setFlat(null);
    setPreview(null);
    setCorners(START);
    setPhoto(URL.createObjectURL(x));
  }

  /* straighten the rug again a moment after the last change */
  useEffect(() => {
    if (!img || !sized || !goodCorners(corners)) return setFlat(null);
    const t = setTimeout(() => setFlat(flatRug(img, corners, w, l, f.hasFringe)), 160);
    return () => clearTimeout(t);
  }, [img, corners, w, l, sized, f.hasFringe]);

  /* how the marked shape compares with the size that was typed */
  let hint = "";
  if (img && sized && goodCorners(corners)) {
    const side = (a: Point, b: Point) => Math.hypot((a.x - b.x) * img.naturalWidth, (a.y - b.y) * img.naturalHeight);
    const seen =
      (side(corners[0], corners[1]) + side(corners[3], corners[2])) /
      (side(corners[0], corners[3]) + side(corners[1], corners[2]));
    const ratio = seen / (f.hasFringe ? rugShape(w, l) : w / l);
    if (ratio > 1.3 || ratio < 0.77)
      hint = `The rug in the photo looks ${ratio > 1 ? "wider" : "narrower"} than ${w} × ${l} ft. Please check the size and the four points. If the photo is lying on its side, turn it first.`;
  }

  function show(kind: "room" | "showroom") {
    const picture = flat ?? (rug && !file ? { url: rug.imageUrl, width: rug.imageWidth, height: rug.imageHeight } : null);
    if (!picture || !sized) return setError("Add the photo and the size first, then the 3D preview can be shown.");
    setError("");
    const text = (v: string) => v.replace(/[<>]/g, "").replace(/(^|[\s(])"/g, "$1“").replace(/"/g, "”").trim(); /* the backend tidies text the same way */
    const draft: Rug = {
      ...f,
      id: 0,
      slug: rug?.slug ?? "new-rug",
      name: text(f.name) || "New rug",
      collection: f.collection as Rug["collection"],
      widthFt: w,
      lengthFt: l,
      origin: text(f.origin) || "Origin",
      material: text(f.material),
      availability: text(f.availability),
      description: text(f.description),
      knotDensity: text(f.knotDensity),
      samplePicture: false,
      imageUrl: picture.url,
      imageWidth: picture.width,
      imageHeight: picture.height,
    };
    (window as Window & { TRG_RUG?: Rug }).TRG_RUG = draft;
    setPreview((p) => ({ kind, n: (p?.n ?? 0) + 1 }));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!rug && !file) return setError("Please choose a photo of the rug.");
    if (photo && !goodCorners(corners)) return setError("Please put the four points on the four corners of the rug.");
    setBusy(true);
    setError("");
    const d = new FormData();
    for (const [k, v] of Object.entries(f)) d.set(k, String(v));
    if (photo) d.set("corners", JSON.stringify(corners));
    if (file) d.set("photo", file);
    try {
      await api(rug ? `/admin/rugs/${rug.id}` : "/admin/rugs", { method: rug ? "PUT" : "POST", form: d });
      sessionStorage.setItem("saved", "1");
      router.push("/admin/rugs");
    } catch (x) {
      setError(errorText(x));
      setBusy(false);
    }
  }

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
        <h2>1. Photo</h2>
        <p className="muted">
          Photograph the whole rug from as straight above or in front as you can. Then drag the four points onto its corners. We
          straighten it and cut away the background, so it hangs correctly in the 3D showroom and lies flat in the rooms.
        </p>
        <input
          ref={pick}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          hidden
          onChange={(e) => choose(e.target.files?.[0])}
        />
        {photo ? (
          <div className="photo">
            <div>
              <CornerPicker
                key={photo}
                src={photo}
                corners={corners}
                onChange={setCorners}
                onReady={setImg}
                onBroken={() => {
                  setError("This browser can’t open that photo. Please save it as a JPG and try again.");
                  setPhoto("");
                  setFile(null);
                }}
              />
              <div className="row">
                <label className="check">
                  <input type="checkbox" checked={f.hasFringe} onChange={set("hasFringe")} />
                  The rug has fringe, and I put the points at the ends of the fringe
                </label>
                <button type="button" className="button" onClick={() => pick.current?.click()}>
                  Use another photo
                </button>
              </div>
            </div>
            <figure className="flat">
              {flat ? (
                <img src={flat.url} alt="The rug, straightened" />
              ) : (
                <span>{sized ? "Place the four points on the corners." : "Enter the size below to see the result."}</span>
              )}
              <figcaption>Result</figcaption>
            </figure>
          </div>
        ) : (
          <div
            className="drop"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              choose(e.dataTransfer.files[0]);
            }}
          >
            {rug && <img src={rug.imageUrl} alt={`Current picture of ${rug.name}`} />}
            <div>
              {rug && (
                <p>
                  {rug.samplePicture
                    ? "This is a sample picture. Replace it with a photo of the real rug."
                    : "This is the picture on the website now."}
                </p>
              )}
              <button type="button" className="button main" onClick={() => pick.current?.click()}>
                Choose a photo
              </button>
              <p className="muted">or drop it here. JPG, PNG or WebP, up to 25 MB.</p>
            </div>
          </div>
        )}
        {hint && <p className="hint">{hint}</p>}
      </section>

      <section className="panel">
        <h2>2. Size and details</h2>
        <div className="grid">
          <label className="field">
            Width (ft)
            <input
              value={f.widthFt}
              onChange={set("widthFt")}
              type="number"
              min="1"
              max="30"
              step="0.01"
              required
              placeholder="8"
            />
          </label>
          <label className="field">
            Length (ft)
            <input
              value={f.lengthFt}
              onChange={set("lengthFt")}
              type="number"
              min="1"
              max="40"
              step="0.01"
              required
              placeholder="10"
            />
          </label>
          <p className="muted wide">
            Width is the shorter side, without the fringe. For inches, divide by 12: 8 ft 6 in is 8.5. The 3D showroom hangs
            smaller rugs on the wall and lays large ones (70 sq ft or more) on the floor by itself.
          </p>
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

      <section className="panel">
        <h2>3. Check it in 3D</h2>
        <p className="muted">This is the real website, showing your rug before it is saved.</p>
        <div className="row">
          <button type="button" className="button" onClick={() => show("room")}>
            See it in a room
          </button>
          <button type="button" className="button" onClick={() => show("showroom")}>
            See it in the 3D showroom
          </button>
        </div>
        {preview && <iframe key={preview.n} src={`/?preview=${preview.kind}`} title="3D preview" />}
      </section>
    </form>
  );
}
