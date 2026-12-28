/* Finds a rug in a photo of a room and turns it into a flat, straight picture. Parts that are outside the photo, hidden or too
   far away to be sharp are taken from the matching place in the rug's other quarters, because a rug is woven in mirrored quarters.
   This file is the same in backend/src/images and frontend/src/lib. */
import {
  alike,
  assemble,
  evenLight,
  findSpot,
  look,
  pastFringe,
  path,
  scale,
  type Look,
  type Part,
  type PartTag,
  type Pic,
  type Spot,
} from "./compose";

/** top left, top right, bottom right, bottom left of the rug; 0 to 1 is inside the photo, corners may lie outside it */
export type Quad = Spot[];
type H = number[];

/** maps the unit square to the four points */
export function squareTo(q: Quad): H {
  const [a, b, c, d] = q,
    dx1 = b.x - c.x,
    dx2 = d.x - c.x,
    dx3 = a.x - b.x + c.x - d.x,
    dy1 = b.y - c.y,
    dy2 = d.y - c.y,
    dy3 = a.y - b.y + c.y - d.y,
    n = dx1 * dy2 - dx2 * dy1 || 1e-12,
    g = (dx3 * dy2 - dx2 * dy3) / n,
    h = (dx1 * dy3 - dx3 * dy1) / n;
  return [b.x - a.x + g * b.x, d.x - a.x + h * d.x, a.x, b.y - a.y + g * b.y, d.y - a.y + h * d.y, a.y, g, h];
}
const at = (m: H, u: number, v: number): [number, number, number] => {
  const w = m[6] * u + m[7] * v + 1;
  return [(m[0] * u + m[1] * v + m[2]) / w, (m[3] * u + m[4] * v + m[5]) / w, w];
};

const lum = (d: Uint8ClampedArray, i: number) => 0.3 * d[i] + 0.55 * d[i + 1] + 0.15 * d[i + 2];

/** box blur of a plane */
function blur(a: Float32Array, w: number, h: number, r: number) {
  const s = new Float64Array((w + 1) * (h + 1)),
    out = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      s[(y + 1) * (w + 1) + x + 1] = a[y * w + x] + s[(y + 1) * (w + 1) + x] + s[y * (w + 1) + x + 1] - s[y * (w + 1) + x];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - r),
        x1 = Math.min(w, x + r + 1),
        y0 = Math.max(0, y - r),
        y1 = Math.min(h, y + r + 1);
      out[y * w + x] =
        (s[y1 * (w + 1) + x1] - s[y0 * (w + 1) + x1] - s[y1 * (w + 1) + x0] + s[y0 * (w + 1) + x0]) / ((x1 - x0) * (y1 - y0));
    }
  return out;
}

/** places of the photo where the rug may be: the lower middle, and for furnished rooms the floor near the bottom */
const SEEDS = [
  [0.38, 0.5, 0.62, 0.78],
  [0.36, 0.78, 0.64, 0.92],
  [0.2, 0.8, 0.45, 0.94],
  [0.55, 0.8, 0.8, 0.94],
];

/** 0 to 1 for every pixel: how much it looks like the rug at the given place of the photo */
function rugness(s: Pic, [x0, y0, x1, y1] = SEEDS[0]) {
  const { w, h, d } = s,
    n = w * h,
    tex = new Float32Array(n);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const l = (a: number, b: number) => lum(d, (Math.min(h - 1, Math.max(0, b)) * w + Math.min(w - 1, Math.max(0, a))) * 4);
      tex[y * w + x] = Math.min(50, Math.abs(l(x + 1, y) - l(x - 1, y)) + Math.abs(l(x, y + 1) - l(x, y - 1)));
    }
  const t = blur(tex, w, h, Math.round(w * 0.012));
  /* colours of the rug against those of the rest */
  const bin = (i: number) => (d[i * 4] >> 5) * 64 + (d[i * 4 + 1] >> 5) * 8 + (d[i * 4 + 2] >> 5),
    rug = new Float32Array(512).fill(0.0005),
    rest = new Float32Array(512).fill(0.0005);
  const seed: number[] = [];
  for (let y = Math.floor(h * y0); y < h * y1; y++) for (let x = Math.floor(w * x0); x < w * x1; x++) seed.push(y * w + x);
  const base = seed.reduce((a, i) => a + t[i], 0) / seed.length;
  for (const i of seed) rug[bin(i)] += 1 / seed.length;
  let calm = 0;
  for (let i = 0; i < n; i++) if (t[i] < base * 0.35) calm++;
  for (let i = 0; i < n; i++) if (t[i] < base * 0.35) rest[bin(i)] += 1 / Math.max(1, calm);
  const c = new Float32Array(n);
  for (let i = 0; i < n; i++) c[i] = rug[bin(i)] / (rug[bin(i)] + rest[bin(i)]);
  const cb = blur(c, w, h, 2),
    out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = Math.min(1, t[i] / (base * 0.8)) * 0.5 + cb[i] * 0.5;
  return { map: out, calm: calm / n };
}

/** keeps only the rug-like area that hangs together with the given place; everything else counts as "not the rug" */
function onlyThere(like: Float32Array, w: number, h: number, [x0, y0, x1, y1]: number[]) {
  const R = 2,
    solid = blur(
      Float32Array.from(like, (v) => (v > 0 ? 1 : 0)),
      w,
      h,
      R,
    ),
    keep = new Uint8Array(w * h),
    todo: number[] = [];
  const add = (i: number) => {
    if (keep[i] || solid[i] < 0.7) return;
    keep[i] = 1;
    todo.push(i);
  };
  for (let y = Math.floor(h * y0); y < h * y1; y++) for (let x = Math.floor(w * x0); x < w * x1; x++) add(y * w + x);
  while (todo.length) {
    const i = todo.pop()!,
      x = i % w;
    if (x > 0) add(i - 1);
    if (x < w - 1) add(i + 1);
    if (i >= w) add(i - w);
    if (i < w * (h - 1)) add(i + w);
  }
  const near = blur(Float32Array.from(keep), w, h, R);
  for (let i = 0; i < like.length; i++) if (!near[i]) like[i] = Math.min(like[i], -0.35);
}

const fine = (q: Spot[], w: number, h: number) =>
  q.every((p) => p.x > -3 * w && p.x < 4 * w && p.y > -3 * h && p.y < 4 * h) &&
  q.every((p, i) => {
    const a = q[(i + 1) % 4],
      b = q[(i + 2) % 4];
    return (a.x - p.x) * (b.y - a.y) - (a.y - p.y) * (b.x - a.x) > w * h * 0.004;
  });

/** how well the straightened rug mirrors across and along, seen small. Only places that are in the photo count */
function symmetry(s: Pic, q: Spot[], NU = 44, NV = 44, bands = 0) {
  const m = squareTo(q),
    v = new Float32Array(NU * NV * 3).fill(-1);
  for (let j = 0; j < NV; j++)
    for (let i = 0; i < NU; i++) {
      const [x, y, k] = at(m, (i + 0.5) / NU, (j + 0.5) / NV);
      if (k <= 0 || x < 0 || y < 0 || x > s.w - 1.01 || y > s.h - 1.01) continue;
      const a = Math.floor(x),
        b = Math.floor(y),
        fx = x - a,
        fy = y - b,
        o = (b * s.w + a) * 4;
      for (let c = 0; c < 3; c++)
        v[(j * NU + i) * 3 + c] =
          (s.d[o + c] * (1 - fx) + s.d[o + 4 + c] * fx) * (1 - fy) +
          (s.d[o + s.w * 4 + c] * (1 - fx) + s.d[o + s.w * 4 + 4 + c] * fx) * fy;
    }
  const pair = (f: (i: number, j: number) => number) => {
    let n = 0,
      ma = 0,
      mb = 0,
      ab = 0,
      aa = 0,
      bb = 0;
    for (let j = 0; j < NV; j++)
      for (let i = 0; i < NU; i++) {
        const p = (j * NU + i) * 3,
          r = f(i, j) * 3;
        if (r <= p || v[p] < 0 || v[r] < 0) continue;
        for (let c = 0; c < 3; c++) {
          const x = v[p + c],
            y = v[r + c];
          n++;
          ma += x;
          mb += y;
          ab += x * y;
          aa += x * x;
          bb += y * y;
        }
      }
    if (n < 300) return 0;
    return (ab - (ma * mb) / n) / Math.sqrt((aa - (ma * ma) / n) * (bb - (mb * mb) / n) + 1);
  };
  /* border lines run straight along the sides: how much of the pattern near each side is made of straight bands */
  let straight = 0,
    count = 0;
  const DU = Math.round(NU * 0.2),
    DV = Math.round((NV * 0.2 * NU) / NV);
  for (let side = 0; side < 4; side++) {
    const upright = side < 2,
      depth = upright ? DU : DV,
      len = upright ? NV : NU,
      skip = Math.round(upright ? DV : DU);
    let between = 0,
      within = 0,
      lines = 0;
    for (let a = 0; a < depth; a++) {
      const mean = [0, 0, 0],
        sq = [0, 0, 0];
      let n = 0;
      for (let b = skip; b < len - skip; b++) {
        const i = upright ? (side ? NU - 1 - a : a) : b,
          j = upright ? b : side === 3 ? NV - 1 - a : a,
          p = (j * NU + i) * 3;
        if (v[p] < 0) continue;
        n++;
        for (let c = 0; c < 3; c++) {
          mean[c] += v[p + c];
          sq[c] += v[p + c] ** 2;
        }
      }
      if (n < len * 0.12) continue;
      lines++;
      for (let c = 0; c < 3; c++) {
        profile[lines * 3 + c] = mean[c] / n;
        within += sq[c] / n - (mean[c] / n) ** 2;
      }
    }
    if (lines < depth * 0.7) continue;
    for (let c = 0; c < 3; c++) {
      let m = 0;
      for (let k = 1; k <= lines; k++) m += profile[k * 3 + c] / lines;
      for (let k = 1; k <= lines; k++) between += (profile[k * 3 + c] - m) ** 2;
    }
    straight += between / (between + within + 1);
    count++;
  }
  const mirror = (pair((i, j) => j * NU + NU - 1 - i) + pair((i, j) => (NV - 1 - j) * NU + i)) / 2;
  return mirror + (bands && count ? (bands * straight) / count : 0);
}
const profile = new Float64Array(600);

/** difference between just inside and just outside the four sides, where they are in the photo */
function edges(map: Float32Array, w: number, h: number, q: Spot[], r: number) {
  let sum = 0;
  for (let e = 0; e < 4; e++) {
    const a = q[e],
      b = q[(e + 1) % 4],
      len = Math.hypot(b.x - a.x, b.y - a.y) || 1,
      nx = (a.y - b.y) / len,
      ny = (b.x - a.x) / len;
    let d = 0,
      n = 0;
    for (let k = 1; k < 80; k++) {
      const x = a.x + ((b.x - a.x) * k) / 80,
        y = a.y + ((b.y - a.y) * k) / 80;
      let u = 0,
        ok = true;
      for (const t of [r * 0.5, r, r * 1.6]) {
        const p = [Math.round(x + nx * t), Math.round(y + ny * t)],
          o = [Math.round(x - nx * t), Math.round(y - ny * t)];
        if ([p[0], o[0]].some((v) => v < 0 || v >= w) || [p[1], o[1]].some((v) => v < 0 || v >= h)) {
          ok = false;
          break;
        }
        u += map[p[1] * w + p[0]] - map[o[1] * w + o[0]];
      }
      if (!ok) continue;
      d += u / 3;
      n++;
    }
    sum += n > 6 ? d / n : 0;
  }
  return sum / 4;
}

export type Found = { quad: Quad; score: number; rest?: number };

/** where a camera sees the corners of a rug that lies on the floor. The numbers are its view: see VIEW */
function seen(v: number[], width: number, length: number, w: number, h: number): Spot[] | null {
  const [turn, tilt, roll, far, cx, cy, focal] = v,
    f = focal * w,
    st = Math.sin(turn),
    ct = Math.cos(turn),
    sp = Math.sin(tilt),
    cp = Math.cos(tilt),
    sr = Math.sin(roll),
    cr = Math.cos(roll);
  /* the middle of the rug is seen at cx, cy, at the distance far */
  const mx = ((cx - 0.5) * w) / f,
    my = ((cy - 0.5) * h) / f;
  const out: Spot[] = [];
  for (const [a, b] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]) {
    const x = (a * width) / 2,
      y = (b * length) / 2,
      X = ct * x - st * y,
      Y = st * x + ct * y,
      z = far - cp * Y;
    if (z < far * 0.06) return null;
    const px = (X + mx * far) / z,
      py = (sp * Y + my * far) / z;
    out.push({ x: f * (cr * px - sr * py) + w / 2, y: f * (sr * px + cr * py) + h / 2 });
  }
  return out;
}

/** how well the inside of the four sides matches the rug-like area of the photo: 1 = exactly */
function covers(plus: Float32Array, w: number, h: number, q: Spot[], total: number) {
  const L = q.map((a, i) => {
    const b = q[(i + 1) % 4];
    return [a.y - b.y, b.x - a.x, a.x * b.y - b.x * a.y];
  });
  let sum = 0;
  for (let y = 0; y < h; y++) {
    /* the stretch of this row that is inside all four sides */
    let lo = 0,
      hi = w;
    for (const [a, b, c] of L) {
      const r = b * (y + 0.5) + c;
      if (Math.abs(a) < 1e-9) {
        if (r < 0) hi = -1;
      } else if (a > 0) lo = Math.max(lo, -r / a);
      else hi = Math.min(hi, -r / a);
    }
    const x0 = Math.max(0, Math.round(lo)),
      x1 = Math.min(w, Math.round(hi));
    if (x1 > x0) sum += plus[y * (w + 1) + x1] - plus[y * (w + 1) + x0];
  }
  return sum / total;
}

/** tries small changes of every number for as long as the value gets better */
function improve(
  start: number[],
  steps: number[],
  value: (v: number[]) => number,
  until: number,
  rounds = 5,
): [number[], number] {
  let v = start,
    z = value(v);
  for (let k = 1; k > until; k *= 0.6)
    for (let n = 0, go = true; go && n < rounds; n++) {
      go = false;
      for (let i = 0; i < v.length; i++)
        for (const s of [1, -1]) {
          const c = v.slice();
          c[i] += s * k * steps[i];
          const t = value(c);
          if (t > z + 1e-6) {
            z = t;
            v = c;
            go = true;
          }
        }
    }
  return [v, z];
}

/**
 * Looks for a rug that lies on the floor of the photo. Its corners may be outside the photo. The long sides of the rug run from
 * the first corner to the last. The score is about 1 or more when a rug was really found.
 */
export function findRug(p: Pic, widthFt = 0, lengthFt = 0, quick = false): Found | null {
  const known = widthFt > 0 && lengthFt > 0,
    ratios = known ? [lengthFt / widthFt] : [1.25, 1.5],
    k = Math.min(1, 420 / Math.max(p.w, p.h)),
    s = scale(p, p.w * k, p.h * k),
    { w, h } = s;
  /** a first rough search for the rug, starting from one place of the photo */
  const search = (place: number[] | null) => {
    const { map } = rugness(s, place ?? undefined);
    /* a small copy of the map, as sums along each row */
    const K = 3,
      cw = Math.floor(w / K),
      ch = Math.floor(h / K),
      plus = new Float32Array((cw + 1) * ch);
    let total = 0;
    const like = new Float32Array(cw * ch);
    for (let y = 0; y < ch; y++)
      for (let x = 0; x < cw; x++) {
        const m = map[(y * K + 1) * w + x * K + 1],
          v = 1 / (1 + Math.exp(-(m - 0.72) / 0.05)) - 0.5;
        like[y * cw + x] = v;
      }
    if (place) onlyThere(like, cw, ch, place);
    for (let y = 0; y < ch; y++)
      for (let x = 0; x < cw; x++) {
        const v = like[y * cw + x];
        if (v > 0) total += v;
        plus[y * (cw + 1) + x + 1] = plus[y * (cw + 1) + x] + v;
      }
    if (total < cw * ch * 0.03) return null;
    const small = (q: Spot[]) => q.map((o) => ({ x: o.x / K, y: o.y / K })),
      limits = (v: number[]) =>
        v[1] < 0.12 || v[1] > 1.56 || Math.abs(v[2]) > 0.2 || v[3] < 0.3 || v[6] < 0.4 || v[6] > 3
          ? 1
          : Math.abs(v[2]) * 0.3 + Math.abs(Math.log(v[6] / 0.95)) * 0.04;
    const found: { v: number[]; z: number; r: number }[] = [];
    for (const r of ratios) {
      const value = (v: number[]) => {
        const q = seen(v, 1, r, w, h);
        return q ? covers(plus, cw, ch, small(q), total) - limits(v) : -9;
      };
      const starts: { v: number[]; z: number }[] = [];
      for (let turn = 0; turn < 180; turn += 15)
        for (const tilt of [18, 30, 45, 65, 88])
          for (const far of [1.1, 1.6, 2.3])
            for (const cy of [0.5, 0.68]) {
              const v = [(turn * Math.PI) / 180, (tilt * Math.PI) / 180, 0, far * r * 0.8, 0.5, cy, 0.95];
              starts.push({ v, z: value(v) });
            }
      starts.sort((a, b) => b.z - a.z);
      for (const o of starts.slice(0, 24)) {
        const [v, z] = improve(o.v, [0.2, 0.15, 0.04, 0.3 * r, 0.1, 0.1, 0.15], value, 0.05);
        found.push({ v, z, r });
      }
    }
    found.sort((a, b) => b.z - a.z);
    if (!found.length || found[0].z < 0.35) return null;
    return { map, cw, ch, K, plus, total, small, limits, found };
  };
  let first = search(null);
  /* furniture, windows and plants can hide the rug from the first search: look at the floor itself */
  if (!first || first.found[0].z < 0.75)
    for (const place of SEEDS.slice(1)) {
      const o = search(place);
      if (!o || o.found[0].z < 0.62 || (first && o.found[0].z < first.found[0].z + 0.05)) continue;
      const { v, r } = o.found[0],
        q = seen(v, 1, r, w, h)!;
      /* such a rug lies on the floor, away from the top of the photo */
      if (Math.min(...q.map((a) => a.y)) > h * 0.2) first = o;
    }
  if (!first) return null;
  const { map, cw, ch, K, plus, total, small, limits, found } = first;
  if (quick) {
    const { v, z, r } = found[0],
      q = seen(v, 1, r, w, h)!;
    /* the share of the photo that is not rug */
    let rug = 0;
    for (let i = 0; i < map.length; i++) if (map[i] > 0.72) rug++;
    return { quad: q.map((o) => ({ x: o.x / w, y: o.y / h })), score: z, rest: 1 - rug / map.length };
  }
  const soft = scale(scale(s, w / 3, h / 3), w, h),
    sharper = scale(scale(s, w / 1.6, h / 1.6), w, h),
    toQuad = (f: number[]) => [0, 1, 2, 3].map((i) => ({ x: f[i * 2], y: f[i * 2 + 1] }));
  let best: { q: Spot[]; z: number; r: number } | null = null;
  const tried: number[][] = [];
  for (const { v: first, z, r } of found) {
    if (z < found[0].z - 0.12 || tried.length > 5) break;
    const flat0 = seen(first, 1, r, w, h)!.flatMap((o) => [o.x / w, o.y / h]);
    if (tried.some((t) => t.every((a, i) => Math.abs(a - flat0[i]) < 0.05))) continue;
    tried.push(flat0);
    /* now with the pattern: the straight rug should mirror, and its sides should lie on real edges */
    const colours = sharpMap(s, seen(first, 1, r, w, h)!);
    const judge = (q: Spot[], pic: Pic, n: number, reach: number) =>
      symmetry(pic, q, n, Math.round(n * r), 1) +
      1.6 * edges(colours, w, h, q, reach) +
      0.6 * covers(plus, cw, ch, small(q), total);
    const [v] = improve(
      first,
      [0.06, 0.06, 0.02, 0.12 * r, 0.04, 0.04, 0.1],
      (v) => {
        const q = seen(v, 1, r, w, h);
        return q ? judge(q, soft, 32, w * 0.02) - limits(v) : -9;
      },
      0.03,
      8,
    );
    /* lenses and hands are not perfect: last small moves of the corners, alone and side by side */
    const base = seen(v, 1, r, w, h)!.flatMap((o) => [o.x, o.y]);
    const spread = (m: number[]) => {
      const f = base.map((b, i) => b + m[i]);
      for (let e = 0; e < 4; e++)
        for (const a of [0, 1]) {
          f[e * 2 + a] += m[8 + e * 2 + a];
          f[((e + 1) % 4) * 2 + a] += m[8 + e * 2 + a];
        }
      return toQuad(f);
    };
    const [m] = improve(
      Array(16).fill(0),
      Array(16).fill(w * 0.015),
      (c) => {
        const q = spread(c);
        return fine(q, w, h) ? judge(q, sharper, 56, w * 0.01) : -9;
      },
      0.02,
      10,
    );
    const q = spread(m),
      score = judge(q, sharper, 56, w * 0.01);
    if (!best || score > best.z) best = { q, z: score, r };
  }
  let { q } = best!;
  /* and once more with a larger copy of the photo, where the pattern itself gives the exact place */
  {
    const k2 = Math.min(1, 900 / Math.max(p.w, p.h)),
      big = scale(p, p.w * k2, p.h * k2),
      f = big.w / w,
      colours = sharpMap(s, q);
    for (const [blurred, n, step] of [
      [2.2, 80, 0.012],
      [2.2, 80, 0.008],
      [1.2, 120, 0.004],
    ]) {
      const pic = scale(scale(big, big.w / blurred, big.h / blurred), big.w, big.h),
        start = q;
      const move = (m: number[]) =>
        start.map((o, i) => {
          const j = (i + 3) % 4;
          return { x: o.x + m[i * 2] + m[8 + i * 2] + m[8 + j * 2], y: o.y + m[i * 2 + 1] + m[9 + i * 2] + m[9 + j * 2] };
        });
      const [m] = improve(
        Array(16).fill(0),
        Array(16).fill(w * step),
        (c) => {
          const t = move(c);
          if (!fine(t, w, h)) return -9;
          return (
            3 *
              symmetry(
                pic,
                t.map((o) => ({ x: o.x * f, y: o.y * f })),
                n,
                Math.round(n * best!.r),
                1.2,
              ) +
            0.8 * edges(colours, w, h, t, w * 0.008)
          );
        },
        0.05,
        8,
      );
      q = move(m);
      q = trim(
        big,
        q.map((o) => ({ x: o.x * f, y: o.y * f })),
      ).map((o) => ({ x: o.x / f, y: o.y / f }));
    }
  }
  /* the fringe is not part of the rug's size */
  {
    const unit = q.map((o) => ({ x: o.x / w, y: o.y / h })),
      flat = straighten(p, unit, 320, Math.round(320 * best!.r), 0),
      a = pastFringe(flat, [0, 0, 1, 1], 1, 1.45),
      b = 1 - pastFringe(flat, [0, 0, 1, 1], 3, 1.45),
      e = Math.min(a, b);
    let ends = e > 0.012 && e < 0.14 ? [e, e] : null;
    if (!ends) {
      /* from far away the threads melt together: a pale strip at both ends, which the long sides don't have */
      const strip = (side: number) => {
        const size = side % 2 ? flat.w : flat.h,
          other = side % 2 ? flat.h : flat.w;
        let last = 0;
        for (let t = 0; t < size * 0.08; t++) {
          const m = [0, 0, 0];
          let n = 0;
          for (let i = Math.floor(other * 0.15); i < other * 0.85; i++, n++) {
            const k = side > 1 ? size - 1 - t : t,
              o = (side % 2 ? i * flat.w + k : k * flat.w + i) * 4;
            for (let c = 0; c < 3; c++) m[c] += flat.d[o + c];
          }
          const pale = (m[0] + m[1] + m[2]) / (3 * n) > 118 && (Math.max(...m) - Math.min(...m)) / n < 80;
          /* a pale border stripe lies further in; threads start right at the end */
          if (pale) last = t + 1;
          else if (t > last + 1) break;
        }
        return last / size;
      };
      const [top, left, bottom, right] = [0, 1, 2, 3].map(strip);
      if (Math.min(top, bottom) > 0.012 && Math.max(top, bottom) < 0.075 && Math.max(left, right) < 0.008) ends = [top, bottom];
    }
    if (ends) {
      const m = squareTo(q),
        [t, d] = ends;
      q = [
        [0, t],
        [1, t],
        [1, 1 - d],
        [0, 1 - d],
      ].map(([u, v]) => {
        const [x, y] = at(m, u, v);
        return { x, y };
      });
    }
  }
  return {
    quad: q.map((o) => ({ x: o.x / w, y: o.y / h })),
    score: covers(plus, cw, ch, small(q), total) + Math.max(0, symmetry(soft, q)),
  };
}

/**
 * The pattern gives the middle and the direction of the rug exactly, but not how far it reaches. In the straight view the rug ends
 * on all sides alike: this finds the line where rug colours stop, and moves the sides there.
 */
function trim(s: Pic, q: Spot[]): Spot[] {
  const m = squareTo(q),
    N = 150,
    out = 0.13,
    deep = 0.16,
    n = Math.round((out + deep) * 400),
    { d, w } = s;
  /* colours well inside the rug, and colours that are surely not rug */
  const bin = (o: number) => (d[o] >> 4) * 256 + (d[o + 1] >> 4) * 16 + (d[o + 2] >> 4),
    rug = new Float32Array(4096).fill(3e-4),
    rest = new Float32Array(4096).fill(3e-4);
  const spot = (u: number, v: number) => {
    const [x, y, k] = at(m, u, v);
    return k <= 0 || x < 1 || y < 1 || x > w - 2 || y > s.h - 2 ? -1 : (Math.round(y) * w + Math.round(x)) * 4;
  };
  let a = 0,
    b = 0;
  const add = (map: Float32Array, u: number, v: number) => {
    const o = spot(u, v);
    if (o < 0) return 0;
    map[bin(o)]++;
    return 1;
  };
  for (let i = 0; i < 200; i++) for (let j = 0; j < 200; j++) a += add(rug, 0.06 + (0.88 * i) / 199, 0.06 + (0.88 * j) / 199);
  for (let i = 0; i < 260; i++)
    for (let j = 0; j < 30; j++) {
      const t = -0.05 + (1.1 * i) / 259,
        e = 0.07 + (0.08 * j) / 29;
      b += add(rest, t, -e) + add(rest, t, 1 + e) + add(rest, -e, t) + add(rest, 1 + e, t);
    }
  if (b < 400 || a < 400) return q;
  const like = (o: number) => {
    const i = bin(o),
      r = rug[i] / a,
      z = rest[i] / b;
    return r / (r + z + 1e-7);
  };
  /* for both pairs of sides: how rug-like each line is, from outside to inside */
  const find = (side: (t: number, e: number) => [number, number][]) => {
    const line = Array.from({ length: n }, (_, i) => {
      const e = -out + ((out + deep) * i) / n;
      let v = 0,
        c = 0;
      for (let k = 0; k < N; k++)
        for (const [x, y] of side(0.04 + (0.92 * k) / (N - 1), e)) {
          const o = spot(x, y);
          if (o < 0) continue;
          v += like(o);
          c++;
        }
      return c > N * 0.2 ? v / c : -1;
    });
    const r = Math.round(n * 0.05),
      jump: number[] = [];
    for (let i = r; i < n - r; i++) {
      let v = 0;
      for (let k = 0; k < r; k++) v += line[i + k] < 0 || line[i - 1 - k] < 0 ? NaN : (line[i + k] - line[i - 1 - k]) / r;
      if (Math.abs(-out + ((out + deep) * i) / n) <= out && v > 0) jump[i] = v;
    }
    /* a rug has light and dark bands of its own, so the outermost clear step counts, not the largest */
    const top = Math.max(0, ...jump.filter(() => true));
    let where = 0;
    if (top > 0.12)
      for (let i = r; i < n - r; i++)
        if (jump[i] >= top * 0.72 && jump[i] >= (jump[i - 1] ?? 0) && jump[i] >= (jump[i + 1] ?? 0)) {
          where = -out + ((out + deep) * i) / n;
          break;
        }
    return where;
  };
  const L = (t: number, e: number): [number, number] => [e, t],
    R = (t: number, e: number): [number, number] => [1 - e, t],
    T = (t: number, e: number): [number, number] => [t, e],
    D = (t: number, e: number): [number, number] => [t, 1 - e];
  const both = (p: typeof L, r: typeof L) => {
    const e = find((t, e) => [p(t, e), r(t, e)]);
    return [e, e];
  };
  const [l, r] = both(L, R),
    [t, f] = both(T, D);
  return [
    [l, t],
    [1 - r, t],
    [1 - r, 1 - f],
    [l, 1 - f],
  ].map(([x, y]) => {
    const [X, Y] = at(m, x, y);
    return { x: X, y: Y };
  });
}

/** like rugness, but with the colours inside and outside a first guess, and without softening the edges */
function sharpMap(s: Pic, q: Spot[]) {
  const { w, h, d } = s,
    n = w * h,
    inside = new Uint8Array(n);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      inside[y * w + x] = q.every((a, i) => {
        const b = q[(i + 1) % 4];
        return (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x) > 0;
      })
        ? 1
        : 0;
  const bin = (i: number) => (d[i * 4] >> 4) * 256 + (d[i * 4 + 1] >> 4) * 16 + (d[i * 4 + 2] >> 4),
    sum = [new Float32Array(4096).fill(1e-4), new Float32Array(4096).fill(1e-4)];
  let c = 0;
  for (let i = 0; i < n; i++) c += inside[i];
  for (let i = 0; i < n; i++) sum[inside[i]][bin(i)] += 1 / Math.max(1, inside[i] ? c : n - c);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = sum[1][bin(i)] / (sum[1][bin(i)] + sum[0][bin(i)]);
  return blur(out, w, h, 1);
}

/** where a straightened picture is blurred, because the photo has too little detail there: 0 = sharp, 1 = blurred */
const SOFT = new WeakMap<Pic, Float32Array>();

/** the straight picture of the rug, W x H pixels, with inset (a part of H) left clear at both ends for the fringe */
export function straighten(p: Pic, quad: Quad, W: number, H: number, inset: number): Pic {
  const top = Math.round(H * inset),
    B = H - 2 * top,
    m = squareTo(quad.map((q) => ({ x: q.x * p.w, y: q.y * p.h }))),
    out: Pic = { w: W, h: H, d: new Uint8ClampedArray(W * H * 4) };
  /* smaller copies, so that far parts are averaged and not noisy */
  const levels = [p];
  while (levels.length < 5 && levels[levels.length - 1].w > 64) {
    const l = levels[levels.length - 1];
    levels.push(scale(l, l.w / 2, l.h / 2));
  }
  /** how many photo pixels one pixel of the result covers, and whether the place is in the photo */
  const view = (x: number, y: number) => {
    const u = (x + 0.5) / W,
      v = (y + 0.5) / B,
      [a, b, k] = at(m, u, v);
    if (k <= 0 || a < 2 || b < 2 || a > p.w - 3 || b > p.h - 3) return null;
    const [c, d] = at(m, u + 1 / W, v),
      [e, f] = at(m, u, v + 1 / B);
    /* least: photo pixels per picture pixel in the direction that is stretched most */
    const across = Math.hypot(c - a, d - b),
      along = Math.hypot(e - a, f - b),
      sum = across * across + along * along,
      det = (c - a) * (f - b) - (d - b) * (e - a),
      least = Math.sqrt(Math.max(0, (sum - Math.sqrt(Math.max(0, sum * sum - 4 * det * det))) / 2));
    return { a, b, across, along, least };
  };
  const pick = (a: number, b: number, size: number, to: number[]) => {
    const z = Math.min(levels.length - 1, Math.max(0, Math.log2(Math.max(1, size)))),
      i = Math.floor(z),
      t = z - i;
    to[0] = to[1] = to[2] = 0;
    for (const [n, share] of [
      [i, 1 - t],
      [Math.min(levels.length - 1, i + 1), t],
    ]) {
      if (!share) continue;
      const l = levels[n],
        x = Math.min(l.w - 1.001, Math.max(0, (a * l.w) / p.w - 0.5)),
        y = Math.min(l.h - 1.001, Math.max(0, (b * l.h) / p.h - 0.5)),
        x0 = Math.floor(x),
        y0 = Math.floor(y),
        fx = x - x0,
        fy = y - y0,
        o = (y0 * l.w + x0) * 4;
      for (let c = 0; c < 3; c++)
        to[c] +=
          share *
          ((l.d[o + c] * (1 - fx) + l.d[o + 4 + c] * fx) * (1 - fy) +
            (l.d[o + l.w * 4 + c] * (1 - fx) + l.d[o + l.w * 4 + 4 + c] * fx) * fy);
    }
  };
  /* a coarse look at all four quarters: light, hidden places, and how alike they are */
  const G = 48,
    GH = Math.max(24, Math.round((G * B) / W)),
    grid = new Float32Array(G * GH * 3).fill(-1),
    c3 = [0, 0, 0];
  for (let j = 0; j < GH; j++)
    for (let i = 0; i < G; i++) {
      const g = view(((i + 0.5) * W) / G, ((j + 0.5) * B) / GH);
      if (!g) continue;
      pick(g.a, g.b, (Math.max(g.across, g.along) * W) / G, c3);
      grid.set(c3, (j * G + i) * 3);
    }
  const four = (i: number, j: number, w: number, h: number) => [
    [i, j],
    [w - 1 - i, j],
    [i, h - 1 - j],
    [w - 1 - i, h - 1 - j],
  ];
  /* where one quarter shows something else than the others (furniture, a shadow), it is not used */
  const bad = new Uint8Array(G * GH);
  /* places that have the colours of the floor around the rug and not of the rug */
  const floor = new Float32Array(G * GH).fill(-1);
  {
    const s = levels[Math.min(levels.length - 1, p.w > 1500 ? 1 : 0)],
      bin = (o: number) => (s.d[o] >> 4) * 256 + (s.d[o + 1] >> 4) * 16 + (s.d[o + 2] >> 4),
      sum = [new Float32Array(4096).fill(3e-4), new Float32Array(4096).fill(3e-4)],
      n = [1, 1];
    const spot = (u: number, v: number) => {
      const [x, y, k] = at(m, u, v),
        X = Math.round((x * s.w) / p.w),
        Y = Math.round((y * s.h) / p.h);
      return k <= 0 || X < 0 || Y < 0 || X >= s.w || Y >= s.h ? -1 : (Y * s.w + X) * 4;
    };
    for (let i = 0; i < 300; i++)
      for (let j = 0; j < 300; j++) {
        const u = -0.12 + (1.24 * i) / 299,
          v = -0.12 + (1.24 * j) / 299,
          o = spot(u, v),
          deep = Math.min(u, v, 1 - u, 1 - v);
        if (o < 0 || (deep > -0.015 && deep < 0.05)) continue;
        const k = deep > 0 ? 1 : 0;
        sum[k][bin(o)]++;
        n[k]++;
      }
    if (n[0] > 600)
      for (let j = 0; j < GH; j++)
        for (let i = 0; i < G; i++) {
          let t = 0,
            c = 0;
          for (let b = 0; b < 6; b++)
            for (let a = 0; a < 6; a++) {
              const o = spot((i + (a + 0.5) / 6) / G, (j + (b + 0.5) / 6) / GH);
              if (o < 0) continue;
              const x = sum[1][bin(o)] / n[1],
                y = sum[0][bin(o)] / n[0];
              t += y / (x + y + 1e-7);
              c++;
            }
          if (c) floor[j * G + i] = t / c;
        }
  }
  const gain = new Float32Array(G * GH).fill(1);
  for (let j = 0; j < GH; j++)
    for (let i = 0; i < G; i++) {
      const there = four(i, j, G, GH).filter(([a, b]) => grid[(b * G + a) * 3] >= 0);
      const o = (j * G + i) * 3;
      if (grid[o] < 0) continue;
      const least = Math.min(...there.map(([a, b]) => floor[b * G + a]));
      const near = Math.min(i, G - 1 - i) < G * 0.13 || Math.min(j, GH - 1 - j) < GH * 0.1,
        f = floor[j * G + i];
      if ((f > 0.5 && f > least + 0.18) || (near && f > 0.6)) bad[j * G + i] = 1;
      if (there.length < 3 || near) continue;
      const mid = [0, 1, 2].map((c) => {
        const v = there.map(([a, b]) => grid[(b * G + a) * 3 + c]).sort((x, y) => x - y);
        return v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2;
      });
      const d = [0, 1, 2].reduce((s, c) => s + Math.abs(grid[o + c] - mid[c]), 0);
      if (d > 150) bad[j * G + i] = 1;
    }
  /* light: how bright each place is against the average of its four quarters, very softly */
  {
    const l = new Float32Array(G * GH),
      n = new Float32Array(G * GH);
    for (let i = 0; i < G * GH; i++)
      if (grid[i * 3] >= 0 && !bad[i]) {
        l[i] = 0.3 * grid[i * 3] + 0.55 * grid[i * 3 + 1] + 0.15 * grid[i * 3 + 2];
        n[i] = 1;
      }
    const r = 7,
      lb = blur(l, G, GH, r),
      nb = blur(n, G, GH, r);
    for (let j = 0; j < GH; j++)
      for (let i = 0; i < G; i++) {
        const v = four(i, j, G, GH)
          .map(([a, b]) => b * G + a)
          .filter((t) => nb[t] > 0.15)
          .map((t) => lb[t] / nb[t]);
        const o = j * G + i;
        if (nb[o] > 0.15 && v.length)
          gain[o] = Math.min(1.6, Math.max(0.6, v.reduce((s, x) => s + x, 0) / v.length / (lb[o] / nb[o])));
      }
  }
  const good = blur(
    Float32Array.from(bad, (b) => (b ? 0 : 1)),
    G,
    GH,
    1,
  );
  const soft = (map: Float32Array, x: number, y: number) => {
    const a = Math.min(G - 1.001, Math.max(0, ((x + 0.5) * G) / W - 0.5)),
      b = Math.min(GH - 1.001, Math.max(0, ((y + 0.5) * GH) / B - 0.5)),
      i = Math.floor(a),
      j = Math.floor(b),
      u = a - i,
      v = b - j;
    return (
      (map[j * G + i] * (1 - u) + map[j * G + i + 1] * u) * (1 - v) +
      (map[(j + 1) * G + i] * (1 - u) + map[(j + 1) * G + i + 1] * u) * v
    );
  };
  /* a rug that can be seen completely keeps its own look; the other quarters only help where it is blurred */
  const own = quad.every((q) => q.x > 0 && q.x < 1 && q.y > 0 && q.y < 1) ? 2 : 1;
  const c = [0, 0, 0],
    vague = new Float32Array(W * H).fill(1);
  for (let y = 0; y < B; y++)
    for (let x = 0; x < W; x++) {
      const o = ((y + top) * W + x) * 4;
      let total = 0,
        r = 0,
        g = 0,
        b = 0;
      const list: { v: NonNullable<ReturnType<typeof view>>; X: number; Y: number; sharp: number }[] = [];
      for (const [X, Y] of four(x, y, W, B)) {
        const v = view(X, Y);
        if (!v) continue;
        const ok = soft(good, X, Y);
        if (ok < 0.5) continue;
        /* near the edge of the photo it counts less, so that no line shows */
        const rim = Math.min(1, Math.min(v.a, v.b, p.w - v.a, p.h - v.b) / (p.w * 0.03));
        list.push({ v, X, Y, sharp: v.least * rim * (2 * ok - 1) * (X === x && Y === y ? own : 1) });
      }
      const most = Math.max(...list.map((l) => l.sharp), 1e-6);
      /* fewer photo pixels than picture pixels: blurred */
      const thin = Math.max(0, ...list.filter((l) => l.sharp / most > 0.93).map((l) => l.v.least));
      vague[(y + top) * W + x] = Math.min(1, Math.max(0, (0.9 - thin) / 0.3));
      for (const l of list) {
        /* the sharpest quarter wins; others only join in where they are nearly as sharp */
        const k = Math.max(0, (l.sharp / most - 0.93) / 0.07) ** 2;
        if (!k) continue;
        pick(l.v.a, l.v.b, Math.sqrt(l.v.across * l.v.along), c);
        const e = soft(gain, l.X, l.Y) * k;
        r += c[0] * e;
        g += c[1] * e;
        b += c[2] * e;
        total += k;
      }
      if (total) {
        out.d[o] = r / total;
        out.d[o + 1] = g / total;
        out.d[o + 2] = b / total;
      }
      out.d[o + 3] = total ? 255 : 0;
    }
  /* what no quarter shows is continued from beside it, along the border */
  const at4 = (x: number, y: number) => ((y + top) * W + x) * 4;
  for (let pass = 0; pass < 2; pass++) {
    const holes: number[] = [];
    for (let y = 0; y < B; y++) for (let x = 0; x < W; x++) if (!out.d[at4(x, y) + 3]) holes.push(x, y);
    if (!holes.length) break;
    const from: number[] = [];
    for (let k = 0; k < holes.length; k += 2) {
      const x = holes[k],
        y = holes[k + 1],
        level = Math.min(y, B - 1 - y) < Math.min(x, W - 1 - x) !== (pass === 1),
        size = level ? W : B,
        t = level ? x : y,
        full = (i: number) => i >= 0 && i < size && out.d[(level ? at4(i, y) : at4(x, i)) + 3] === 255;
      let hit = -1;
      for (let r = 1; r < size && hit < 0; r++)
        for (const s of t < size / 2 ? [1, -1] : [-1, 1])
          if (full(t + s * r)) {
            const mirror = t + s * (2 * r);
            hit = full(mirror) ? mirror : t + s * r;
            break;
          }
      from.push(hit < 0 ? -1 : level ? at4(hit, y) : at4(x, hit));
    }
    for (let k = 0; k < from.length; k++)
      if (from[k] >= 0) out.d.copyWithin(at4(holes[k * 2], holes[k * 2 + 1]), from[k], from[k] + 4);
  }
  for (let y = 0; y < B; y++) for (let x = 0; x < W; x++) out.d[at4(x, y) + 3] = 255;
  SOFT.set(out, vague);
  return out;
}

/** compares two pictures in one box, seen small and without their brightness */
function match(a: Pic, b: Pic, x0: number, y0: number) {
  let n = 0,
    ma = 0,
    mb = 0,
    ab = 0,
    aa = 0,
    bb = 0;
  for (let y = 0; y < b.h; y++)
    for (let x = 0; x < b.w; x++) {
      const X = x + x0,
        Y = y + y0;
      if (X < 0 || Y < 0 || X >= a.w || Y >= a.h) continue;
      const i = (Y * a.w + X) * 4,
        j = (y * b.w + x) * 4;
      for (let c = 0; c < 3; c++) {
        const u = a.d[i + c],
          v = b.d[j + c];
        n++;
        ma += u;
        mb += v;
        ab += u * v;
        aa += u * u;
        bb += v * v;
      }
    }
  return n < b.w * b.h * 1.5 ? 0 : (ab - (ma * mb) / n) / Math.sqrt((aa - (ma * ma) / n) * (bb - (mb * mb) / n) + 1);
}

/** turned, mirrored and cut so that the rug's outer edge (or corner) is at the left (and top) */
function squareUp(p: Pic, spot: Spot, kind: "corner" | "border"): Pic {
  const { x, y } = spot,
    d = [x, 1 - x, y, 1 - y],
    side = d.indexOf(Math.min(...d)),
    swap = kind === "border" && side > 1,
    fx = kind === "border" ? side % 2 === 1 : x > 0.5,
    fy = kind === "corner" && y > 0.5,
    W = swap ? p.h : p.w,
    H = swap ? p.w : p.h,
    edge = Math.min(...d),
    cx = Math.round((kind === "corner" ? Math.min(x, 1 - x) : edge) * W + (kind === "corner" || edge > 0.01 ? W * 0.006 : 0)),
    cy = kind === "corner" ? Math.round(Math.min(y, 1 - y) * H + H * 0.006) : 0,
    o: Pic = { w: W - cx, h: H - cy, d: new Uint8ClampedArray((W - cx) * (H - cy) * 4) };
  for (let b = 0; b < o.h; b++)
    for (let a = 0; a < o.w; a++) {
      const u = fx ? W - 1 - a - cx : a + cx,
        v = fy ? H - 1 - b - cy : b + cy,
        i = (swap ? u * p.w + v : v * p.w + u) * 4,
        t = (b * o.w + a) * 4;
      for (let c = 0; c < 4; c++) o.d[t + c] = p.d[i + c];
    }
  return o;
}

/**
 * Lays a close-up over the straight picture, where it really shows the same place, and mirrors it to the other quarters.
 * spot is the point of the photo that belongs to the middle of the rug, to its corner or to its outer edge.
 * A photo that doesn't match is left out. Returns how well it matched: 1 = the same.
 */
export function sharpen(
  rug: Pic,
  photo: Pic,
  spot: Spot,
  kind: "centre" | "corner" | "border",
  inset: number,
  /** least: how well it has to match; share: the part of the rug's width that the photo shows, when that is known already */
  want: { least: number; share?: number },
): { match: number; share: number } {
  const top = Math.round(rug.h * inset),
    B = rug.h - 2 * top,
    k = 110 / rug.w,
    body: Pic = { w: rug.w, h: B, d: rug.d.slice(top * rug.w * 4, (top + B) * rug.w * 4) },
    small = scale(body, rug.w * k, B * k),
    even = kind === "centre" ? evenLight(photo) : squareUp(photo, spot, kind),
    base = scale(even, 220, (220 * even.h) / even.w),
    most = kind === "centre" ? 1 : 0.62;
  let best = { v: 0, z: 0, w: 0, h: 0, x: 0, y: 0 };
  /* first on a tiny copy, then around the best place on a larger one. Sizes are always those of the larger copy */
  const tiny = scale(body, rug.w * k * 0.5, B * k * 0.5),
    look = scale(even, 110, (110 * even.h) / even.w);
  const cut = even.w / (kind === "border" && Math.min(spot.y, 1 - spot.y) < Math.min(spot.x, 1 - spot.x) ? photo.h : photo.w),
    fixed = want.share ? want.share * cut * small.w : 0;
  const test = (w: number, h: number, places: [number, number][], quick: boolean) => {
    if (fixed && Math.abs(Math.log(w / fixed)) > 0.05) return;
    if (w < 20 || h < 20 || w > small.w * most || h > small.h * (kind === "border" ? 0.8 : most)) return;
    const m = quick ? 0.5 : 1,
      q = scale(quick ? look : base, w * m, h * m);
    for (const [x, y] of places) {
      const z = match(quick ? tiny : small, q, Math.round(x * m), Math.round(y * m)),
        /* a small piece fits by chance more easily than a large one */
        v = kind === "centre" ? z * (w / small.w) ** 0.3 : z;
      if (v > best.v) best = { v, z, w, h, x, y };
    }
  };
  for (let w = fixed || 20; w < small.w; w *= fixed ? 99 : 1.06)
    for (const s of kind === "centre" ? [0.8, 0.9, 1, 1.12, 1.25, 1.4, 1.6] : [0.85, 0.92, 1, 1.08, 1.17]) {
      const h = (w * base.h * s) / base.w,
        places: [number, number][] = [];
      if (kind === "centre") places.push([small.w / 2 - spot.x * w, small.h / 2 - spot.y * h]);
      else if (kind === "corner") places.push([0, 0]);
      else for (let y = 0; y + h < small.h; y += 3) places.push([0, y]);
      test(w, h, places, true);
    }
  if (!best.z) return { match: 0, share: 0 };
  for (let n = 0; n < 2; n++) {
    const b = best;
    best = { ...best, v: 0 };
    for (const a of [0.96, 0.98, 1, 1.02, 1.04])
      for (const s of [0.96, 1, 1.04]) {
        const places: [number, number][] = [];
        for (const dx of kind === "centre" ? [-2, -1, 0, 1, 2] : [0])
          for (const dy of kind === "corner" ? [0] : [-3, -2, -1, 0, 1, 2, 3]) places.push([b.x + dx, b.y + dy]);
        test(b.w * a, b.h * a * s, places, false);
      }
  }
  /* how much of the rug's width the whole photo shows */
  const share = best.w / small.w / cut;
  if (best.z < want.least) return { match: best.z, share };
  /* the real thing, softly blended, with the light of the picture below */
  const full = scale(even, best.w / k, best.h / k),
    x0 = Math.round(best.x / k),
    y0 = Math.round(best.y / k),
    mean = (q: Pic, X: number, Y: number) => {
      const t = [0, 0, 0];
      let n = 0;
      for (let y = 0; y < full.h; y += 4)
        for (let x = 0; x < full.w; x += 4) {
          const a = x + X,
            b = y + Y;
          if (a < 0 || b < 0 || a >= q.w || b >= q.h) continue;
          for (let c = 0; c < 3; c++) t[c] += q.d[(b * q.w + a) * 4 + c];
          n++;
        }
      return t.map((v) => v / Math.max(1, n));
    },
    below = mean(body, x0, y0),
    have = mean(full, 0, 0),
    gain = below.map((v, c) => Math.min(1.4, Math.max(0.7, v / (have[c] + 1)))),
    soft = Math.min(full.w, full.h) * 0.2;
  const soften = SOFT.get(rug);
  for (const n of kind === "centre" ? [0] : [0, 1, 2, 3])
    for (let y = 0; y < full.h; y++)
      for (let x = 0; x < full.w; x++) {
        let X = x + x0,
          Y = y + y0;
        if (X < 0 || Y < 0 || X >= rug.w || Y >= B) continue;
        /* a side is mirrored to the other half only, so that the copies meet in the middle */
        if (kind === "border" && n > 1 && B - 1 - Y < B / 2 === y0 + full.h / 2 < B / 2) continue;
        const e =
            kind === "corner"
              ? Math.min(full.w - 1 - x, full.h - 1 - y)
              : kind === "border"
                ? Math.min(full.w - 1 - x, y, full.h - 1 - y)
                : Math.min(x, y, full.w - 1 - x, full.h - 1 - y),
          a = Math.min(1, e / soft),
          t = a * a * (3 - 2 * a);
        if (n & 1) X = rug.w - 1 - X;
        if (n & 2) Y = B - 1 - Y;
        if (soften) soften[(Y + top) * rug.w + X] *= 1 - t;
        const o = ((Y + top) * rug.w + X) * 4,
          i = (y * full.w + x) * 4;
        for (let c = 0; c < 3; c++) rug.d[o + c] = rug.d[o + c] * (1 - t) + full.d[i + c] * gain[c] * t;
      }
  return { match: best.z, share };
}

/** what a photo shows. A view of the room, or of the whole rug, is recognised by three or four sides of the rug lying in the photo */
export function recognise(p: Pic): Look {
  const f = findRug(p, 0, 0, true);
  if (f && f.score > 0.75 && f.rest! > 0.2) {
    const sides = f.quad.filter((a, i) => {
      const b = f.quad[(i + 1) % 4];
      let n = 0;
      for (let k = 0; k <= 100; k++) {
        const x = a.x + ((b.x - a.x) * k) / 100,
          y = a.y + ((b.y - a.y) * k) / 100;
        if (x > 0.02 && x < 0.98 && y > 0.02 && y < 0.98) n++;
      }
      return (n / 100) * Math.hypot(b.x - a.x, b.y - a.y) > 0.12;
    }).length;
    if (sides >= 3) return { tag: "angle", spot: null, score: f.score };
  }
  const seen = look(p);
  /* the whole rug, seen from above */
  return seen.tag === "cover" ? { ...seen, tag: "angle" } : seen;
}

/** a corner photo that was held a little askew: turned so that its corner is at the top left and both edges of the rug run straight */
export function level(part: Part): Part {
  const spot = part.spot ?? findSpot(part.pic, "corner")!,
    { w, h } = part.pic,
    fx = spot.x > 0.5,
    fy = spot.y > 0.5,
    sx = Math.round((fx ? 1 - spot.x : spot.x) * w),
    sy = Math.round((fy ? 1 - spot.y : spot.y) * h),
    at = (x: number, y: number) =>
      (Math.min(h - 1, Math.max(0, fy ? h - 1 - y : y)) * w + Math.min(w - 1, Math.max(0, fx ? w - 1 - x : x))) * 4,
    { d } = part.pic;
  /** how far the edge moves inwards per pixel along it, and where it is at the corner */
  const edge = (upright: boolean): [number, number] => {
    const near = upright ? sx : sy,
      other = upright ? sy : sx,
      len = upright ? h : w,
      wide = upright ? w : h,
      reach = Math.round(wide * 0.06),
      p = (t: number, e: number) => (upright ? at(e, t) : at(t, e));
    if (near < wide * 0.015) return [0, near];
    /* the colours outside (floor, fringe) and those of the outermost band of the rug */
    const mean = (from: number, to: number) => {
      const m = [0, 0, 0];
      let n = 0;
      for (let t = other + 5; t < len - 2; t += 5)
        for (let e = Math.max(0, from); e < to; e++) {
          for (let c = 0; c < 3; c++) m[c] += d[p(t, e) + c];
          n++;
        }
      return m.map((v) => v / Math.max(1, n));
    };
    const out = mean(near - reach, near - Math.round(wide * 0.02)),
      inn = mean(near + Math.round(wide * 0.006), near + Math.round(wide * 0.022));
    const ts: number[] = [],
      es: number[] = [];
    for (let t = other + Math.round(len * 0.02); t < len - 4; t += Math.max(1, Math.round(len / 160))) {
      let best = 0,
        sum = 0,
        where = near;
      /* from outside to inside: the last place that still looks like the floor or the fringe */
      for (let e = Math.max(0, near - reach); e < near + reach; e++) {
        const o = p(t, e);
        let a = 0,
          b = 0;
        for (let c = 0; c < 3; c++) {
          a += Math.abs(d[o + c] - inn[c]);
          b += Math.abs(d[o + c] - out[c]);
        }
        sum += Math.max(-120, Math.min(120, a - b));
        if (sum > best) {
          best = sum;
          where = e + 1;
        } else if (sum < best - wide * 0.006 * 100) break;
      }
      ts.push(t - other);
      es.push(where);
    }
    const slopes: number[] = [];
    for (let i = 0; i < ts.length; i++)
      for (let j = i + 12; j < ts.length; j += 5) slopes.push((es[j] - es[i]) / (ts[j] - ts[i]));
    if (slopes.length < 30) return [0, near];
    const mid = (v: number[]) => v.sort((x, y) => x - y)[Math.floor(v.length / 2)],
      k = mid(slopes);
    return Math.abs(k) > 0.06 ? [0, near] : [k, mid(es.map((e, i) => e - k * ts[i]))];
  };
  const [kx, x0] = edge(true),
    [ky, y0] = edge(false),
    pad = Math.round(Math.max(w, h) * 0.004),
    o: Pic = {
      w: w - Math.round(x0 + Math.max(0, kx * h)) - pad * 2,
      h: h - Math.round(y0 + Math.max(0, ky * w)) - pad * 2,
      d: new Uint8ClampedArray(0),
    };
  o.d = new Uint8ClampedArray(o.w * o.h * 4);
  for (let y = 0; y < o.h; y++)
    for (let x = 0; x < o.w; x++) {
      const i = at(Math.round(x + pad + x0 + kx * y), Math.round(y + pad + y0 + ky * x)),
        t = (y * o.w + x) * 4;
      for (let c = 0; c < 4; c++) o.d[t + c] = d[i + c];
    }
  /* the fringe can be on either of the two edges */
  const e = pastFringe(o, [0, 0, 1, 1], 1, 1.3),
    f = pastFringe(o, [0, 0, 1, 1], 0, 1.3),
    cx = f < 0.12 ? Math.round(f * o.w) : 0,
    cy = e < 0.12 ? Math.round(e * o.h) : 0,
    q: Pic = { w: o.w - cx, h: o.h - cy, d: new Uint8ClampedArray((o.w - cx) * (o.h - cy) * 4) };
  for (let y = 0; y < q.h; y++) q.d.set(o.d.subarray(((y + cy) * o.w + cx) * 4, ((y + cy) * o.w + o.w) * 4), y * q.w * 4);
  return { ...part, pic: q, spot: { x: 0, y: 0 }, spanFt: part.spanFt ? (part.spanFt * q.w) / w : null };
}

/** compares the stripes of the border in a corner photo and in a side photo. ratio: rug width shown by the side photo / by the corner photo */
function stripes(corner: Part, side: Part, about: number): { match: number; ratio: number } {
  const profile = (part: Part, kind: "corner" | "border") => {
    const spot = part.spot ?? findSpot(part.pic, kind)!,
      up = squareUp(part.pic, spot, kind),
      turned = kind === "border" && Math.min(spot.y, 1 - spot.y) < Math.min(spot.x, 1 - spot.x),
      s = scale(up, 400, (400 * up.h) / up.w),
      from = kind === "corner" ? Math.floor(s.h * 0.62) : 0,
      out = new Float64Array(s.w * 3);
    for (let x = 0; x < s.w; x++)
      for (let y = from; y < s.h; y++) for (let c = 0; c < 3; c++) out[x * 3 + c] += s.d[(y * s.w + x) * 4 + c] / (s.h - from);
    /* pixels of the profile for the whole width of the photo */
    return { p: out, n: s.w, whole: (400 * (turned ? part.pic.h : part.pic.w)) / up.w };
  };
  const a = profile(corner, "corner"),
    b = profile(side, "border"),
    depth = borderDepth(side) * b.whole;
  let best = { match: 0, ratio: 0 };
  /* one step of the side profile is z steps of the corner profile */
  const guess = (about * a.whole) / b.whole;
  for (let z = guess * 0.86; z < guess * 1.16; z *= 1.004)
    for (let off = -10; off <= 14; off += 1) {
      const u: number[] = [],
        v: number[] = [];
      for (let x = 0; x < depth * 1.04 && x < b.n; x++) {
        const t = x * z + off,
          i = Math.floor(t);
        if (i < 0 || i + 1 >= a.n) continue;
        for (let c = 0; c < 3; c++) {
          u.push(b.p[x * 3 + c]);
          v.push(a.p[i * 3 + c] * (1 - t + i) + a.p[(i + 1) * 3 + c] * (t - i));
        }
      }
      if (u.length < depth * 3 * 0.9) continue;
      const m = alike(u, v) - Math.abs(off) * 0.002 - Math.abs(Math.log(z / guess)) * 0.3;
      if (m > best.match) best = { match: m, ratio: (z * b.whole) / a.whole };
    }
  return best;
}

/** where the border ends in a close-up of a side or a corner, as a part of the photo's width, from the rug's edge inwards */
function borderDepth(part: Part): number {
  const kind = part.tag === "corner" ? "corner" : "border",
    spot = part.spot ?? findSpot(part.pic, kind)!,
    up = squareUp(part.pic, spot, kind),
    turned = kind === "border" && Math.min(spot.y, 1 - spot.y) < Math.min(spot.x, 1 - spot.x),
    s = scale(up, 260, (260 * up.h) / up.w),
    y0 = kind === "corner" ? Math.floor(s.h * 0.6) : 0,
    mean = new Float64Array(s.w * 3);
  for (let x = 0; x < s.w; x++)
    for (let y = y0; y < s.h; y++) for (let c = 0; c < 3; c++) mean[x * 3 + c] += s.d[(y * s.w + x) * 4 + c] / (s.h - y0);
  /* border lines run straight, so they stay clear when a whole column is averaged; the field turns into an even colour */
  const step = Array.from({ length: s.w }, (_, x) =>
    x < 3 || x > s.w - 4 ? 0 : [0, 1, 2].reduce((t, c) => t + Math.abs(mean[(x + 2) * 3 + c] - mean[(x - 2) * 3 + c]), 0),
  );
  const top = step.slice().sort((a, b) => b - a)[Math.floor(s.w * 0.04)];
  let last = 0;
  for (let x = 0; x < s.w; x++) if (step[x] > top * 0.42) last = x;
  return ((last + 3) / s.w) * (up.w / (turned ? part.pic.h : part.pic.w));
}

/** lays the outer part of one picture over another: deep pixels along all four sides, softly joined on the inside */
function frame(rug: Pic, border: Pic, deep: number, inset: number) {
  const top = Math.round(rug.h * inset),
    B = rug.h - 2 * top,
    soft = rug.w * 0.008;
  const soften = SOFT.get(rug);
  for (let y = 0; y < B; y++)
    for (let x = 0; x < rug.w; x++) {
      const d = Math.min(x, y, rug.w - 1 - x, B - 1 - y);
      if (d > deep + soft) continue;
      const t = Math.min(1, (deep + soft - d) / (2 * soft)),
        o = ((y + top) * rug.w + x) * 4;
      if (soften) soften[(y + top) * rug.w + x] *= 1 - t;
      for (let c = 0; c < 3; c++) rug.d[o + c] = rug.d[o + c] * (1 - t) + border.d[o + c] * t;
    }
}

/** brings back some of the sharpness that far parts of a photo have lost */
function crisp(p: Pic) {
  const { w, h, d } = p,
    r = Math.max(1, Math.round(w / 420));
  for (let c = 0; c < 3; c++) {
    const v = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) v[i] = d[i * 4 + c];
    const b = blur(v, w, h, r);
    for (let i = 0; i < w * h; i++) if (d[i * 4 + 3]) d[i * 4 + c] = v[i] + (v[i] - b[i]) * 0.7;
  }
}

/**
 * Makes the blurred places clear, with small pieces of the same rug. For every blurred piece it looks through all sharp places of
 * the rug, and through the close-ups, for the piece that looks the same when it is blurred as well, and puts that one there.
 */
function mend(rug: Pic, photos: Pic[], inset: number, deep: number) {
  const soft = SOFT.get(rug);
  if (!soft) return;
  const top = Math.round(rug.h * inset),
    B = rug.h - 2 * top,
    D = Math.max(2, Math.round(rug.w / 215)),
    qw = Math.ceil(rug.w / 2 / D),
    qh = Math.ceil(B / 2 / D),
    P = 11,
    STEP = 7;
  /* one quarter is enough, the others mirror it. Sources: this quarter, and the close-ups in a few sizes */
  const cut = (x0: number, y0: number, w: number, h: number) => {
    const o: Pic = { w, h, d: new Uint8ClampedArray(w * h * 4) };
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = ((Math.min(B - 1, y + y0) + top) * rug.w + Math.min(rug.w - 1, x + x0)) * 4,
          t = (y * w + x) * 4;
        for (let c = 0; c < 4; c++) o.d[t + c] = rug.d[i + c];
      }
    return o;
  };
  const Q = cut(0, 0, qw * D, qh * D),
    blurred = new Float32Array(qw * qh);
  for (let y = 0; y < qh * D; y++)
    for (let x = 0; x < qw * D; x++)
      blurred[Math.floor(y / D) * qw + Math.floor(x / D)] +=
        soft[(Math.min(B - 1, y) + top) * rug.w + Math.min(rug.w - 1, x)] / (D * D);
  let need = 0;
  for (const v of blurred) if (v > 0.4) need++;
  if (need < qw * qh * 0.01) return;
  type Source = { full: Pic; tiny: Pic; ok: (x: number, y: number) => boolean };
  /* seen as blurred as the places that need it */
  const tiny = (p: Pic) => {
    const s = scale(p, Math.round(p.w / D), Math.round(p.h / D));
    return scale(scale(s, s.w / 1.5, s.h / 1.5), s.w, s.h);
  };
  const own: Source = {
      full: Q,
      tiny: tiny(Q),
      ok: (x, y) => {
        /* the stripes of the border never belong inside the rug */
        if (Math.min(x, y) * D < deep) return false;
        for (let b = 0; b < P; b += 2) for (let a = 0; a < P; a += 2) if (blurred[(y + b) * qw + x + a] > 0.12) return false;
        return true;
      },
    },
    sources: Source[] = [own];
  for (const p of photos)
    for (const share of [0.3, 0.42, 0.58]) {
      const w = (rug.w * share * p.w) / Math.max(p.w, p.h);
      if (w > p.w || w < P * D * 3) continue;
      const full = scale(p, w, (w * p.h) / p.w);
      sources.push({ full, tiny: tiny(full), ok: () => true });
    }
  const out: Pic = { w: Q.w, h: Q.h, d: Q.d.slice() },
    done = new Uint8Array(qw * qh);
  for (let i = 0; i < done.length; i++) done[i] = blurred[i] < 0.12 ? 1 : 0;
  const now: Pic = { w: qw, h: qh, d: own.tiny.d.slice() },
    goal = new Float64Array(P * P * 3),
    side = new Uint8Array(P * P);
  /* the last piece ends exactly at the middle line */
  const starts = (n: number) => {
    const l: number[] = [];
    for (let i = 0; i + P < n; i += STEP) l.push(i);
    return [...l, n - P];
  };
  for (const y0 of starts(qh))
    for (const x0 of starts(qw)) {
      let b = 0;
      for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) b += blurred[(y0 + y) * qw + x0 + x];
      if (b < P * P * 0.12) continue;
      const mean = [0, 0, 0];
      for (let y = 0; y < P; y++)
        for (let x = 0; x < P; x++) {
          const i = (y0 + y) * qw + x0 + x,
            k = y * P + x;
          side[k] = done[i];
          for (let c = 0; c < 3; c++) {
            goal[k * 3 + c] = now.d[i * 4 + c];
            mean[c] += now.d[i * 4 + c] / (P * P);
          }
        }
      let best = Infinity,
        from: Source = own,
        bx = x0,
        by = y0;
      for (const s of sources)
        for (let y = 0; y + P <= s.tiny.h; y++)
          for (let x = 0; x + P <= s.tiny.w; x++) {
            if (s === own && !s.ok(x, y)) continue;
            let e = 0;
            for (let k = 0; k < P * P && e < best; k++) {
              const i = ((y + Math.floor(k / P)) * s.tiny.w + x + (k % P)) * 4,
                r = goal[k * 3] - s.tiny.d[i],
                g = goal[k * 3 + 1] - s.tiny.d[i + 1],
                l = goal[k * 3 + 2] - s.tiny.d[i + 2];
              /* it also has to fit to what is there already */
              e += (r * r + g * g + l * l) * (side[k] ? 2.2 : 1);
            }
            if (e < best) {
              best = e;
              from = s;
              bx = x;
              by = y;
            }
          }
      if (best === Infinity) continue;
      /* exactly in place, to the pixel, along the edges that exist already */
      const size = P * D;
      const err = (dx: number, dy: number) => {
        let e = 0;
        for (let y = 0; y < size; y += 2)
          for (let x = 0; x < size; x += 2) {
            if (!side[Math.floor(y / D) * P + Math.floor(x / D)]) continue;
            const a = Math.min(from.full.w - 1, Math.max(0, bx * D + dx + x)),
              b = Math.min(from.full.h - 1, Math.max(0, by * D + dy + y)),
              i = (b * from.full.w + a) * 4,
              o = ((y0 * D + y) * out.w + x0 * D + x) * 4;
            for (let c = 0; c < 3; c++) e += Math.abs(from.full.d[i + c] - out.d[o + c]);
          }
        return e + (Math.abs(dx) + Math.abs(dy)) * 20;
      };
      let ox = 0,
        oy = 0,
        low = err(0, 0);
      for (let dy = -D; dy <= D; dy++)
        for (let dx = -D; dx <= D; dx++) {
          const e = err(dx, dy);
          if (e < low) {
            low = e;
            ox = dx;
            oy = dy;
          }
        }
      const at = (x: number, y: number) =>
        (Math.min(from.full.h - 1, Math.max(0, by * D + oy + y)) * from.full.w +
          Math.min(from.full.w - 1, Math.max(0, bx * D + ox + x))) *
        4;
      const have = [0, 0, 0];
      for (let y = 0; y < size; y += 2)
        for (let x = 0; x < size; x += 2)
          for (let c = 0; c < 3; c++) have[c] += from.full.d[at(x, y) + c] / Math.ceil(size / 2) ** 2;
      const add = mean.map((v, c) => Math.max(-22, Math.min(22, (v - have[c]) * 0.6)));
      /* join along the line where old and new differ least */
      const lap = Math.max(2, P - STEP) * D,
        differ = (x: number, y: number) => {
          const i = at(x, y),
            o = ((y0 * D + y) * out.w + x0 * D + x) * 4;
          return [0, 1, 2].reduce((t, c) => t + Math.abs(from.full.d[i + c] + add[c] - out.d[o + c]), 0);
        },
        left = side[Math.floor(P / 2) * P] ? path(size, lap, (s, t) => differ(t, s)) : null,
        up = side[Math.floor(P / 2)] ? path(size, lap, (s, t) => differ(s, t)) : null;
      for (let y = 0; y < size; y++)
        for (let x = 0; x < size; x++) {
          const k = Math.min(1, Math.min(left ? x - left[y] : 9, up ? y - up[x] : 9) / 3 + 0.5);
          if (k <= 0) continue;
          const i = at(x, y),
            o = ((y0 * D + y) * out.w + x0 * D + x) * 4;
          for (let c = 0; c < 3; c++) out.d[o + c] = out.d[o + c] * (1 - k) + (from.full.d[i + c] + add[c]) * k;
        }
      for (let y = 0; y < P; y++)
        for (let x = 0; x < P; x++) {
          const i = (y0 + y) * qw + x0 + x;
          done[i] = 1;
        }
    }
  /* back into all four quarters, only where it was blurred */
  for (let y = 0; y < B; y++)
    for (let x = 0; x < rug.w; x++) {
      const i = (y + top) * rug.w + x,
        s = soft[i];
      if (s < 0.13) continue;
      const a = Math.min(1, Math.max(0, (s - 0.13) / 0.12)),
        t = a * a * (3 - 2 * a),
        o = (Math.min(y, B - 1 - y) * out.w + Math.min(x, rug.w - 1 - x)) * 4;
      for (let c = 0; c < 3; c++) rug.d[i * 4 + c] = rug.d[i * 4 + c] * (1 - t) + out.d[o + c] * t;
    }
}

export type Job = {
  /** a photo of the room or of the whole rug, with its corners */
  view?: { pic: Pic; quad: Quad } | null;
  parts: Part[];
  W: number;
  H: number;
  inset: number;
  widthFt: number;
  lengthFt: number;
};

/** the rug's flat picture, from the best photos there are */
export function fullView({ view, parts, W, H, inset, widthFt, lengthFt }: Job): Pic {
  if (!view) return assemble(parts, W, H, inset, widthFt, lengthFt);
  const rug = straighten(view.pic, view.quad, W, H, inset);
  crisp(rug);
  const find = (tag: PartTag) => parts.find((o) => o.tag === tag);
  const lay = (p: Part, least: number, share?: number) =>
    sharpen(rug, p.pic, p.spot ?? findSpot(p.pic, p.tag)!, p.tag as "corner", inset, { least, share });
  const found = find("corner"),
    corner = found && level(found),
    side = find("border");
  /* first only looking: how large the corner and the side are, and whether both give the border the same width */
  const NEVER = 9;
  const c = corner && lay(corner, NEVER),
    b = side && lay(side, NEVER),
    bd = side ? borderDepth(side) : 0,
    /* the same stripes in both photos tell exactly how their scales compare */
    first = c && b && c.share && b.share ? stripes(corner!, side!, b.share / c.share) : null,
    agree = !!first && first.match > 0.45;
  /* the corner may be judged in a wrong size. When the side fits far better, its size counts, and the stripes give the corner's */
  let same = first,
    sideRules = false;
  if (!agree && c && b && b.match > 0.6 && b.match > c.match + 0.2)
    for (const about of [0.6, 0.78, 1, 1.28, 1.64]) {
      const t = stripes(corner!, side!, about);
      if (t.match > 0.45 && t.match > (same?.match ?? 0)) {
        same = t;
        sideRules = true;
      }
    }
  let deep = 0;
  if (corner && c && (agree || sideRules ? c.match > 0.27 : c.match > 0.38 && !(b && b.match > 0.6))) {
    /* the border is the same all the way round, so it can be laid sharply along all four sides, in the size the corner shows */
    const share = sideRules ? b!.share : agree ? c.share * same!.ratio : undefined,
      cornerShare = sideRules ? b!.share / same!.ratio : c.share,
      depth = (share ? share * bd : c.share * borderDepth(corner)) * W,
      known: Part[] = [{ ...corner, spanFt: cornerShare * widthFt }];
    if (side && share) lay(side, 0.33, share);
    lay(corner, 0, sideRules ? cornerShare : undefined);
    if (side && share) known.push({ ...side, spanFt: share * widthFt });
    if (depth > W * 0.04 && depth < W * 0.32) {
      frame(rug, assemble(known, W, H, inset, widthFt, lengthFt), depth, inset);
      deep = depth;
    }
  } else if (side && b!.match > 0.5) lay(side, 0.5);
  const centre = find("centre");
  if (centre) lay(centre, 0.4);
  mend(
    rug,
    parts.filter((o) => o.tag === "detail" || o.tag === "centre").map((o) => o.pic),
    inset,
    deep,
  );
  return rug;
}
