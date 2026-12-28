/* Rebuilds a whole rug from photos of its parts. A large rug rarely fits into one photo, but it is woven in mirrored
   quarters, so its middle, field, side border and one corner are enough to put it together at its real size.
   No photo is stretched: every part keeps its own scale.
   This file is the same in backend/src/images and frontend/src/lib, so the admin preview and the saved picture match. */

export type Pic = { w: number; h: number; d: Uint8ClampedArray };
export type Spot = { x: number; y: number };
export type PartTag = "centre" | "detail" | "border" | "corner";
/** spot: the rug's corner in a corner photo, a point on the rug's outer edge in a border photo, the exact middle in a centre photo */
export type Part = { pic: Pic; tag: PartTag; spot?: Spot | null; spanFt?: number | null };
export const isPart = (tag: string): tag is PartTag => ["centre", "detail", "border", "corner"].includes(tag);

/** a photo taken standing over the rug shows about this many feet along its longer side */
const USUAL = 3.5;
export const partSpan = (w: number, h: number) => (USUAL * w) / Math.max(w, h);

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const make = (w: number, h: number): Pic => ({ w, h, d: new Uint8ClampedArray(w * h * 4) });

/** any size, by averaging when it gets smaller */
export function scale(p: Pic, w: number, h: number): Pic {
  w = Math.max(1, Math.round(w));
  h = Math.max(1, Math.round(h));
  if (w === p.w && h === p.h) return p;
  const weights = (from: number, to: number) => {
    const k = from / to,
      r = Math.max(1, k);
    return Array.from({ length: to }, (_, i) => {
      const c = (i + 0.5) * k - 0.5,
        list: [number, number][] = [];
      let sum = 0;
      for (let j = Math.ceil(c - r); j <= c + r; j++) {
        const v = 1 - Math.abs(j - c) / r;
        if (v <= 0) continue;
        sum += v;
        list.push([clamp(j, 0, from - 1), v]);
      }
      return list.map(([j, v]): [number, number] => [j, v / sum]);
    });
  };
  const X = weights(p.w, w),
    Y = weights(p.h, h),
    mid = new Float32Array(w * p.h * 3),
    out = make(w, h);
  for (let y = 0; y < p.h; y++)
    for (let x = 0; x < w; x++)
      for (const [j, v] of X[x]) for (let c = 0; c < 3; c++) mid[(y * w + x) * 3 + c] += p.d[(y * p.w + j) * 4 + c] * v;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      let r = 0,
        g = 0,
        b = 0;
      for (const [j, v] of Y[y]) {
        const i = (j * w + x) * 3;
        r += mid[i] * v;
        g += mid[i + 1] * v;
        b += mid[i + 2] * v;
      }
      out.d[o] = r;
      out.d[o + 1] = g;
      out.d[o + 2] = b;
      out.d[o + 3] = 255;
    }
  return out;
}

/** a new picture whose pixel x, y comes from at(x, y) */
function remap(p: Pic, w: number, h: number, at: (x: number, y: number) => [number, number]): Pic {
  const out = make(w, h),
    from = new Uint32Array(p.d.buffer, p.d.byteOffset, p.w * p.h),
    to = new Uint32Array(out.d.buffer);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const [a, b] = at(x, y);
      to[y * w + x] = from[clamp(b, 0, p.h - 1) * p.w + clamp(a, 0, p.w - 1)];
    }
  return out;
}
const flipX = (p: Pic) => remap(p, p.w, p.h, (x, y) => [p.w - 1 - x, y]);
const flipY = (p: Pic) => remap(p, p.w, p.h, (x, y) => [x, p.h - 1 - y]);
const turn = (p: Pic) => remap(p, p.h, p.w, (x, y) => [y, x]);
const crop = (p: Pic, x0: number, y0: number, w: number, h: number) =>
  x0 === 0 && y0 === 0 && w === p.w && h === p.h ? p : remap(p, w, h, (x, y) => [x + x0, y + y0]);
const small = (p: Pic, size: number) => {
  const k = Math.min(1, size / Math.max(p.w, p.h));
  return scale(p, p.w * k, p.h * k);
};

/* ---------- looking at a photo ---------- */

/** how alike two lists of numbers are, whatever their brightness: 1 = the same, 0 = unrelated */
export function alike(a: ArrayLike<number>, b: ArrayLike<number>) {
  let ma = 0,
    mb = 0,
    ab = 0,
    aa = 0,
    bb = 0;
  const n = a.length;
  for (let i = 0; i < n; i++) {
    ma += a[i] / n;
    mb += b[i] / n;
  }
  for (let i = 0; i < n; i++) {
    const u = a[i] - ma,
      v = b[i] - mb;
    ab += u * v;
    aa += u * u;
    bb += v * v;
  }
  return ab / Math.sqrt(aa * bb + n);
}

/** how well the picture mirrors around the upright line x = t, looking r pixels to each side */
function mirrored(p: Pic, t: number, r: number, y0 = 0, y1 = p.h) {
  const a: number[] = [],
    b: number[] = [];
  for (let y = y0; y < y1; y++)
    for (let i = 0; i < r; i++) {
      const u = (y * p.w + t + i) * 4,
        v = (y * p.w + t - 1 - i) * 4;
      for (let c = 0; c < 3; c++) {
        a.push(p.d[u + c]);
        b.push(p.d[v + c]);
      }
    }
  return alike(a, b);
}

/** the part of the photo between two of the pattern's own mirror lines (0 to 1), so that mirrored copies join without a break */
function mirrorLines(p: Pic, across: boolean): [number, number] {
  let s = small(p, 200);
  if (!across) s = turn(s);
  const n = s.w,
    r = Math.max(4, Math.round(n * 0.09)),
    score: number[] = [];
  for (let t = r; t <= n - r; t++) score[t] = mirrored(s, t, r);
  let best = -9,
    line: [number, number] = [0, 1];
  for (let a = r; a <= n - r; a++)
    for (let b = a + Math.round(n * 0.3); b <= n - r; b++) {
      const v = score[a] + score[b] + (0.5 * (b - a)) / n;
      if (v > best) {
        best = v;
        line = [a / n, b / n];
      }
    }
  return line;
}

/** the rug inside the photo as a box (0 to 1); sides where plain floor is visible start further in */
function rugBox(p: Pic) {
  const s = small(p, 110),
    { w, h } = s,
    F = 4,
    sums = Array.from({ length: F * 2 }, () => new Float64Array((w + 1) * (h + 1)));
  const lum = (x: number, y: number) => {
    const o = (clamp(y, 0, h - 1) * w + clamp(x, 0, w - 1)) * 4;
    return 0.3 * s.d[o] + 0.55 * s.d[o + 1] + 0.15 * s.d[o + 2];
  };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4,
        edge = Math.abs(lum(x + 1, y) - lum(x - 1, y)) + Math.abs(lum(x, y + 1) - lum(x, y - 1)),
        f = [s.d[o], s.d[o + 1], s.d[o + 2], edge];
      for (let k = 0; k < F * 2; k++) {
        const v = k < F ? f[k] : f[k - F] ** 2,
          i = (y + 1) * (w + 1) + x + 1;
        sums[k][i] = v + sums[k][i - 1] + sums[k][i - w - 1] - sums[k][i - w - 2];
      }
    }
  const area = (k: number, l: number, t: number, r: number, b: number) =>
    sums[k][b * (w + 1) + r] - sums[k][t * (w + 1) + r] - sums[k][b * (w + 1) + l] + sums[k][t * (w + 1) + l];
  const all = w * h;
  const stats = (l: number, t: number, r: number, b: number) => {
    const n = (r - l) * (b - t),
      m = all - n,
      inside: number[] = [],
      outside: number[] = [],
      meanIn: number[] = [],
      meanOut: number[] = [];
    for (let k = 0; k < F; k++) {
      const a = area(k, l, t, r, b),
        a2 = area(k + F, l, t, r, b),
        z = area(k, 0, 0, w, h) - a,
        z2 = area(k + F, 0, 0, w, h) - a2;
      meanIn.push(a / n);
      meanOut.push(m ? z / m : 0);
      inside.push(a2 / n - (a / n) ** 2 + 30);
      outside.push(m ? z2 / m - (z / m) ** 2 + 30 : 1);
    }
    return { n, m, inside, outside, meanIn, meanOut };
  };
  const value = (q: number[]) => {
    const { n, m, inside, outside, meanIn, meanOut } = stats(q[0], q[1], q[2], q[3]);
    /* what is left out must be much calmer than a rug, as a floor is */
    if (m && meanOut[3] > 0.3 * (meanIn[3] + 1)) return -99;
    let v = 0;
    for (let k = 0; k < F; k++) v -= (n * Math.log(inside[k]) + (m ? m * Math.log(outside[k]) : 0)) / all;
    return v;
  };
  const whole = [0, 0, w, h],
    start = value(whole);
  let box = whole,
    top = start;
  /* from several starts, because one side alone may hide the others */
  for (const first of [
    whole,
    [w * 0.15, 0, w, h * 0.85],
    [0, 0, w * 0.85, h * 0.85],
    [w * 0.15, h * 0.15, w, h],
    [0, h * 0.15, w * 0.85, h],
    [w * 0.12, h * 0.12, w * 0.88, h * 0.88],
  ]) {
    let q = first.map(Math.round),
      v = value(q);
    for (let go = true, n = 0; go && n < 12; n++) {
      go = false;
      for (let e = 0; e < 4; e++) {
        const size = e % 2 ? h : w,
          range = e < 2 ? [0, Math.round(size * 0.6)] : [Math.round(size * 0.4), size];
        for (let i = range[0]; i <= range[1]; i++) {
          const c = q.map((o, k) => (k === e ? i : o));
          if (c[2] - c[0] < w * 0.25 || c[3] - c[1] < h * 0.25) continue;
          const z = value(c);
          if (z > v + 1e-6) {
            v = z;
            q = c;
            go = true;
          }
        }
      }
    }
    if (v > top) {
      top = v;
      box = q;
    }
  }
  const floor = top - start > 0.12;
  return { floor, box: floor ? [box[0] / w, box[1] / h, box[2] / w, box[3] / h] : [0, 0, 1, 1] };
}

/** moves an edge of the box past the fringe: a pale strip of threads that all run away from the rug */
export function pastFringe(p: Pic, box: number[], side: number, sure: number): number {
  let s = small(p, 500),
    [l, t, r, b] = box;
  if (side % 2) {
    s = turn(s);
    [l, t, r, b] = [t, l, b, r];
  }
  if (side > 1) {
    s = flipX(s);
    [l, r] = [1 - r, 1 - l];
  }
  const { w, h } = s,
    y0 = Math.ceil((t + (b - t) * 0.1) * h) + 1,
    y1 = Math.floor((b - (b - t) * 0.1) * h) - 1,
    from = Math.round(l * w),
    to = Math.min(w - 3, Math.round((l + 0.24) * w)),
    lum = (x: number, y: number) =>
      s.d[(y * w + x) * 4] * 0.3 + s.d[(y * w + x) * 4 + 1] * 0.55 + s.d[(y * w + x) * 4 + 2] * 0.15;
  let end = from,
    miss = 0,
    hits = 0;
  for (let x = from; x < to && miss < w * (hits ? 0.02 : 0.07); x++) {
    let along = 0,
      across = 0,
      m = [0, 0, 0];
    for (let y = y0; y < y1; y++) {
      along += Math.abs(lum(x, y + 1) - lum(x, y - 1));
      across += Math.abs(lum(Math.min(w - 1, x + 1), y) - lum(Math.max(0, x - 1), y));
      m = m.map((v, c) => v + s.d[(y * w + x) * 4 + c] / (y1 - y0));
    }
    const pale = (m[0] + m[1] + m[2]) / 3 > 105 && Math.max(...m) - Math.min(...m) < 85;
    if (pale && along > sure * across) {
      end = x + 1;
      hits++;
      miss = 0;
    } else miss++;
  }
  if (hits < w * 0.02) return box[side];
  const v = (end + 1) / w;
  return side > 1 ? 1 - v : v;
}

/**
 * The line where the plain floor ends and the rug begins, close to a side of the box: the first sharp change of colour.
 * With no floor known yet (sure = false) only a wide plain strip counts.
 */
function exactEdge(p: Pic, box: number[], side: number, sure = true): number {
  let s = small(p, 500);
  if (side % 2) s = turn(s);
  if (side > 1) s = flipX(s);
  const { w, h } = s,
    lo = side % 2 ? box[0] : box[1],
    hi = side % 2 ? box[2] : box[3],
    y0 = Math.floor((lo + (hi - lo) * 0.15) * h),
    y1 = Math.ceil((hi - (hi - lo) * 0.15) * h),
    end = Math.round(sure ? ((side > 1 ? 1 - box[side] : box[side]) + 0.045) * w : w * 0.16),
    mean: number[][] = [],
    rough: number[] = [];
  for (let x = 0; x < end + 4; x++) {
    const m = [0, 0, 0];
    let l2 = 0;
    for (let y = y0; y < y1; y++) {
      const o = (y * w + Math.min(w - 1, x)) * 4;
      for (let c = 0; c < 3; c++) m[c] += s.d[o + c] / (y1 - y0);
      l2 += ((s.d[o] + s.d[o + 1] + s.d[o + 2]) / 3) ** 2 / (y1 - y0);
    }
    mean.push(m);
    rough.push(Math.sqrt(Math.max(0, l2 - ((m[0] + m[1] + m[2]) / 3) ** 2)));
  }
  const jump = mean.map((_, x) => (x < 3 || x > end ? 0 : Math.hypot(...[0, 1, 2].map((c) => mean[x + 3][c] - mean[x - 3][c])))),
    top = Math.max(...jump);
  let at = jump.findIndex((v) => v > top * 0.55);
  while (jump[at + 1] > jump[at]) at++;
  const plain = at > w * 0.04 && top > 70 && rough.slice(0, at - 3).every((v) => v < 16);
  if (top < 38 || at < 3 || (!sure && !plain)) return box[side];
  return side > 1 ? 1 - (at + 2) / w : (at + 2) / w;
}

/** how much of the photo's pattern is made of straight bands, upright and level */
function bands(p: Pic): [number, number] {
  const s = small(p, 120),
    part = (q: Pic) => {
      let between = 0,
        total = 0;
      for (let c = 0; c < 3; c++) {
        const cols = new Float64Array(q.w);
        let m = 0,
          m2 = 0;
        for (let y = 0; y < q.h; y++)
          for (let x = 0; x < q.w; x++) {
            const v = q.d[(y * q.w + x) * 4 + c];
            cols[x] += v / q.h;
            m += v;
            m2 += v * v;
          }
        const n = q.w * q.h;
        m /= n;
        total += m2 / n - m * m;
        for (const v of cols) between += (v - m) ** 2 / q.w;
      }
      return between / (total + 1);
    };
  return [part(s), part(turn(s))];
}

/** which side of a border photo is the rug's outer edge, when no floor is visible: the side made of bands */
function outerSide(p: Pic): Spot {
  const [v, l] = bands(p),
    q = v >= l ? p : turn(p),
    half = Math.floor(q.w / 2),
    a = bands(crop(q, 0, 0, half, q.h))[0],
    b = bands(crop(q, q.w - half, 0, half, q.h))[0],
    at = a >= b ? 0 : 1,
    /* a narrow strip of floor may still be there */
    edge = exactEdge(p, [0, 0, 1, 1], (v >= l ? 0 : 1) + at * 2, false);
  return v >= l ? { x: edge, y: 0.5 } : { x: 0.5, y: edge };
}

/** the exact middle of the medallion: where the photo mirrors best both ways */
function middle(p: Pic): Spot & { score: number } {
  const s = small(p, 130),
    find = (q: Pic) => {
      let best = -9,
        at = q.w / 2;
      for (let t = Math.round(q.w * 0.3); t <= q.w * 0.7; t++) {
        const v = mirrored(q, t, Math.round(q.w * 0.29)) - Math.abs(t / q.w - 0.5) * 0.35;
        if (v > best) {
          best = v;
          at = t;
        }
      }
      return [at / q.w, best];
    },
    [x, a] = find(s),
    [y, b] = find(turn(s));
  return { x, y, score: Math.min(a, b) };
}

/** how well the photo mirrors around an upright line in its middle, and at best around any other */
function onlyMiddle(p: Pic) {
  const s = small(p, 130),
    r = Math.round(s.w * 0.17),
    out = { middle: 0, other: 0 };
  for (let t = r; t <= s.w - r; t++) {
    const v = mirrored(s, t, r),
      d = Math.abs(t / s.w - 0.5);
    if (d < 0.09) out.middle = Math.max(out.middle, v);
    else if (d > 0.14) out.other = Math.max(out.other, v);
  }
  return out;
}

/** what a photo shows and where the important point is, found from the picture itself */
export type Look = { tag: PartTag | "cover" | "angle"; spot: Spot | null; score: number; box?: number[] };
export function look(p: Pic): Look {
  const { floor, box: found } = rugBox(p),
    open = found.map((v, i) => floor && Math.abs(v - (i > 1 ? 1 : 0)) > 0.02),
    /* one side alone is mostly a long side, which has no fringe */
    [l, t, r, b] = found.map((v, i) => {
      if (!open[i]) return v;
      const f = pastFringe(p, found, i, open.filter(Boolean).length > 1 ? 1.45 : 3);
      return f === v ? exactEdge(p, found, i) : f;
    }),
    seen = [l > 0.02, t > 0.02, r < 0.98, b < 0.98],
    n = seen.filter(Boolean).length;
  if (floor && n >= 3) return { tag: "cover", spot: null, score: n, box: found };
  /* a wall or a lot of floor on one side: the camera was looking along the rug */
  if (floor && n === 1 && Math.max(l, t, 1 - r, 1 - b) > 0.28) return { tag: "angle", spot: null, score: 0 };
  if (floor && n === 2 && seen[0] !== seen[2])
    return { tag: "corner", spot: { x: seen[0] ? l : r, y: seen[1] ? t : b }, score: 2 };
  if (floor && n === 1)
    return {
      tag: "border",
      spot: seen[0] || seen[2] ? { x: seen[0] ? l : r, y: 0.5 } : { x: 0.5, y: seen[1] ? t : b },
      score: 1,
    };
  const [v, h] = bands(p),
    m = middle(p);
  const most = Math.max(v, h),
    least = Math.min(v, h),
    single = onlyMiddle(v >= h ? p : turn(small(p, 260)));
  if ((m.score < 0.55 && most > 0.22 && most > 1.8 * least) || (most > 0.29 && least < 0.1 && single.middle < 0.75))
    return { tag: "border", spot: outerSide(p), score: Math.max(v, h) };
  /* a medallion mirrors around the middle only; a field pattern does so in many places */
  const one = onlyMiddle(p),
    two = onlyMiddle(turn(small(p, 260)));
  return { tag: "detail", spot: { x: m.x, y: m.y }, score: m.score + (one.middle - one.other + two.middle - two.other) / 4 };
}

/** the point for a photo whose kind is already known */
export function findSpot(p: Pic, tag: PartTag): Spot | null {
  if (tag === "detail") return null;
  if (tag === "centre") {
    const { x, y } = middle(p);
    return { x, y };
  }
  const seen = look(p);
  if (seen.tag === tag) return seen.spot;
  if (tag === "border") return outerSide(p);
  const [l, t, r, b] = rugBox(p).box;
  return { x: l >= 1 - r ? l : r, y: t > 1 - b ? t : b };
}

/** names a set of photos: at most one of them is the middle of the rug, the one that mirrors best */
export function lookAll(list: Look[]): Look[] {
  const field = list.filter((s) => s.tag === "detail"),
    best = field.reduce<(typeof field)[number] | null>((a, s) => (s.score > (a?.score ?? 0.3) ? s : a), null);
  return list.map((s) =>
    s === best && field.length > 1 ? { ...s, tag: "centre" as const } : s.tag === "detail" ? { ...s, spot: null } : s,
  );
}

/* ---------- putting the parts together ---------- */

/** takes out light that falls off to one side, so that repeated copies don't show a grid */
export function evenLight(p: Pic) {
  const s = small(p, 48);
  let n = 0,
    m = 0,
    xx = 0,
    yy = 0,
    xl = 0,
    yl = 0;
  for (let y = 0; y < s.h; y++)
    for (let x = 0; x < s.w; x++) {
      const o = (y * s.w + x) * 4,
        v = 0.3 * s.d[o] + 0.55 * s.d[o + 1] + 0.15 * s.d[o + 2],
        a = (x + 0.5) / s.w - 0.5,
        b = (y + 0.5) / s.h - 0.5;
      n++;
      m += v;
      xx += a * a;
      yy += b * b;
      xl += a * v;
      yl += b * v;
    }
  m /= n;
  const gx = clamp(xl / xx / m, -0.5, 0.5),
    gy = clamp(yl / yy / m, -0.5, 0.5),
    out = make(p.w, p.h);
  for (let y = 0; y < p.h; y++)
    for (let x = 0; x < p.w; x++) {
      const o = (y * p.w + x) * 4,
        k = 1 / (1 + gx * (x / p.w - 0.5) + gy * (y / p.h - 0.5));
      for (let c = 0; c < 3; c++) out.d[o + c] = p.d[o + c] * k;
      out.d[o + 3] = 255;
    }
  return out;
}

const bounce = (i: number, n: number) => {
  const k = ((i % (2 * n)) + 2 * n) % (2 * n);
  return k < n ? k : 2 * n - 1 - k;
};

const gap = (a: Pic, i: number, b: Pic, j: number) =>
  Math.abs(a.d[i] - b.d[j]) + Math.abs(a.d[i + 1] - b.d[j + 1]) + Math.abs(a.d[i + 2] - b.d[j + 2]);

/** the way through a strip of n steps where two pictures differ least. cost(step, position), positions 0 to m */
export function path(n: number, m: number, cost: (s: number, t: number) => number, slope = 2): number[] {
  const sum: Float64Array[] = [],
    from: Int8Array[] = [];
  for (let s = 0; s < n; s++) {
    sum[s] = new Float64Array(m);
    from[s] = new Int8Array(m);
    for (let t = 0; t < m; t++) {
      let best = s ? Infinity : 0,
        d = 0;
      if (s)
        for (let k = -slope; k <= slope; k++) {
          const v = t + k < 0 || t + k >= m ? Infinity : sum[s - 1][t + k] + Math.abs(k) * 4;
          if (v < best) {
            best = v;
            d = k;
          }
        }
      sum[s][t] = best + cost(s, t);
      from[s][t] = d;
    }
  }
  let t = 0;
  for (let k = 1; k < m; k++) if (sum[n - 1][k] < sum[n - 1][t]) t = k;
  const out: number[] = [];
  for (let s = n - 1; s >= 0; s--) {
    out[s] = t;
    t += from[s][t];
  }
  return out;
}

/** average colours from the outer edge inwards */
function depthProfile(p: Pic, y0: number, y1: number) {
  const out = new Float64Array(p.w * 3);
  for (let x = 0; x < p.w; x++)
    for (let y = y0; y < y1; y++) for (let c = 0; c < 3; c++) out[x * 3 + c] += p.d[(y * p.w + x) * 4 + c] / (y1 - y0);
  return out;
}

/**
 * The rug's picture: W x H pixels, with inset (a part of H) left clear at both ends for the fringe.
 * Only a quarter is put together and then mirrored, as the weaver did; the middle is laid on top at the end.
 */
export function assemble(parts: Part[], W: number, H: number, inset: number, widthFt: number, lengthFt: number): Pic {
  const top = Math.round(H * inset),
    B = H - 2 * top,
    px = B / lengthFt,
    qw = Math.ceil(W / 2),
    qh = Math.ceil(B / 2);
  /* photos hold no more detail than this, so a small rug is put together smaller and enlarged at the end */
  const most = 300;
  if (px > most * 1.05) {
    const k = most / px,
      whole = scale(assemble(parts, Math.max(8, Math.round(W * k)), Math.round(B * k), 0, widthFt, lengthFt), W, B),
      full = make(W, H);
    full.d.set(whole.d, top * W * 4);
    return full;
  }
  const real = (p: Part, k = 1) => {
    const w = ((p.spanFt || partSpan(p.pic.w, p.pic.h)) * px * k) as number;
    return scale(p.pic, w, (w * p.pic.h) / p.pic.w);
  };
  const first = (tag: PartTag) => parts.find((p) => p.tag === tag);
  const cornerPart = first("corner"),
    sideParts = parts.filter((p) => p.tag === "border"),
    fieldPart = first("detail"),
    centrePart = first("centre");

  /* a corner photo, turned so that the rug's corner is at the top left */
  let corner: Pic | null = null;
  if (cornerPart) {
    const spot = cornerPart.spot ?? findSpot(cornerPart.pic, "corner")!;
    let p = real(cornerPart),
      { x, y } = spot;
    if (x > 0.5) {
      p = flipX(p);
      x = 1 - x;
    }
    if (y > 0.5) {
      p = flipY(p);
      y = 1 - y;
    }
    const a = Math.min(p.w - 8, Math.round(x * p.w + (x > 0.005 ? px * 0.045 : 0))),
      b = Math.min(p.h - 8, Math.round(y * p.h + (y > 0.005 ? px * 0.045 : 0)));
    corner = crop(p, Math.max(0, a), Math.max(0, b), p.w - Math.max(0, a), p.h - Math.max(0, b));
  }

  /* side borders, turned so that the outer edge is on the left */
  const upright = (part: Part, k = 1) => {
    const { x, y } = part.spot ?? findSpot(part.pic, "border")!,
      out = [x, 1 - x, y, 1 - y],
      side = out.indexOf(Math.min(...out));
    let p = real(part, k);
    if (side > 1) p = turn(p);
    if (side % 2) p = flipX(p);
    const cut = Math.max(0, Math.round(Math.min(...out) * p.w + (Math.min(...out) > 0.01 ? px * 0.02 : 0)));
    return { pic: crop(p, cut, 0, p.w - cut, p.h), ends: side > 1 };
  };

  /** finds the photo's true scale and depth by comparing its bands with those in the corner photo */
  const fitSide = (part: Part) => {
    let { pic: p, ends } = upright(part);
    if (!corner) return { pic: p, ends };
    const arm = corner,
      long = depthProfile(arm, Math.floor(arm.h * 0.62), arm.h),
      wide = depthProfile(turn(arm), Math.floor(arm.w * 0.62), arm.w),
      free = !(part.spanFt && cornerPart!.spanFt);
    const thin = scale(p, p.w, 40);
    let best = 0.55,
      fit = { k: 1, off: 0 };
    for (const target of [long, wide]) {
      const n = target.length / 3;
      for (let k = free ? 0.72 : 0.94; k <= (free ? 1.4 : 1.06); k *= 1.02) {
        const s = scale(thin, p.w * k, 40),
          prof = depthProfile(s, 0, 40);
        for (let off = 0; off < px * 0.7; off += 2) {
          const m = Math.min(n - off, s.w);
          if (m < px * 0.8 || m < n * 0.45) continue;
          const v =
            alike(target.slice(off * 3, (off + m) * 3), prof.slice(0, m * 3)) * (0.9 + 0.1 * Math.min(1, m / n)) -
            Math.abs(Math.log(k)) * 0.25;
          if (v > best) {
            best = v;
            fit = { k, off };
          }
        }
      }
    }
    if (fit.k !== 1) p = upright(part, fit.k).pic;
    if (!fit.off) return { pic: p, ends };
    /* the photo starts a little inside the rug: the outermost bands come from the corner photo */
    const L = Math.floor(arm.h * 0.62),
      out = make(p.w + fit.off, p.h),
      mirror = arm.h - L;
    for (let y = 0; y < p.h; y++)
      for (let x = 0; x < out.w; x++) {
        const o = (y * out.w + x) * 4,
          inner = x >= fit.off,
          i = inner ? (y * p.w + x - fit.off) * 4 : ((L + bounce(y, mirror)) * arm.w + x) * 4,
          src = inner ? p : arm;
        for (let c = 0; c < 4; c++) out.d[o + c] = src.d[i + c];
      }
    return { pic: out, ends };
  };
  let sides = sideParts.map(fitSide);
  if (!sides.length && corner) {
    /* no photo of the side: use the ends of the corner photo */
    const cut = Math.floor(corner.h * 0.55);
    sides = [{ pic: crop(corner, 0, cut, corner.w, corner.h - cut), ends: false }];
  }
  const alongLength = (sides.find((s) => !s.ends) ?? sides[0])?.pic,
    alongWidth = (sides.find((s) => s.ends) ?? sides[0])?.pic;

  /* the field, repeated between its own mirror lines, outwards from the middle of the rug */
  let field: Pic;
  if (fieldPart) field = evenLight(real(fieldPart));
  else if (alongLength) {
    const w = Math.max(8, Math.round(alongLength.w * 0.22));
    field = crop(alongLength, alongLength.w - w, 0, w, alongLength.h);
  } else field = evenLight(real(centrePart ?? parts[0]));
  {
    const [a, b] = mirrorLines(field, true),
      [c, d] = mirrorLines(field, false);
    field = crop(
      field,
      Math.round(a * field.w),
      Math.round(c * field.h),
      Math.max(4, Math.round((b - a) * field.w)),
      Math.max(4, Math.round((d - c) * field.h)),
    );
  }
  let quarter = remap(field, qw, qh, (x, y) => [bounce(qw - 1 - x, field.w), bounce(qh - 1 - y, field.h)]);

  /** lays a side border down the left of the quarter q */
  const addSide = (q: Pic, side: Pic, end = false): { pic: Pic; seam: number[] } => {
    const [a, b] = mirrorLines(side, false);
    let strip = crop(side, 0, Math.round(a * side.h), side.w, Math.max(4, Math.round((b - a) * side.h)));
    /* a few percent longer or shorter, so that the pattern arrives in step at the corner */
    const other = corner && (end ? turn(corner) : corner);
    let bestK = 1,
      flip = false;
    if (other) {
      let best = -9;
      const cols = Math.min(other.w, side.w),
        from = Math.floor(other.h * 0.7),
        A: number[] = [];
      for (let y = from; y < other.h; y += 2)
        for (let x = 0; x < cols; x += 3) for (let c = 0; c < 3; c++) A.push(other.d[(y * other.w + x) * 4 + c]);
      for (const f of [false, true])
        for (let k = 0.92; k <= 1.08; k += 0.004) {
          const C: number[] = [];
          for (let y = from; y < other.h; y += 2) {
            const r = bounce(Math.floor((q.h - 1 - y) / k) + (f ? strip.h : 0), strip.h);
            for (let x = 0; x < cols; x += 3) for (let c = 0; c < 3; c++) C.push(strip.d[(r * strip.w + x) * 4 + c]);
          }
          const v = alike(A, C) - Math.abs(k - 1) * 0.5;
          if (v > best) {
            best = v;
            bestK = k;
            flip = f;
          }
        }
    }
    strip = scale(strip, strip.w, strip.h * bestK);
    const w = Math.min(strip.w, q.w),
      laid = remap(strip, w, q.h, (x, y) => [x, bounce(q.h - 1 - y + (flip ? strip.h : 0), strip.h)]),
      lo = Math.floor(w * 0.66),
      m = Math.max(2, w - lo);
    const seam = path(q.h, m, (s, t) => gap(laid, (s * w + lo + t) * 4, q, (s * q.w + lo + t) * 4)).map((t) => t + lo);
    return { pic: laid, seam };
  };

  /* when the ends of the rug look different from its sides, as on striped rugs, the ends come from the corner photo */
  const endPiece = (): Pic | null => {
    if (!corner || !alongWidth || sides.some((s) => s.ends)) return null;
    const t = turn(corner),
      from = Math.floor(t.h * 0.55),
      n = Math.min(t.w, alongWidth.w),
      same = alike(depthProfile(t, from, t.h).slice(0, n * 3), depthProfile(alongWidth, 0, alongWidth.h).slice(0, n * 3));
    return same < 0.45 ? crop(t, 0, from, t.w, t.h - from) : null;
  };
  if (alongLength && alongWidth) {
    const L = addSide(quarter, alongLength),
      flat = turn(quarter),
      T = addSide(flat, endPiece() ?? alongWidth, true),
      out = make(qw, qh);
    for (let y = 0; y < qh; y++)
      for (let x = 0; x < qw; x++) {
        const o = (y * qw + x) * 4;
        let src = quarter,
          i = o;
        const inL = x < L.seam[y],
          inT = y < T.seam[x];
        if (inL && (x <= y || !inT)) {
          src = L.pic;
          i = (y * L.pic.w + x) * 4;
        } else if (inT) {
          src = T.pic;
          i = (x * T.pic.w + y) * 4;
        }
        for (let c = 0; c < 4; c++) out.d[o + c] = src.d[i + c];
      }
    quarter = out;
  }

  if (corner) {
    const cw = Math.min(corner.w, qw),
      ch = Math.min(corner.h, qh),
      x0 = Math.floor(cw * 0.68),
      y0 = Math.floor(ch * 0.68),
      cost = (x: number, y: number) => gap(corner!, (y * corner!.w + x) * 4, quarter, (y * qw + x) * 4),
      right = path(ch, cw - x0, (y, t) => cost(x0 + t, y)).map((t) => t + x0),
      low = path(cw, ch - y0, (x, t) => cost(x, y0 + t)).map((t) => t + y0);
    for (let y = 0; y < ch; y++)
      for (let x = 0; x < cw; x++) {
        /* soft over a few pixels */
        const k = clamp(Math.min(right[y] - x, low[x] - y) / 3 + 0.5, 0, 1);
        if (!k) continue;
        const o = (y * qw + x) * 4,
          i = (y * corner.w + x) * 4;
        for (let c = 0; c < 3; c++) quarter.d[o + c] = quarter.d[o + c] * (1 - k) + corner.d[i + c] * k;
      }
  }

  const rug = remap(quarter, W, B, (x, y) => [Math.min(x, W - 1 - x), Math.min(y, B - 1 - y)]);

  if (centrePart && (fieldPart || alongLength)) {
    const p = evenLight(real(centrePart)),
      spot = centrePart.spot ?? findSpot(centrePart.pic, "centre")!,
      cx = Math.round(spot.x * p.w),
      cy = Math.round(spot.y * p.h),
      rx = Math.min(cx, p.w - cx) - 1,
      ry = Math.min(cy, p.h - cy) - 1,
      ox = Math.floor(W / 2) - cx,
      oy = Math.floor(B / 2) - cy,
      N = 180,
      M = 60;
    /* a way round the middle, the same in all four quarters, where the medallion runs into the field most quietly */
    const at = (s: number, t: number): [number, number] => {
      const a = (s / (N - 1)) * (Math.PI / 2),
        u = Math.cos(a),
        v = Math.sin(a),
        far = Math.min(rx / Math.max(u, 1e-6), ry / Math.max(v, 1e-6)),
        r = far * (0.62 + (0.38 * t) / (M - 1));
      return [u * r, v * r];
    };
    const seam = path(
      N,
      M,
      (s, t) => {
        const [u, v] = at(s, t);
        let sum = 0;
        for (const [a, b] of [
          [1, 1],
          [-1, 1],
          [1, -1],
          [-1, -1],
        ]) {
          const x = clamp(Math.round(cx + a * u), 0, p.w - 1),
            y = clamp(Math.round(cy + b * v), 0, p.h - 1),
            X = clamp(x + ox, 0, W - 1),
            Y = clamp(y + oy, 0, B - 1);
          sum += gap(p, (y * p.w + x) * 4, rug, (Y * W + X) * 4) / 4;
        }
        return sum + (1 - t / M) * 25;
      },
      3,
    );
    for (let y = 0; y < p.h; y++)
      for (let x = 0; x < p.w; x++) {
        const X = x + ox,
          Y = y + oy,
          u = Math.abs(x - cx),
          v = Math.abs(y - cy);
        if (X < 0 || Y < 0 || X >= W || Y >= B || u > rx || v > ry) continue;
        const s = Math.round((Math.atan2(v, u) / (Math.PI / 2)) * (N - 1)),
          [a, b] = at(s, seam[s]),
          k = clamp((Math.hypot(a, b) - Math.hypot(u, v)) / 3 + 0.5, 0, 1);
        if (!k) continue;
        const o = (Y * W + X) * 4,
          i = (y * p.w + x) * 4;
        for (let c = 0; c < 3; c++) rug.d[o + c] = rug.d[o + c] * (1 - k) + p.d[i + c] * k;
      }
  }

  const out = make(W, H);
  out.d.set(rug.d, top * W * 4);
  return out;
}
