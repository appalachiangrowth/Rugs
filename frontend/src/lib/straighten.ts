import {
  blur,
  alignBorder,
  clamp,
  closeBorder,
  continueBorder,
  crisp,
  edging,
  evenLight,
  findNote,
  mirror,
  patch,
  pick,
  pickSharp,
  sharpTwins,
  straightBands,
  small,
  tidy,
  type Pic,
  type Spot,
} from "./compose";

/**
 * Makes a straight picture, seen from above, from one ordinary photo of a rug on the floor.
 *   1. findRug: where are the four edges of the rug?
 *   2. straighten: every point of the finished picture is taken from its place in the photo.
 *   3. compose.ts: only what the photo doesn't show is filled in (corners outside the picture, a sheet of paper on the rug).
 */

export type Quad = Spot[];

/** the edges as straight lines, in parts of the photo: x of the long sides at the top and bottom of the photo, y of the ends at its left and right */
type Lines = { l0: number; l1: number; r0: number; r1: number; t0: number; t1: number; b0: number; b1: number };
const NAMES = ["l0", "l1", "r0", "r1", "t0", "t1", "b0", "b1"] as const;

export type Found = {
  /** far left, far right, near right, near left; may lie outside the photo (0..1) */
  quad: Quad;
  lines: Lines;
  /** which edges are really in the photo */
  sees: { left: boolean; right: boolean; far: boolean; near: boolean };
  /** 0..2: how clearly rug and floor are told apart */
  score: number;
};

/* ---------- 1. the edges ---------- */

/** for every pixel: more like the rug (above 0) or more like the floor (below 0), judged by colour */
function rugLike(bin: Uint16Array, fg: Uint8Array, bg: Uint8Array, w: number, h: number) {
  const N = [16, 32, 32],
    table = (m: Uint8Array) => {
      let t = new Float32Array(16 * 1024);
      for (let i = 0; i < bin.length; i++) if (m[i]) t[bin[i]]++;
      const s = [1024, 32, 1];
      for (let a = 0; a < 3; a++) {
        const o = new Float32Array(t.length);
        for (let i = 0; i < t.length; i++) {
          const k = Math.floor(i / s[a]) % N[a];
          o[i] = (t[i] * 2 + (k ? t[i - s[a]] : t[i]) + (k < N[a] - 1 ? t[i + s[a]] : t[i])) / 4;
        }
        t = o;
      }
      const sum = t.reduce((a, b) => a + b, 0) || 1;
      return t.map((v) => v / sum);
    },
    F = table(fg),
    B = table(bg),
    r = new Float32Array(w * h);
  for (let i = 0; i < r.length; i++) r[i] = clamp(Math.log((F[bin[i]] + 2e-5) / (B[bin[i]] + 2e-5)), -3, 3);
  return blur(r, w, h, 1);
}

/** the colour of every pixel as light, red-green and yellow-blue, in steps */
function bins(p: Pic) {
  const o = new Uint16Array(p.w * p.h),
    lin = (v: number) => ((v /= 255), v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92),
    f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  for (let i = 0; i < o.length; i++) {
    const r = lin(p.d[i * 4]),
      g = lin(p.d[i * 4 + 1]),
      b = lin(p.d[i * 4 + 2]),
      X = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505),
      Y = f(0.2126 * r + 0.7152 * g + 0.0722 * b),
      Z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089);
    o[i] =
      clamp(Math.floor(((116 * Y - 16) * 2.55) / 16), 0, 15) * 1024 +
      clamp(Math.floor((500 * (X - Y) + 128) / 8), 0, 31) * 32 +
      clamp(Math.floor((200 * (Y - Z) + 128) / 8), 0, 31);
  }
  return o;
}

/** the part of row y (0..h) between the four lines */
function row(q: number[], y: number, w: number, h: number): [number, number] {
  const a = y / h;
  let lo = (q[0] + (q[1] - q[0]) * a) * w,
    hi = (q[2] + (q[3] - q[2]) * a) * w;
  for (const [y0, y1, below] of [
    [q[4], q[5], true],
    [q[6], q[7], false],
  ] as [number, number, boolean][]) {
    const s = ((y1 - y0) * h) / w;
    if (Math.abs(s) < 1e-6) {
      if (below ? y < y0 * h : y > y0 * h) return [0, 0];
      continue;
    }
    const x = (y - y0 * h) / s;
    if (s > 0 === below) hi = Math.min(hi, x);
    else lo = Math.max(lo, x);
  }
  lo = clamp(lo, 0, w);
  return [Math.floor(lo), Math.floor(Math.max(lo, clamp(hi, 0, w)))];
}

const STARTS = [
  [0.25, -0.1, 0.75, 1.1, 0.05, 0.05, 0.97, 0.97],
  [0.05, -0.2, 0.95, 1.2, -0.03, -0.03, 1.03, 1.03],
  [0.4, 0, 0.6, 1, 0, 0, 1.03, 1.03],
  [0.15, -0.2, 0.85, 1.2, -0.03, -0.03, 1.03, 1.03],
  [0.12, 0.05, 0.88, 0.95, 0.08, 0.08, 0.92, 0.92],
  [0.11, -0.43, 0.89, 1.43, -0.03, -0.03, 1.03, 1.03],
];
const MOVES = [[0], [1], [2], [3], [4, 5], [6, 7], [4], [5], [6], [7], [0, 1], [2, 3]];

/** the four lines with the most rug between them */
function fit(r: Float32Array, w: number, h: number): number[] {
  const sum = new Float64Array(h * (w + 1));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) sum[y * (w + 1) + x + 1] = sum[y * (w + 1) + x] + r[y * w + x];
  const value = (q: number[]) => {
    const [l0, l1, r0, r1, t0, t1, b0, b1] = q;
    if (l1 > l0 + 0.03 || r1 < r0 - 0.03 || r0 - l0 < 0.1 || b0 - t0 < 0.4) return -Infinity;
    if (l0 < -0.3 || r0 > 1.3 || l1 < -0.7 || r1 > 1.7 || Math.min(t0, t1) < -0.05 || Math.max(b0, b1) > 1.05) return -Infinity;
    let v = 0;
    for (let y = 0; y < h; y++) {
      const [a, b] = row(q, y, w, h);
      v += sum[y * (w + 1) + b] - sum[y * (w + 1) + a];
    }
    return v;
  };
  let best: number[] = [],
    most = -Infinity;
  for (const start of STARTS) {
    let q = start,
      v = value(q);
    for (const d of [0.12, 0.06, 0.03, 0.015, 0.007, 0.003])
      for (let turn = 0; turn < 12; turn++) {
        let better = false;
        for (const move of MOVES)
          for (const s of [d, -d]) {
            const n = q.slice();
            for (const i of move) n[i] += s;
            const z = value(n);
            if (z > v + 1e-6) ((q = n), (v = z), (better = true));
          }
        if (!better) break;
      }
    if (v > most) ((most = v), (best = q));
  }
  return best;
}

const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const line = (a: number[], b: number[]) => cross([a[0], a[1], 1], [b[0], b[1], 1]);
const meet = (a: number[], b: number[]) => {
  const q = cross(a, b);
  return { x: q[0] / q[2], y: q[1] / q[2] };
};
const quadOf = ({ l0, l1, r0, r1, t0, t1, b0, b1 }: Lines): Quad => {
  const L = line([l0, 0], [l1, 1]),
    R = line([r0, 0], [r1, 1]),
    T = line([0, t0], [1, t1]),
    B = line([0, b0], [1, b1]);
  return [meet(L, T), meet(R, T), meet(R, B), meet(L, B)];
};

function look(p: Pic) {
  const s = small(p, 420),
    { w, h } = s,
    bin = bins(s),
    make = (f: (x: number, y: number) => boolean) =>
      Uint8Array.from({ length: w * h }, (_, i) => (f((i % w) / w, Math.floor(i / w) / h) ? 1 : 0)),
    middle = make((x, y) => Math.abs(x - 0.5) < 0.12 + 0.18 * y && y > 0.15);
  let best = { score: -1, q: [] as number[], r: new Float32Array(0) };
  /* the floor is somewhere at the edge of the photo: try the likely places, and keep what tells rug and floor apart best */
  for (const floor of [
    make((x, y) => ((x < 0.05 || x > 0.95) && y < 0.45) || (y < 0.03 && (x < 0.12 || x > 0.88))),
    make((x, y) => (x < 0.05 || x > 0.95) && y < 0.12),
    make((x, y) => x < 0.04 && y < 0.25),
    make((x, y) => x > 0.96 && y < 0.25),
    make((x, y) => x < 0.03 || x > 0.97 || y < 0.03 || y > 0.97),
  ]) {
    let fg = middle,
      bg = floor,
      q: number[] = [],
      r = new Float32Array(0);
    for (let turn = 0; turn < 4; turn++) {
      r = rugLike(bin, fg, bg, w, h) as Float32Array<ArrayBuffer>;
      q = fit(r, w, h);
      const f = new Uint8Array(w * h),
        b = new Uint8Array(w * h).fill(1);
      let left = 0;
      for (let y = 0; y < h; y++) {
        const [a, e] = row(q, y, w, h);
        for (let x = a + (a > 0 ? 3 : 0); x < e - (e < w ? 3 : 0); x++) f[y * w + x] = 1;
        for (let x = Math.max(0, a - 3); x < Math.min(w, e + 3) && e > a; x++) b[y * w + x] = 0;
      }
      for (const v of b) left += v;
      fg = f;
      if (left < 60) break;
      bg = b;
    }
    let inn = 0,
      good = 0,
      out = 0,
      bad = 0;
    for (let y = 0; y < h; y++) {
      const [a, e] = row(q, y, w, h);
      for (let x = 0; x < w; x++) {
        const v = r[y * w + x];
        if (x >= a && x < e) (inn++, v > 0 && good++);
        else (out++, v < 0 && bad++);
      }
    }
    const score = good / Math.max(1, inn) + (out > 60 ? bad / out : 0);
    if (score > best.score + 0.004) best = { score, q, r };
  }
  return { ...best, w, h };
}

/** finds the rug in a photo; null when no rug with a floor around it can be made out */
export function findRug(p: Pic): Found | null {
  const { q, score, w, h } = look(p);
  if (score < 1.83) return null;
  const lines = Object.fromEntries(NAMES.map((n, i) => [n, q[i]])) as Lines;
  /* an edge counts as seen when enough of it lies in the photo */
  const long = (a: number, b: number) => {
      let n = 0;
      for (let y = 0; y < h; y++) {
        const x = a + ((b - a) * y) / h,
          t = q[4] + (q[5] - q[4]) * x;
        if (x > 0.012 && x < 0.988 && y / h > t) n++;
      }
      return n / h > 0.1;
    },
    mid = (a: number, b: number) => (a + b) / 2;
  const sees = {
    left: long(q[0], q[1]),
    right: long(q[2], q[3]),
    far: mid(q[4], q[5]) > 0.012,
    near: mid(q[6], q[7]) < 0.99,
  };
  /* a whole rug gets narrower towards the far end, or lies in the photo with all its edges; anything else is a close-up */
  const narrowing = (q[3] - q[1]) / (q[2] - q[0]);
  if (narrowing < 1.6 && !(sees.left && sees.right && sees.far && sees.near)) return null;
  return { quad: quadOf(lines), lines, score, sees };
}

/* ---------- 2. straightening ---------- */

type H = number[];
/** the change of view that brings the unit square onto four points */
export function squareTo(q: Quad): H {
  const [a, b, c, d] = q,
    dx1 = b.x - c.x,
    dx2 = d.x - c.x,
    sx = a.x - b.x + c.x - d.x,
    dy1 = b.y - c.y,
    dy2 = d.y - c.y,
    sy = a.y - b.y + c.y - d.y,
    det = dx1 * dy2 - dx2 * dy1,
    g = (sx * dy2 - dx2 * sy) / det,
    h = (dx1 * sy - sx * dy1) / det;
  return [b.x - a.x + g * b.x, d.x - a.x + h * d.x, a.x, b.y - a.y + g * b.y, d.y - a.y + h * d.y, a.y, g, h, 1];
}
const go = (m: H, u: number, v: number): Spot => {
  const k = m[6] * u + m[7] * v + m[8];
  return { x: (m[0] * u + m[1] * v + m[2]) / k, y: (m[3] * u + m[4] * v + m[5]) / k };
};

/** phones: the photo is about as high as the distance to it */
const FOCAL = 1.05;

/** a typed shape below this part of what the photo shows can't be right, whatever the lens */
export const TOO_SHORT = 0.6;

type Place = (u: number, v: number) => Spot;

/** a small straight picture for measuring: colours, and which places the photo shows */
function draft(p: Pic, place: Place, W: number, H: number) {
  const d = new Float32Array(W * H * 3),
    ok = new Uint8Array(W * H),
    c = [0, 0, 0];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const q = place((x + 0.5) / W, (y + 0.5) / H);
      if (q.x < 0 || q.y < 0 || q.x > 1 || q.y > 1 || !pick(p, null, q.x * p.w - 0.5, q.y * p.h - 0.5, c)) continue;
      const i = y * W + x;
      ok[i] = 1;
      for (let k = 0; k < 3; k++) d[i * 3 + k] = c[k];
    }
  return { d, ok, W, H };
}
type Draft = ReturnType<typeof draft>;

/** how alike the picture and a changed copy of it are (-1..1), and on how much of it that can be judged */
function alike({ d, ok, W, H }: Draft, to: (x: number, y: number) => [number, number], y0 = 0, y1 = H) {
  let n = 0,
    a = 0,
    b = 0,
    aa = 0,
    bb = 0,
    ab = 0;
  for (let y = y0; y < y1; y++)
    for (let x = 0; x < W; x++) {
      if (!ok[y * W + x]) continue;
      const [u, v] = to(x, y);
      if (u < 0 || v < 0 || u >= W || v >= H || !ok[v * W + u]) continue;
      for (let c = 0; c < 3; c++) {
        const e = d[(y * W + x) * 3 + c],
          f = d[(v * W + u) * 3 + c];
        n++;
        a += e;
        b += f;
        aa += e * e;
        bb += f * f;
        ab += e * f;
      }
    }
  return { q: n ? (ab - (a * b) / n) / Math.sqrt(Math.max(1, (aa - (a * a) / n) * (bb - (b * b) / n))) : 0, n: n / (3 * W * H) };
}

/** light differences between far and near taken out, so that patterns can be compared */
function flatLight(s: Draft, size = 0.12) {
  const { d, ok, W, H } = s,
    k = Float32Array.from(ok),
    n = blur(k, W, H, W * size);
  for (let c = 0; c < 3; c++) {
    const v = new Float32Array(W * H);
    for (let i = 0; i < v.length; i++) v[i] = d[i * 3 + c] * k[i];
    const m = blur(v, W, H, W * size);
    for (let i = 0; i < v.length; i++) d[i * 3 + c] -= n[i] > 0.01 ? m[i] / n[i] : 0;
  }
  return s;
}

/** how much of the pattern runs straight across or along: highest when the rug lies square in the picture */
function straightness(s: Draft) {
  const { d, ok, W, H } = s;
  let all = 0,
    n = 0,
    part = 0;
  for (let i = 0; i < ok.length; i++) if (ok[i]) (n++, (all += d[i * 3] ** 2 + d[i * 3 + 1] ** 2 + d[i * 3 + 2] ** 2));
  for (const upright of [true, false])
    for (let i = 0; i < (upright ? W : H); i++) {
      const m = [0, 0, 0];
      let k = 0;
      for (let j = 0; j < (upright ? H : W); j++) {
        const o = upright ? j * W + i : i * W + j;
        if (!ok[o]) continue;
        k++;
        for (let c = 0; c < 3; c++) m[c] += d[o * 3 + c];
      }
      if (k > (upright ? H : W) * 0.3) part += (m[0] ** 2 + m[1] ** 2 + m[2] ** 2) / k;
    }
  return n ? part / all : 0;
}

/** the mean colour of every line of a strip */
function profile(s: Draft, x0: number, x1: number, upright: boolean) {
  const n = upright ? s.W : s.H,
    out: (number[] | null)[] = [];
  for (let i = 0; i < n; i++) {
    const m = [0, 0, 0];
    let k = 0;
    for (let j = Math.floor(x0); j < x1; j++) {
      const o = upright ? j * s.W + i : i * s.W + j;
      if (!s.ok[o]) continue;
      k++;
      for (let c = 0; c < 3; c++) m[c] += s.d[o * 3 + c];
    }
    out.push(k > (x1 - x0) * 0.25 ? m.map((v) => v / k) : null);
  }
  return out;
}

function sameLine(a: (number[] | null)[], b: (number[] | null)[]) {
  let n = 0,
    s = [0, 0, 0, 0, 0];
  for (let i = 0; i < a.length; i++) {
    const e = a[i],
      f = b[i];
    if (!e || !f) continue;
    for (let c = 0; c < 3; c++) {
      n++;
      s = [s[0] + e[c], s[1] + f[c], s[2] + e[c] * e[c], s[3] + f[c] * f[c], s[4] + e[c] * f[c]];
    }
  }
  return n < a.length * 1.5
    ? -1
    : (s[4] - (s[0] * s[1]) / n) / Math.sqrt(Math.max(1, (s[2] - s[0] ** 2 / n) * (s[3] - s[1] ** 2 / n)));
}

/** wide phone lenses bend straight lines: how strongly, so that the edges of the rug become straight again */
function bend(p: Pic, f: Found) {
  const { r, w, h } = look(p),
    { lines: q } = f,
    cut = (at: (t: number) => [number, number], reach: number) => {
      /* the best place to change from floor to rug, along a short way across the edge */
      let sum = 0,
        best = 0,
        k = 0;
      for (let t = -reach; t <= reach; t++) {
        const [x, y] = at(t).map(Math.round);
        if (x < 0 || y < 0 || x >= w || y >= h) return null;
        sum += -r[y * w + x];
        if (sum > best) ((best = sum), (k = t + 0.5));
      }
      return best > 2 && k < reach - 1 ? k : null;
    },
    left: Spot[] = [],
    right: Spot[] = [],
    far: Spot[] = [],
    R = Math.round(w * 0.05);
  const t = (x: number) => q.t0 + (q.t1 - q.t0) * x;
  for (let y = 0; y < h; y += 2) {
    const xl = q.l0 + ((q.l1 - q.l0) * y) / h,
      xr = q.r0 + ((q.r1 - q.r0) * y) / h;
    for (const [x, side, list] of [
      [xl, 1, left],
      [xr, -1, right],
    ] as [number, number, Spot[]][]) {
      if (y / h < t(x) + 0.03) continue;
      const k = cut((e) => [x * w + e * side, y], R);
      if (k !== null) list.push({ x: x + (k * side) / w, y: y / h });
    }
  }
  if (f.sees.far) {
    const a = f.quad[0].x,
      b = f.quad[1].x;
    for (let x = Math.max(0.01, a + 0.02) * w; x < Math.min(0.99, b - 0.02) * w; x += 2) {
      const k = cut((e) => [x, t(x / w) * h + e], Math.round(h * 0.04));
      if (k !== null) far.push({ x: x / w, y: t(x / w) + k / h });
    }
  }
  const ratio = p.h / p.w,
    plain = (s: Spot, k: number): Spot => {
      const x = s.x - 0.5,
        y = (s.y - 0.5) * ratio,
        g = 1 + k * (x * x + y * y);
      return { x: 0.5 + x * g, y: 0.5 + (y * g) / ratio };
    },
    /** a straight line through points, without the ones that lie off */
    through = (list: Spot[], upright: boolean) => {
      let use = list,
        m = 0,
        b = 0,
        e = 0;
      for (let turn = 0; turn < 4; turn++) {
        let s = [0, 0, 0, 0];
        for (const o of use) {
          const [x, y] = upright ? [o.y, o.x] : [o.x, o.y];
          s = [s[0] + x, s[1] + y, s[2] + x * x, s[3] + x * y];
        }
        const n = use.length;
        m = (n * s[3] - s[0] * s[1]) / (n * s[2] - s[0] ** 2);
        b = (s[1] - m * s[0]) / n;
        const off = (o: Spot) => Math.abs((upright ? o.x : o.y) - m * (upright ? o.y : o.x) - b);
        const all = list.map(off).sort((x, y) => x - y),
          limit = Math.max(0.002, all[Math.floor(all.length * 0.6)] * 2.5);
        use = list.filter((o) => off(o) < limit);
        e = list.reduce((x, o) => x + Math.min(off(o), 0.02), 0) / list.length;
      }
      return { m, b, e };
    },
    sides: [Spot[], boolean][] = (
      [
        [left, true],
        [right, true],
        [far, false],
      ] as [Spot[], boolean][]
    ).filter((o) => o[0].length > 25);
  let k = 0,
    least = Infinity;
  if (f.sees.far && sides.length === 3)
    for (let c = 0; c <= 0.3; c += 0.02) {
      const e =
        sides.reduce(
          (v, [list, up]) =>
            v +
            through(
              list.map((o) => plain(o, c)),
              up,
            ).e,
          0,
        ) +
        c * 0.0015;
      if (e < least) ((least = e), (k = c));
    }
  /* the edges again, now measured exactly */
  const l =
      left.length > 25
        ? through(
            left.map((o) => plain(o, k)),
            true,
          )
        : null,
    rr =
      right.length > 25
        ? through(
            right.map((o) => plain(o, k)),
            true,
          )
        : null,
    tt =
      far.length > 25
        ? through(
            far.map((o) => plain(o, k)),
            false,
          )
        : null,
    lines: Lines = { ...q };
  if (l) ((lines.l0 = l.b), (lines.l1 = l.b + l.m));
  if (rr) ((lines.r0 = rr.b), (lines.r1 = rr.b + rr.m));
  if (tt) ((lines.t0 = tt.b), (lines.t1 = tt.b + tt.m));
  /* the near end lies where the middle of it is */
  const nx = clamp((f.quad[2].x + f.quad[3].x) / 2, 0.2, 0.8),
    slope = f.sees.near ? q.b1 - q.b0 : 0,
    y = f.sees.near ? q.b0 + (q.b1 - q.b0) * nx : 1,
    n = plain({ x: nx, y }, k);
  lines.b0 = n.y - slope * nx;
  lines.b1 = lines.b0 + slope;
  const real = (s: Spot): Spot => {
    /* back into the photo as it is */
    const x = s.x - 0.5,
      yy = (s.y - 0.5) * ratio,
      R = Math.hypot(x, yy);
    let d = R;
    for (let i = 0; i < 12; i++) d = R / (1 + k * d * d);
    const g = R ? d / R : 1;
    return { x: 0.5 + x * g, y: 0.5 + (yy * g) / ratio };
  };
  /* what is left of the curve at the far end */
  const bow = far.map((o) => plain(o, k));
  return { k, lines, real, bow };
}

export type Result = { pic: Pic; note: string };

/** the place in the photo for every point of the straight rug */
function layout(p: Pic, f: Found, widthFt: number, lengthFt: number) {
  const { k, lines, real, bow } = bend(p, f),
    say: Record<string, unknown> = { k };
  if (f.sees.far) {
    /* all four edges are known: that alone gives the true shape */
    const q = quadOf(lines),
      m = squareTo(q);
    /* the curve of the far end, in parts of the length */
    const inv = invert(m),
      N = 24,
      dev = new Float32Array(N),
      got = new Float32Array(N);
    for (const o of bow) {
      const t = go(inv, o.x, o.y),
        i = Math.floor(t.x * N);
      if (i < 0 || i >= N || Math.abs(t.y) > 0.09) continue;
      dev[i] += t.y;
      got[i]++;
    }
    const line = dev.map((v, i) => (got[i] ? v / got[i] : 0)),
      weight = got.map((v) => (v ? 1 : 0)),
      any = weight.some((v) => v),
      even = any ? smooth(line, weight, 3) : line,
      at = (u: number) => {
        const x = clamp(u * N - 0.5, 0, N - 1.001),
          i = Math.floor(x);
        return even[i] + (even[i + 1] - even[i]) * (x - i);
      };
    /* both ends of a rug have the same border: from that, how the length has to be divided */
    const place =
      (a: number, c0: number, c1: number): Place =>
      (u, v) => {
        const t = c0 + (1 - c0 - c1) * (v + a * v * (1 - v));
        return real(go(m, u, t + at(u) * (1 - t) ** 2));
      };
    const W = 90,
      H = Math.round((W * lengthFt) / widthFt),
      D = Math.round(W * 0.34);
    /* measured once, finely, then read at many spacings */
    const fine = draft(p, place(0, 0, 0), 60, 700),
      lineAt = profile(fine, 60 * 0.22, 60 * 0.78, false),
      read = (a: number, c0: number, c1: number, y: number) => {
        const v = (y + 0.5) / H,
          t = c0 + (1 - c0 - c1) * (v + a * v * (1 - v));
        return t > 1 ? null : lineAt[clamp(Math.round(t * 700 - 0.5), 0, 699)];
      };
    let best = { q: -Infinity, a: 0, c0: 0, c1: 0 };
    for (let a = -0.4; a <= 0.4; a += 0.02)
      for (let c0 = 0; c0 <= 0.04; c0 += 0.005)
        for (let c1 = f.sees.near ? 0 : -0.05; c1 <= 0.015; c1 += 0.005) {
          const A: (number[] | null)[] = [],
            B: (number[] | null)[] = [];
          for (let y = 0; y < D; y++) (A.push(read(a, c0, c1, y)), B.push(read(a, c0, c1, H - 1 - y)));
          const v = sameLine(A, B) - Math.abs(a) * 0.12 - c0 * 0.6 - Math.abs(c1) * 1.5;
          if (v > best.q) best = { q: v, a, c0, c1 };
        }
    if (best.q < 0.35) best = { q: best.q, a: 0, c0: 0, c1: 0 };
    Object.assign(say, best);
    const even2 = evenEnds(p, place(best.a, best.c0, best.c1), lengthFt / widthFt);
    return { place: even2.place, say, extra: { ends: even2.fits } };
  }
  return { ...open(p, f, lines, real, widthFt, lengthFt), say };
}

/**
 * The near end is large and exact in the photo, the far end small and often bent. Both have the same border, so the far end is laid
 * out like the near one: in strips from left to right, with one smooth curve through all of them.
 */
function evenEnds(p: Pic, place: Place, L: number) {
  const W = 160,
    H = Math.round(W * L),
    s = draft(p, place, W, H),
    n = 11,
    D = Math.round(W * 0.36),
    shift = (v: number, c: number[]) => (v >= 0.5 ? v : v + (1 - 2 * v) ** 2 * (c[0] + c[1] * v)),
    got: { u: number; c: number[]; q: number }[] = [];
  for (let k = 0; k < n; k++) {
    const x0 = (k * W) / n,
      line = profile(s, x0, x0 + W / n, false),
      B = line.slice(H - D).reverse();
    if (B.filter((b) => b).length < D * 0.8) continue;
    let best = { q: -Infinity, c: [0, 0] };
    for (let a = -0.015; a <= 0.1; a += 0.004)
      for (let b = -0.5; b <= 0.5; b += 0.05) {
        const A: (number[] | null)[] = [];
        for (let y = 0; y < D; y++) A.push(line[clamp(Math.round(shift((y + 0.5) / H, [a, b]) * H - 0.5), 0, H - 1)]);
        const q = sameLine(A, B) - Math.abs(b) * 0.06 - Math.abs(a) * 0.5;
        if (q > best.q) best = { q, c: [a, b] };
      }
    got.push({ u: (k + 0.5) / n, ...best });
  }
  const use = got.filter((g) => g.q > 0.4);
  if (use.length < 4) return { place, fits: 0 };
  /* a parabola through the strips, twice, the second time without those that lie off */
  const curve = (i: number) => {
    let w = use.map((g) => g.q),
      c = [0, 0, 0];
    for (let turn = 0; turn < 4; turn++) {
      const m = [0, 0, 0, 0, 0],
        t = [0, 0, 0];
      use.forEach((g, k) => {
        const x = g.u - 0.5;
        for (let e = 0; e < 5; e++) m[e] += w[k] * x ** e;
        for (let e = 0; e < 3; e++) t[e] += w[k] * g.c[i] * x ** e;
      });
      m[4] += 0.002;
      const inv = invert([m[0], m[1], m[2], m[1], m[2], m[3], m[2], m[3], m[4]]),
        det = m[0] * inv[0] + m[1] * inv[3] + m[2] * inv[6];
      c = [0, 1, 2].map((e) => (inv[e * 3] * t[0] + inv[e * 3 + 1] * t[1] + inv[e * 3 + 2] * t[2]) / det);
      const at = (u: number) => c[0] + c[1] * (u - 0.5) + c[2] * (u - 0.5) ** 2;
      w = use.map((g) => g.q / (1 + ((g.c[i] - at(g.u)) / (i ? 0.08 : 0.008)) ** 2));
    }
    return (u: number) => c[0] + c[1] * (u - 0.5) + c[2] * (u - 0.5) ** 2;
  };
  const a = curve(0),
    b = curve(1);
  return { place: ((u, v) => place(u, shift(v, [a(u), b(u)]))) as Place, fits: use.reduce((v, g) => v + g.q, 0) / use.length };
}

/**
 * Makes the lines of the border really straight. A rug never lies quite flat, and hand-woven borders wander a little: short pieces of
 * the border, all along it, are compared with their average and moved until they agree. In between, the rug follows smoothly.
 */
function trueLines(p: Pic, place: Place, L: number, upright: boolean): Place {
  const size = 280,
    along = Math.round(upright ? size * L : size),
    deep = Math.round(upright ? size : size * L),
    n = Math.round((upright ? L : 1) * 26),
    gap = 0.036 * size,
    K = 9,
    half = Math.round(size * 0.038),
    reach = Math.round(size * 0.03),
    wide = (along / n) * 0.9,
    /* knots across: from one edge inwards, then from the other */
    knots = Array.from({ length: 2 * K }, (_, k) => (k < K ? gap * (k + 0.45) : deep - gap * (2 * K - 1 - k + 0.45)));
  let move = new Float32Array(n * 2 * K),
    /* how many knots from each edge belong to the border; the middle of the rug is never bent */
    border = [K, K];
  const shift = (field: Float32Array, a: number, t: number) => {
    const x = clamp(a * n - 0.5, 0, n - 1.001),
      i = Math.floor(x),
      f = x - i,
      d = t * deep;
    let k = 0;
    while (k < 2 * K - 2 && knots[k + 1] < d) k++;
    const g = clamp((d - knots[k]) / (knots[k + 1] - knots[k]), 0, 1),
      at = (j: number, m: number) => field[j * 2 * K + m];
    return ((at(i, k) * (1 - f) + at(i + 1, k) * f) * (1 - g) + (at(i, k + 1) * (1 - f) + at(i + 1, k + 1) * f) * g) / deep;
  };
  const by =
    (field: Float32Array): Place =>
    (u, v) =>
      upright ? place(u + shift(field, v, u), v) : place(u, v + shift(field, u, v));
  for (let turn = 0; turn < 5; turn++) {
    const s = draft(p, by(move), size, Math.round(size * L));
    /* a sheet of paper on the rug says nothing about its lines */
    for (let i = 0; i < s.ok.length; i++) {
      const [a, b, c] = [s.d[i * 3], s.d[i * 3 + 1], s.d[i * 3 + 2]];
      if (Math.min(a, b, c) > 165 && c >= a - 6) s.ok[i] = 0;
    }
    flatLight(s, 0.1);
    const lines = Array.from({ length: n }, (_, k) => {
      const m = ((k + 0.5) * along) / n;
      return profile(s, Math.max(0, m - wide), Math.min(along, m + wide), upright);
    });
    const own = (k: number, d: number) => {
        /* near the corners the border of the other side begins */
        const from = Math.min(((k + 0.5) * along) / n, along - ((k + 0.5) * along) / n);
        return Math.min(d, deep - d) < from + size * 0.01;
      },
      mean = Array.from({ length: deep }, (_, d) => {
        const m = [0, 0, 0];
        let c = 0;
        for (let k = 0; k < n; k++) {
          const v = lines[k][d];
          if (!v || !own(k, d)) continue;
          c++;
          for (let e = 0; e < 3; e++) m[e] += v[e];
        }
        return c > n * 0.2 ? m.map((v) => v / c) : null;
      }),
      found = new Float32Array(n * 2 * K),
      sure = new Float32Array(n * 2 * K);
    for (let k = 0; k < n; k++)
      for (let m = 0; m < 2 * K; m++) {
        const c = Math.round(knots[m]);
        if (!lines[k][Math.max(0, c - half)] || !lines[k][Math.min(deep - 1, c + half)]) continue;
        if (!own(k, c) || (m < K ? m : 2 * K - 1 - m) >= border[m < K ? 0 : 1]) continue;
        const score: number[] = [];
        let top = -1;
        const A: (number[] | null)[] = [];
        for (let d = c - half; d <= c + half; d++) A.push(mean[d] ?? null);
        for (let e = -reach; e <= reach; e++) {
          const B: (number[] | null)[] = [];
          for (let d = c - half; d <= c + half; d++) B.push(lines[k][d + e] ?? null);
          const q = sameLine(A, B) - 0.006 * Math.abs(e);
          score.push(q);
          if (top < 0 || q > score[top]) top = score.length - 1;
        }
        const q = score[top];
        if (q < 0.45 || top === 0 || top === score.length - 1) continue;
        const a = score[top - 1],
          b = score[top + 1],
          bend = a + b - 2 * q;
        found[k * 2 * K + m] = top - reach + (bend < -1e-6 ? clamp((a - b) / (2 * bend), -0.5, 0.5) : 0);
        sure[k * 2 * K + m] = (q - 0.4) ** 1.5;
      }
    if (!turn) {
      /* a line of the border is there all along the side; the edge of a medallion only for a part of it */
      border = [0, 1].map((side) => {
        const clear: number[] = [];
        for (let m = 0; m < K; m++) {
          const j = side ? 2 * K - 1 - m : m;
          let yes = 0,
            all = 0;
          for (let k = 0; k < n; k++) {
            if (!own(k, Math.round(knots[j])) || !lines[k][Math.round(knots[j])]) continue;
            all++;
            if (sure[k * 2 * K + j] > 0.12) yes++;
          }
          /* and it is the same all along: the average keeps the contrast that the single pieces have */
          const from = Math.round(knots[j]) - half,
            spread2 = (v: (number[] | null)[]) => {
              const u = v.slice(Math.max(0, from), from + 2 * half + 1).filter((o) => o !== null);
              let q = 0;
              for (let c = 0; c < 3; c++) {
                const e = u.reduce((x, o) => x + o[c], 0) / Math.max(1, u.length);
                q += u.reduce((x, o) => x + (o[c] - e) ** 2, 0) / Math.max(1, u.length);
              }
              return q;
            };
          let single = 0,
            count = 0;
          for (let k = 0; k < n; k++) if (own(k, Math.round(knots[j]))) ((single += spread2(lines[k])), count++);
          const same = (spread2(mean) * count) / Math.max(1, single);
          clear.push(all > n * 0.25 && yes > all * 0.7 && same > 0.42 ? same : 0);
        }
        /* the last clear line is the frame round the middle of the rug */
        for (let m = K - 1; m >= 0; m--)
          if (clear[m] && clear[m] >= (clear[m - 1] ?? 0) && clear[m] >= (clear[m + 1] ?? 0)) return m + 1;
        return 0;
      });
      /* opposite borders are equally wide */
      const both = Math.min(...border.map((b) => b || K));
      border = border.map((b) => (b ? both : 0));
      for (let i = 0; i < sure.length; i++) {
        const m = i % (2 * K);
        if ((m < K ? m : 2 * K - 1 - m) >= border[m < K ? 0 : 1]) sure[i] = 0;
      }
    }
    /* neighbours agree: a wave is longer than one piece */
    const next = new Float32Array(n * 2 * K);
    for (let k = 0; k < n; k++)
      for (let m = 0; m < 2 * K; m++) {
        let a = 0,
          b = 0,
          /* where nothing can be seen, the line goes on as it does elsewhere */
          A = 0,
          B = 0.02;
        /* the outer edge of a rug has no short waves at all */
        const edge = Math.min(m, 2 * K - 1 - m),
          calm = edge < 2 ? 30 : edge < 3 ? 10 : 2.2;
        for (let i = 0; i < n; i++)
          for (let j = m < K ? 0 : K; j < (m < K ? K : 2 * K); j++) {
            const w = sure[i * 2 * K + j] * Math.exp(-((i - k) ** 2) / calm - (j - m) ** 2 / 1.6);
            a += w * found[i * 2 * K + j];
            b += w;
            const far = sure[i * 2 * K + j] * Math.exp(-((i - k) ** 2) / 60 - (j - m) ** 2 / 1.6);
            A += far * found[i * 2 * K + j];
            B += far;
          }
        next[k * 2 * K + m] = (a + 0.12 * (A / B)) / (b + 0.12);
      }
    /* inside the border the movement fades out */
    for (let k = 0; k < n; k++)
      for (let m = 0; m < 2 * K; m++) {
        const side = m < K ? 0 : 1,
          e = side ? 2 * K - 1 - m : m,
          b = border[side];
        if (e < b) continue;
        next[k * 2 * K + m] = b ? next[k * 2 * K + (side ? 2 * K - b : b - 1)] * Math.max(0, 1 - (e - b + 1) / 3) : 0;
      }
    move = move.map((v, i) => clamp(v + next[i], -size * 0.06, size * 0.06));
    /* neighbouring lines never come much closer to each other or drift much apart */
    for (let k = 0; k < n; k++)
      for (let e = K - 2; e >= 0; e--)
        for (const [m, in1] of [
          [e, e + 1],
          [2 * K - 1 - e, 2 * K - 2 - e],
        ])
          move[k * 2 * K + m] = clamp(move[k * 2 * K + m], move[k * 2 * K + in1] - gap * 0.3, move[k * 2 * K + in1] + gap * 0.3);
  }
  return by(move);
}

/** a line of values without its jumps */
function smooth(v: Float32Array, weight: Float32Array, r: number) {
  return v.map((_, i) => {
    let a = 0,
      b = 0;
    for (let j = 0; j < v.length; j++) {
      const g = weight[j] * Math.exp(-((i - j) ** 2) / (2 * r * r));
      a += v[j] * g;
      b += g;
    }
    return b ? a / b : 0;
  });
}

function invert(m: H): H {
  const [a, b, c, d, e, f, g, h, i] = m;
  return [
    e * i - f * h,
    c * h - b * i,
    b * f - c * e,
    f * g - d * i,
    a * i - c * g,
    c * d - a * f,
    d * h - e * g,
    b * g - a * h,
    a * e - b * d,
  ];
}

/** the floor as a plane under the camera; u across the rug (0..1), t along it in rug widths, 0 at the near end of the photo */
function floorOf(q: Lines, ratio: number, F: number) {
  const V = meet(line([q.l0, 0], [q.l1, 1]), line([q.r0, 0], [q.r1, 1])),
    vec = (x: number, y: number) => [(x - 0.5) / F, ((y - 0.5) * ratio) / F, 1],
    dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    unit = (a: number[]) => a.map((v) => v / Math.hypot(...a)),
    away = unit(vec(V.x, V.y)),
    tilt = Math.atan2(-(V.y - 0.5) * ratio, F),
    n0 = [0, Math.cos(tilt), Math.sin(tilt)],
    n = unit(n0.map((v, i) => v - dot(n0, away) * away[i]));
  let side = unit(cross(n, away));
  if (side[0] < 0) side = side.map((v) => -v);
  const on = (x: number, y: number) => {
      const v = vec(x, y),
        k = 1 / dot(n, v);
      return [dot(v, side) * k, dot(v, away) * k];
    },
    y = 0.8,
    a0 = on(q.l0 + (q.l1 - q.l0) * y, y)[0],
    width = on(q.r0 + (q.r1 - q.r0) * y, y)[0] - a0,
    base = on(0.5, 1)[1];
  return (u: number, t: number): Spot => {
    const a = a0 + u * width,
      b = base + t * width,
      v = n.map((c, i) => c + a * side[i] + b * away[i]);
    return { x: 0.5 + (v[0] / v[2]) * F, y: 0.5 + ((v[1] / v[2]) * F) / ratio };
  };
}

/** how many times longer than wide the rug is, as far as the photo shows it; whole: both ends are in the photo */
export function shapeOf(p: Pic, { lines, sees }: Found): { long: number; whole: boolean } {
  const ratio = p.h / p.w,
    g = floorOf(lines, ratio, (FOCAL * Math.min(p.w, p.h)) / p.w),
    /* where the line along the middle of the rug crosses a height in the photo */
    at = (y: number) => {
      let [a, b] = [-0.5, 12];
      for (let k = 0; k < 40; k++) {
        const m = (a + b) / 2;
        if (g(0.5, m).y > y) a = m;
        else b = m;
      }
      return (a + b) / 2;
    },
    far = sees.far ? (lines.t0 + lines.t1) / 2 : 0.004,
    near = sees.near ? (lines.b0 + lines.b1) / 2 : 1;
  return { long: at(far) - at(near), whole: sees.far && sees.near };
}

/** the rug goes on outside the photo: its long sides show the direction, its own pattern the rest */
function open(p: Pic, f: Found, lines: Lines, real: Place | ((s: Spot) => Spot), widthFt: number, lengthFt: number) {
  const ratio = p.h / p.w,
    long = Math.min(p.w, p.h) / p.w,
    F = FOCAL * long;
  const floor = (q: Lines) => floorOf(q, ratio, F);
  let q = lines;
  const W = 72,
    L = lengthFt / widthFt;
  /*
   * What the two long sides leave open: a slight tilt, and a side that isn't in the photo. The rug itself tells: its left and right
   * half mirror each other, and its borders and rows run straight across and along.
   */
  const reach = Math.min(L, 1.6),
    test = (o: Lines, lean: number, size: number) => {
      const g = floor(o),
        s = flatLight(draft(small3[size], (u, v) => g(u, (1 - v) * reach + lean * (u - 0.5)), size, Math.round(size * reach))),
        r = alike(s, (x, y) => [size - 1 - x, y]);
      return r.n < 0.2 ? -1 : r.q + straightness(s) * 1.5;
    },
    small3: Record<number, Pic> = { 40: small(p, 110), 80: small(p, 220), 140: small(p, 400) };
  const free = [
    ...(["l0", "l1"] as const).map((n) => [n, f.sees.left ? 0.003 : 0.12] as const),
    ...(["r0", "r1"] as const).map((n) => [n, f.sees.right ? 0.003 : 0.12] as const),
  ];
  let lean = 0,
    v = -Infinity;
  for (const size of [40, 80, 140]) {
    const range = size === 40 ? 0.2 : size === 80 ? 0.03 : 0.012,
      from = lean;
    v = -Infinity;
    for (let e = -range; e <= range + 1e-9; e += range / 8) {
      const z = test(q, from + e, size) - Math.abs(from + e) * 0.05;
      if (z > v) ((v = z), (lean = from + e));
    }
    for (const d of size === 40 ? [0.04, 0.02] : size === 80 ? [0.015, 0.0075] : [0.005, 0.0025])
      for (let turn = 0; turn < 6; turn++) {
        let better = false;
        for (const move of [...free.map((n) => [n]), [free[0], free[1]], [free[2], free[3]]])
          for (const e of [d, -d]) {
            const o = { ...q };
            for (const [name] of move) o[name] += e;
            if (move.some(([name, most]) => Math.abs(o[name] - lines[name]) > most)) continue;
            const z = test(o, lean, size);
            if (z > v + 1e-4) ((q = o), (v = z), (better = true));
          }
        for (const e of [d, -d]) {
          const z = test(q, lean + e, size);
          if (z > v + 1e-4) ((lean += e), (v = z), (better = true));
        }
        if (!better) break;
      }
  }
  /* one long side is out of the photo: the middle of the pattern gives its place */
  if (f.sees.left !== f.sees.right) {
    const [a, b] = f.sees.left ? (["r0", "r1"] as const) : (["l0", "l1"] as const),
      from = q;
    let most = -Infinity;
    for (let e = -0.16; e <= 0.121; e += 0.004) {
      /* near the camera everything is wider, by as much as the rug is */
      const grow = (from.r1 - from.l1) / (from.r0 - from.l0),
        o = { ...from, [a]: from[a] + e, [b]: from[b] + e * grow },
        g = floor(o),
        s = flatLight(
          draft(small3[140], (u, w) => g(u, (1 - w) * reach + lean * (u - 0.5)), 140, Math.round(140 * reach)),
          0.06,
        ),
        m = alike(s, (x, y) => [139 - x, y]),
        z = m.n < 0.15 ? -1 : m.q;
      if (z > most) ((most = z), (q = o));
    }
  }
  const base = floor(q),
    g = (u: number, t: number) => base(u, t + lean * (u - 0.5));
  /* how much of the near border lies below the photo: the same border runs along the long side */
  const T = Math.min(L, 2),
    s = draft(p, (u, w) => g(u, (1 - w) * T), 200, Math.round(200 * T)),
    ends = profile(s, 60, 140, false).reverse(),
    sides = [profile(s, 0, s.H, true), profile(s, 0, s.H, true).reverse()].filter((_, i) => (i ? f.sees.right : f.sees.left)),
    D = 44;
  let hidden = 0,
    fits = -1;
  for (const side of sides)
    for (let k = 0; k < 36; k++) {
      const z = sameLine(side.slice(k, k + D), ends.slice(0, D)) - k * 0.002;
      if (z > fits) ((fits = z), (hidden = k / 200));
    }
  if (fits < 0.3) hidden = 0;
  /*
   * A runner is very small in the far half of the photo, and when the photo shows more rug than the typed size has room for, the far end
   * can't be right: then the far half is laid out like the near one.
   */
  const nearHalf = L > 2.5 || L < (shapeOf(p, f).long + hidden) * TOO_SHORT;
  /* the middle of the rug: there the pattern turns round */
  const H = Math.round(W * (L + 0.4)),
    all = flatLight(draft(small(p, 220), (u, w) => g(u, (1 - w) * (L + 0.4) - hidden), W, H));
  let mid = L / 2,
    turn = -1,
    close = -1,
    mid2 = mid;
  const range = nearHalf ? Math.min(0.3, 0.32 / L) : 0.14;
  for (let m = (L / 2) * (1 - range); m <= (L / 2) * (1 + range); m += 0.5 / W) {
    const at = 2 * (H - m * W),
      r = alike(all, (x, y) => [x, Math.round(at - y - 1)]);
    /* a match over much of the rug says more than one over a narrow strip */
    const z = r.n < 0.12 ? -1 : r.q * Math.min(1, Math.sqrt(r.n / 0.5)) - Math.abs(m / (L / 2) - 1) * 0.4;
    if (z > turn) ((turn = z), (mid = m));
    if (z > close && Math.abs(m / (L / 2) - 1) < 0.045) ((close = z), (mid2 = m));
  }
  if (turn < 0.18) mid = close > 0.08 ? mid2 : L / 2;
  const stretch = mid / (L / 2);
  return {
    place: ((u, w) =>
      nearHalf && w < 0.5 ? { x: -1, y: -1 } : (real as (s: Spot) => Spot)(g(u, (1 - w) * L * stretch - hidden))) as Place,
    extra: { lean, hidden, fits, mid, turn, close, mid2, half: L / 2, sym: v, q },
  };
}

/**
 * The straight rug, W x H pixels. The ends (inset, a part of the height) stay transparent for the fringe.
 * Returns null when there is no rug to be found; quad: corners set by hand.
 */
export function straighten(
  p: Pic,
  W: number,
  H: number,
  inset: number,
  widthFt: number,
  lengthFt: number,
  found = findRug(p),
): Pic | null {
  if (!found) return null;
  const { place } = layout(p, found, widthFt, lengthFt);
  return draw(p, place, W, H, inset, found.sees.far, lengthFt / widthFt);
}

function draw(p: Pic, first: Place, W: number, H: number, inset: number, whole: boolean, L: number): Pic {
  const place = [false, true, false].reduce((q, upright) => trueLines(p, q, L, upright), first);
  const top = Math.round(H * inset),
    h = H - 2 * top,
    rug: Pic = { w: W, h, d: new Uint8ClampedArray(W * h * 4) },
    known = new Uint8Array(W * h),
    far = new Float32Array(W * h),
    vague = new Float32Array(W * h),
    floor = new Uint8Array(W * h),
    map = look(p),
    /* a hair inside the edge, so that no floor shows */
    at: Place = (u, v) => place(0.004 + u * 0.992, v),
    c = [0, 0, 0];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x,
        a = at((x + 0.5) / W, (y + 0.5) / h),
        b = at((x + 1.5) / W, (y + 0.5) / h),
        e = at((x + 0.5) / W, (y + 1.5) / h);
      rug.d[i * 4 + 3] = 255;
      if (a.x < 0.005 || a.y < 0.005 || a.x > 0.995 || a.y > 0.995) continue;
      /* photo pixels for one pixel of the picture: many near the camera, few at the far end */
      const sx = Math.hypot((b.x - a.x) * p.w, (b.y - a.y) * p.h),
        sy = Math.hypot((e.x - a.x) * p.w, (e.y - a.y) * p.h),
        nx = clamp(Math.ceil(sx), 1, 4),
        ny = clamp(Math.ceil(sy), 1, 4);
      const sum = [0, 0, 0];
      let n = 0;
      for (let j = 0; j < ny; j++)
        for (let k = 0; k < nx; k++) {
          const u = (k + 0.5) / nx - 0.5,
            v = (j + 0.5) / ny - 0.5,
            X = (a.x + (b.x - a.x) * u + (e.x - a.x) * v) * p.w - 0.5,
            Y = (a.y + (b.y - a.y) * u + (e.y - a.y) * v) * p.h - 0.5;
          if (!pickSharp(p, X, Y, c)) continue;
          n++;
          for (let q = 0; q < 3; q++) sum[q] += c[q];
        }
      if (!n) continue;
      known[i] = 1;
      for (let q = 0; q < 3; q++) rug.d[i * 4 + q] = sum[q] / n;
      if (map.r[Math.floor(a.y * map.h) * map.w + Math.floor(a.x * map.w)] < -0.4) floor[i] = 1;
      vague[i] = clamp((0.62 - Math.min(sx, sy)) / 0.3, 0, 1);
      far[i] = clamp(1.7 - Math.min(sx, sy) * 1.6, 0.15, 1.5);
    }
  findNote(rug, known);
  tidy(rug, known, floor);
  const across = { h: true, v: false },
    along = { h: false, v: true };
  /* how much of the border on the left and on the right is in the photo */
  const shown = [0, 1].map((right) => {
    let n = 0;
    for (let y = 0; y < h; y += 3) for (let d = 0; d < W * 0.15; d += 3) n += known[y * W + (right ? W - 1 - d : d)];
    return n;
  });
  /* what the photo doesn't show: first what the other half of the rug shows */
  if (!whole) {
    mirror(rug, known, across, vague);
    mirror(rug, known, along, vague);
  }
  alignBorder(rug, known, vague, whole);
  closeBorder(rug, known, vague, whole, shown);
  if (!known.every((v) => v)) continueBorder(rug, known, vague);
  /* the far end is small in the photo and gets blurred: the same pattern is there, large and sharp, at the near end */
  mirror(rug, known, along, vague, true);
  mirror(rug, known, across, vague, true);
  mirror(rug, known, { h: true, v: true }, vague);
  const soft = vague.slice();
  sharpTwins(rug, vague, !whole);
  tidy(rug, known, null);
  patch(rug, known);
  if (whole) {
    straightBands(rug);
    edging(rug);
  }
  evenLight(rug);
  crisp(rug, far, soft);
  return framed(rug, W, H, top);
}

function framed(rug: Pic, W: number, H: number, top: number): Pic {
  const d = new Uint8ClampedArray(W * H * 4);
  d.set(rug.d, top * W * 4);
  return { w: W, h: H, d };
}
