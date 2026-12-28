/** A picture as plain pixels (red, green, blue, alpha). The same file is used by the backend and by the admin page. */
export type Pic = { w: number; h: number; d: Uint8ClampedArray };
export type Spot = { x: number; y: number };

export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

/** makes a picture smaller by averaging; never makes it bigger */
export function small(p: Pic, size: number): Pic {
  const f = Math.min(1, size / Math.max(p.w, p.h)),
    w = Math.max(1, Math.round(p.w * f)),
    h = Math.max(1, Math.round(p.h * f)),
    d = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    const y0 = Math.floor((y * p.h) / h),
      y1 = Math.max(y0 + 1, Math.floor(((y + 1) * p.h) / h));
    for (let x = 0; x < w; x++) {
      const x0 = Math.floor((x * p.w) / w),
        x1 = Math.max(x0 + 1, Math.floor(((x + 1) * p.w) / w)),
        s = [0, 0, 0, 0];
      for (let j = y0; j < y1; j++)
        for (let i = x0; i < x1; i++) {
          const o = (j * p.w + i) * 4,
            a = p.d[o + 3];
          for (let c = 0; c < 3; c++) s[c] += p.d[o + c] * a;
          s[3] += a;
        }
      const o = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) d[o + c] = s[3] ? s[c] / s[3] : 0;
      d[o + 3] = s[3] / ((y1 - y0) * (x1 - x0));
    }
  }
  return { w, h, d };
}

/** box blur, twice, of one number per pixel */
export function blur(v: Float32Array, w: number, h: number, r: number): Float32Array {
  let a = v;
  r = Math.max(1, Math.round(r));
  for (let turn = 0; turn < 2; turn++)
    for (const across of [true, false]) {
      const o = new Float32Array(w * h),
        n = across ? w : h,
        m = across ? h : w,
        s = across ? 1 : w,
        t = across ? w : 1;
      for (let j = 0; j < m; j++) {
        let sum = 0,
          k = 0;
        for (let i = 0; i < Math.min(r, n); i++, k++) sum += a[j * t + i * s];
        for (let i = 0; i < n; i++) {
          if (i + r < n) ((sum += a[j * t + (i + r) * s]), k++);
          if (i - r - 1 >= 0) ((sum -= a[j * t + (i - r - 1) * s]), k--);
          o[j * t + i * s] = sum / k;
        }
      }
      a = o;
    }
  return a;
}

/** spreads known values (weight > 0) smoothly over the places without a value */
export function spread(v: Float32Array, weight: Float32Array, w: number, h: number, r: number): Float32Array {
  const out = new Float32Array(w * h),
    done = new Float32Array(w * h);
  for (let k = r; ; k *= 2) {
    const a = blur(
        v.map((x, i) => x * weight[i]),
        w,
        h,
        k,
      ),
      b = blur(weight, w, h, k);
    for (let i = 0; i < out.length; i++) {
      if (done[i] >= 1 || b[i] < 1e-5) continue;
      const f = Math.min(1 - done[i], b[i] * 12);
      out[i] += (a[i] / b[i]) * f;
      done[i] += f;
    }
    if (k > Math.max(w, h)) break;
  }
  return out.map((x, i) => (done[i] ? x / done[i] : 0));
}

type Mirror = { h: boolean; v: boolean };

/** how a mirrored copy of the rug has to be moved to fit the real one: found where both are known, continued where not */
function fitting(p: Pic, known: Uint8Array, m: Mirror) {
  const s = small(p, 360),
    { w, h } = s,
    ok = new Uint8Array(w * h),
    g = new Float32Array(w * h * 3);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const X = Math.min(p.w - 1, Math.floor(((x + 0.5) * p.w) / w)),
        Y = Math.min(p.h - 1, Math.floor(((y + 0.5) * p.h) / h)),
        i = y * w + x;
      ok[i] = known[Y * p.w + X];
      for (let c = 0; c < 3; c++) g[i * 3 + c] = s.d[i * 4 + c];
    }
  const R = 11,
    reach = Math.round(Math.max(w, h) * 0.035),
    step = 10,
    gw = Math.ceil(w / step),
    gh = Math.ceil(h / step),
    dx = new Float32Array(gw * gh),
    dy = new Float32Array(gw * gh),
    sure = new Float32Array(gw * gh);
  let total = 0,
    count = 0;
  for (let j = 0; j < gh; j++)
    for (let i = 0; i < gw; i++) {
      const cx = Math.min(w - 1, i * step + step / 2),
        cy = Math.min(h - 1, j * step + step / 2);
      let best = -1,
        bx = 0,
        by = 0;
      const test = (u: number, v: number) => {
        let n = 0,
          a = 0,
          b = 0,
          aa = 0,
          bb = 0,
          ab = 0;
        for (let y = -R; y <= R; y += 2)
          for (let x = -R; x <= R; x += 2) {
            const X = cx + x,
              Y = cy + y;
            if (X < 0 || Y < 0 || X >= w || Y >= h || !ok[Y * w + X]) continue;
            const U = (m.h ? w - 1 - X : X) + u,
              V = (m.v ? h - 1 - Y : Y) + v;
            if (U < 0 || V < 0 || U >= w || V >= h || !ok[V * w + U]) continue;
            for (let c = 0; c < 3; c++) {
              const e = g[(Y * w + X) * 3 + c],
                f = g[(V * w + U) * 3 + c];
              n++;
              a += e;
              b += f;
              aa += e * e;
              bb += f * f;
              ab += e * f;
            }
          }
        if (n < 170) return;
        const q = (ab - (a * b) / n) / Math.sqrt(Math.max(1, (aa - (a * a) / n) * (bb - (b * b) / n))) - 0.004 * Math.hypot(u, v);
        if (q > best) ((best = q), (bx = u), (by = v));
      };
      /* every third step first, then around the best one */
      for (let v = -reach; v <= reach; v += 3) for (let u = -reach; u <= reach; u += 3) test(u, v);
      const [mu, mv] = [bx, by];
      if (best > -0.9) for (let v = mv - 2; v <= mv + 2; v++) for (let u = mu - 2; u <= mu + 2; u++) test(u, v);
      if (best < -0.9) continue;
      total += Math.max(0, best);
      count++;
      const k = j * gw + i;
      dx[k] = bx;
      dy[k] = by;
      sure[k] = clamp((best - 0.35) / 0.4, 0, 1);
    }
  const even = (d: Float32Array) => spread(d, sure, gw, gh, 1),
    X = even(dx),
    Y = even(dy);
  /* the lines of the border are straight in both halves: a whole line moves together, or it would become wavy again */
  const rim = (p.w * 0.27 * w) / p.w / step,
    together = (d: Float32Array, rows: boolean) => {
      const n = rows ? gh : gw,
        m = rows ? gw : gh;
      for (let j = 0; j < n; j++) {
        const f = clamp((rim - Math.min(j, n - 1 - j)) / 2 + 0.5, 0, 1);
        if (!f) continue;
        const at = (i: number) => (rows ? j * gw + i : i * gw + j),
          list = Array.from({ length: m }, (_, i) => at(i)).filter((i) => sure[i] > 0.2);
        list.sort((a, b) => d[a] - d[b]);
        const v = list.length ? d[list[list.length >> 1]] : 0;
        for (let i = 0; i < m; i++) d[at(i)] = d[at(i)] * (1 - f) + v * f;
      }
    };
  together(Y, true);
  together(X, false);
  const T = blur(sure, gw, gh, 1),
    at = (d: Float32Array, x: number, y: number) => {
      const u = clamp((x * w) / p.w / step - 0.5, 0, gw - 1.001),
        v = clamp((y * h) / p.h / step - 0.5, 0, gh - 1.001),
        i = Math.floor(u),
        j = Math.floor(v),
        i1 = Math.min(gw - 1, i + 1),
        j1 = Math.min(gh - 1, j + 1),
        a = u - i,
        b = v - j;
      return (d[j * gw + i] * (1 - a) + d[j * gw + i1] * a) * (1 - b) + (d[j1 * gw + i] * (1 - a) + d[j1 * gw + i1] * a) * b;
    };
  return {
    score: count ? total / count : 0,
    /* an edge of the rug always comes from an edge */
    where: (x: number, y: number) => ({
      x: (m.h ? p.w - 1 - x : x) + ((at(X, x, y) * p.w) / w) * Math.min(1, Math.min(x, p.w - 1 - x) / (p.w * 0.17)),
      y: (m.v ? p.h - 1 - y : y) + ((at(Y, x, y) * p.h) / h) * Math.min(1, Math.min(y, p.h - 1 - y) / (p.w * 0.17)),
    }),
    trust: (x: number, y: number) => at(T, x, y),
  };
}

/** one pixel between four; null where the photo doesn't show the rug */
export function pick(p: Pic, known: Uint8Array | null, x: number, y: number, out: number[]): boolean {
  const i = Math.floor(x),
    j = Math.floor(y);
  if (i < 0 || j < 0 || i >= p.w - 1 || j >= p.h - 1) {
    const X = clamp(Math.round(x), 0, p.w - 1),
      Y = clamp(Math.round(y), 0, p.h - 1);
    if (Math.abs(X - x) > 2 || Math.abs(Y - y) > 2 || (known && !known[Y * p.w + X])) return false;
    for (let c = 0; c < 3; c++) out[c] = p.d[(Y * p.w + X) * 4 + c];
    return true;
  }
  const a = x - i,
    b = y - j,
    o = j * p.w + i;
  if (known && !(known[o] && known[o + 1] && known[o + p.w] && known[o + p.w + 1])) return false;
  for (let c = 0; c < 3; c++)
    out[c] =
      (p.d[o * 4 + c] * (1 - a) + p.d[(o + 1) * 4 + c] * a) * (1 - b) +
      (p.d[(o + p.w) * 4 + c] * (1 - a) + p.d[(o + p.w + 1) * 4 + c] * a) * b;
  return true;
}

/** 0 at the edge of the known area, 1 a little inside it */
const inside = (known: Uint8Array, w: number, h: number, r: number) =>
  blur(Float32Array.from(known), w, h, r).map((v) => clamp((v - 0.5) * 2.2, 0, 1));

/**
 * Fills what the photo doesn't show (corners outside the picture) from the matching side of the same rug: the left from the right,
 * the near end from the far end. The copy is moved a little to continue the real lines, and gets the same light.
 */
export function mirror(p: Pic, known: Uint8Array, m: Mirror, vague: Float32Array, renew = false): void {
  const { w, h } = p;
  {
    if (!renew && known.every((v) => v)) return;
    const { where, trust } = fitting(p, known, m),
      copy = new Float32Array(w * h * 3),
      has = new Uint8Array(w * h),
      blurred = new Float32Array(w * h),
      c3 = [0, 0, 0];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const q = where(x, y);
        if (!pick(p, known, q.x, q.y, c3)) continue;
        has[y * w + x] = 1;
        blurred[y * w + x] = vague[clamp(Math.round(q.y), 0, h - 1) * w + clamp(Math.round(q.x), 0, w - 1)];
        for (let c = 0; c < 3; c++) copy[(y * w + x) * 3 + c] = c3[c];
      }
    /* the light of the real side, continued over the copy */
    const k = 8,
      sw = Math.ceil(w / k),
      sh = Math.ceil(h / k),
      tone = [0, 1, 2].map((c) => {
        const a = new Float32Array(sw * sh),
          b = new Float32Array(sw * sh),
          n = new Float32Array(sw * sh);
        for (let y = 0; y < h; y += 2)
          for (let x = 0; x < w; x += 2) {
            const i = y * w + x,
              s = Math.floor(y / k) * sw + Math.floor(x / k);
            if (!known[i] || !has[i]) continue;
            a[s] += p.d[i * 4 + c];
            b[s] += copy[i * 3 + c];
            n[s]++;
          }
        const A = blur(a, sw, sh, 6),
          B = blur(b, sw, sh, 6),
          N = blur(n, sw, sh, 6),
          g = A.map((v, i) => (N[i] > 0.4 ? clamp((v + 1) / (B[i] + 1), 0.6, 1.6) : 1));
        return spread(
          g,
          N.map((v) => (v > 0.4 ? 1 : 0)),
          sw,
          sh,
          4,
        );
      }),
      real = inside(known, w, h, Math.max(2, w * 0.006));
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (!has[i]) continue;
        /* with soft: only blurred places of the real rug are laid out again, and only where both ends really have the same pattern */
        const a =
          renew && known[i]
            ? 1 -
              clamp((vague[i] - blurred[i]) * 1.6, 0, 1) *
                clamp((Math.max(trust(x, y), Math.min(x, w - x, y) < w * 0.2 ? 0.55 : 0) - 0.25) * 2.5, 0, 1)
            : known[i]
              ? real[i]
              : 0;
        if (a >= 1) continue;
        const u = clamp(x / k - 0.5, 0, sw - 1.001),
          v = clamp(y / k - 0.5, 0, sh - 1.001),
          I = Math.floor(u),
          J = Math.floor(v),
          e = u - I,
          f = v - J;
        for (let c = 0; c < 3; c++) {
          const t = tone[c],
            g =
              (t[J * sw + I] * (1 - e) + t[J * sw + I + 1] * e) * (1 - f) +
              (t[(J + 1) * sw + I] * (1 - e) + t[(J + 1) * sw + I + 1] * e) * f;
          p.d[i * 4 + c] = p.d[i * 4 + c] * a + clamp(copy[i * 3 + c] * g, 0, 255) * (1 - a);
        }
      }
    for (let i = 0; i < known.length; i++) {
      if (!has[i]) continue;
      vague[i] = known[i] ? (renew ? Math.min(vague[i], blurred[i]) : vague[i]) : blurred[i];
      known[i] = 1;
    }
  }
}

/** the four edges of the rug as strips: s runs along the edge, d is the distance from it */
type Strip = { n: number; at: (s: number, d: number) => number };
const strips = (w: number, h: number): Record<"near" | "left" | "right", Strip> => ({
  near: { n: w, at: (s, d) => (h - 1 - d) * w + s },
  left: { n: h, at: (s, d) => (h - 1 - s) * w + d },
  right: { n: h, at: (s, d) => (h - 1 - s) * w + w - 1 - d },
});

/**
 * The border of a rug goes on all the way round. Where a piece of it isn't in the photo, it is continued with the piece of the same
 * border that fits best to what is there: from further along, from the other side, or turned round the corner.
 */
export function continueBorder(p: Pic, known: Uint8Array, vague: Float32Array): void {
  const { w, h } = p,
    all = strips(w, h),
    B = Math.round(w * 0.1),
    ring = Math.round(w * 0.05),
    most = Math.round(w * 0.3),
    fine = Math.max(1, Math.round(w / 260)),
    step = fine * 2;
  /* a pixel belongs to the edge that is nearest: in the corners the borders meet at 45 degrees */
  const own = (t: Strip, s: number, d: number) => s >= d && t.n - 1 - s >= d;
  const fill = (t: Strip, s0: number, s1: number) => {
    let deep = -1;
    for (let s = s0; s < s1; s += 2) for (let d = deep + 1; d < most; d++) if (own(t, s, d) && !known[t.at(s, d)]) deep = d;
    if (deep < 0) return true;
    const need: number[][] = [],
      see: number[][] = [];
    for (let s = Math.max(0, s0 - ring); s < Math.min(t.n, s1 + ring); s += step)
      for (let d = 0; d < Math.min(most, deep + ring); d += step) {
        if (!own(t, s, d)) continue;
        if (known[t.at(s, d)]) see.push([s, d]);
        else if (s >= s0 && s < s1) need.push([s, d]);
      }
    if (see.length < 12) return false;
    const mid = (s0 + s1) >> 1;
    let best = { q: Infinity, t, sign: 1, to: 0, dd: 0, g: [1, 1, 1] };
    const test = (o: Strip, sign: number, to: number, dd: number) => {
      const a = [0, 0, 0],
        b = [0, 0, 0];
      let n = 0,
        blurred = 0;
      for (const [s, d] of need) {
        const S = to + sign * (s - mid),
          D = Math.max(0, d + dd);
        if (S < 0 || S >= o.n || !own(o, S, D)) return;
        const i = o.at(S, D);
        if (!known[i]) return;
        blurred += vague[i];
      }
      for (const [s, d] of see) {
        const S = to + sign * (s - mid),
          D = Math.max(0, d + dd);
        if (S < 0 || S >= o.n || !own(o, S, D) || !known[o.at(S, D)]) continue;
        n++;
        const i = t.at(s, d) * 4,
          j = o.at(S, D) * 4;
        for (let c = 0; c < 3; c++) ((a[c] += p.d[i + c]), (b[c] += p.d[j + c]));
      }
      if (n < see.length * 0.5) return;
      const g = a.map((v, c) => clamp((v + n) / (b[c] + n), 0.65, 1.55));
      let e = 0;
      for (const [s, d] of see) {
        const S = to + sign * (s - mid),
          D = Math.max(0, d + dd);
        if (S < 0 || S >= o.n || !own(o, S, D) || !known[o.at(S, D)]) continue;
        const i = t.at(s, d) * 4,
          j = o.at(S, D) * 4;
        for (let c = 0; c < 3; c++) e += Math.abs(p.d[i + c] - p.d[j + c] * g[c]);
      }
      const q = e / n + (blurred / Math.max(1, need.length)) * 90 + (o === t ? 0 : 4);
      if (q < best.q) best = { q, t: o, sign, to, dd, g };
    };
    for (const o of Object.values(all))
      for (const sign of [1, -1]) for (let to = 0; to < o.n; to += step) for (const dd of [-step, 0, step]) test(o, sign, to, dd);
    if (best.q === Infinity) return false;
    const b = { ...best };
    for (let e = -step; e <= step; e++) for (let f = -step; f <= step; f++) test(b.t, b.sign, b.to + e, b.dd + f);
    const soft = Math.max(3, Math.round(w * 0.012)),
      edge = inside(known, w, h, soft);
    for (let s = Math.max(0, s0 - soft); s < Math.min(t.n, s1 + soft); s++)
      for (let d = 0; d < Math.min(most, deep + soft); d++) {
        const i = t.at(s, d),
          S = best.to + best.sign * (s - mid),
          D = Math.max(0, d + best.dd);
        if (!own(t, s, d) || S < 0 || S >= best.t.n) continue;
        if (!known[i] && (s < s0 || s >= s1)) continue;
        const j = best.t.at(S, D),
          a = known[i] ? edge[i] : 0;
        if (!known[j] || a >= 1) continue;
        for (let c = 0; c < 3; c++) p.d[i * 4 + c] = p.d[i * 4 + c] * a + clamp(p.d[j * 4 + c] * best.g[c], 0, 255) * (1 - a);
        if (!known[i]) ((fresh[i] = 1), (vague[i] = vague[j]));
      }
    for (let s = s0; s < s1; s++)
      for (let d = 0; d <= deep; d++) {
        const i = t.at(s, d);
        if (fresh[i]) ((known[i] = 1), (fresh[i] = 0));
      }
    return true;
  };
  const fresh = new Uint8Array(w * h);
  /* from the parts that are there to the corners */
  const blocks: [Strip, number, number][] = [];
  for (let k = 0; k * B < w / 2; k++) {
    blocks.push([all.near, Math.max(0, Math.round(w / 2) - (k + 1) * B), Math.round(w / 2) - k * B]);
    blocks.push([all.near, Math.round(w / 2) + k * B, Math.min(w, Math.round(w / 2) + (k + 1) * B)]);
  }
  for (let k = Math.ceil(h / 2 / B); k >= 0; k--)
    for (const t of [all.left, all.right]) blocks.push([t, k * B, Math.min(h, (k + 1) * B)]);
  let left = blocks;
  for (let turn = 0; turn < 3 && left.length; turn++) left = left.filter((b) => !fill(...b));
}

/** the last few places without anything get the colours next to them */
export function patch(p: Pic, known: Uint8Array): void {
  if (known.every((v) => v)) return;
  const weight = Float32Array.from(known);
  for (let c = 0; c < 3; c++) {
    const v = new Float32Array(known.length);
    for (let i = 0; i < v.length; i++) v[i] = p.d[i * 4 + c];
    const o = spread(v, weight, p.w, p.h, 2);
    for (let i = 0; i < v.length; i++) if (!known[i]) p.d[i * 4 + c] = o[i];
  }
  known.fill(1);
}

/** finds a sheet of paper lying on the near end of the rug (with the size written on it) and marks it as not known */
export function findNote(p: Pic, known: Uint8Array): number[] | null {
  /* without the last rows first: there the white fringe may touch the sheet */
  return sheet(p, known, 0.985) ?? sheet(p, known, 1);
}

function sheet(p: Pic, known: Uint8Array, end: number): number[] | null {
  const s = small(p, 400),
    { w, h } = s,
    is = new Uint8Array(w * h),
    y0 = Math.floor(h * 0.7);
  for (let y = y0; y < h * end; y++)
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4,
        [r, g, b] = [s.d[o], s.d[o + 1], s.d[o + 2]];
      is[y * w + x] = s.d[o + 3] > 200 && Math.min(r, g, b) > 165 && b >= r - 6 ? 1 : 0;
    }
  const seen = new Uint8Array(w * h);
  let best: number[] | null = null,
    most = 0;
  for (let i = y0 * w; i < w * h; i++) {
    if (!is[i] || seen[i]) continue;
    const todo = [i],
      box = [w, h, 0, 0],
      rows = new Map<number, number>();
    let n = 0;
    seen[i] = 1;
    while (todo.length) {
      const k = todo.pop()!,
        x = k % w,
        y = (k - x) / w;
      n++;
      rows.set(y, (rows.get(y) ?? 0) + 1);
      box[0] = Math.min(box[0], x);
      box[1] = Math.min(box[1], y);
      box[2] = Math.max(box[2], x);
      box[3] = Math.max(box[3], y);
      for (const [a, b] of [
        [x - 1, y],
        [x + 1, y],
        [x, y - 1],
        [x, y + 1],
      ]) {
        const q = b * w + a;
        if (a >= 0 && a < w && b >= y0 && b < h && is[q] && !seen[q]) ((seen[q] = 1), todo.push(q));
      }
    }
    const bw = box[2] - box[0] + 1,
      bh = box[3] - box[1] + 1;
    if (bw > w * 0.05 && bw < w * 0.24 && bh > h * 0.007 && bh < h * 0.16 && n > bw * bh * 0.55 && n > most)
      ((most = n), (best = box));
  }
  if (!best) return null;
  const f = p.w / w,
    m = p.w * 0.008,
    box = [best[0] * f - m, best[1] * f - m, (best[2] + 1) * f + m, (best[3] + 1) * f + m].map(Math.round);
  /* the threads below the sheet belong to it as well */
  if (box[3] > p.h * 0.975) box[3] = p.h;
  box[0] = Math.max(0, box[0]);
  box[2] = Math.min(p.w, box[2]);
  for (let y = Math.max(0, box[1]); y < Math.min(p.h, box[3]); y++) known.fill(0, y * p.w + box[0], y * p.w + box[2]);
  return box;
}

/** covers the sheet of paper with the matching piece of the same border, found further along it */
export function coverNote(p: Pic, known: Uint8Array, box: number[]): boolean {
  const { w, h } = p,
    [x0, y0, x1, y1] = box,
    ring = Math.round((x1 - x0) * 0.55),
    step = Math.max(2, Math.round(w / 260)),
    list: number[][] = [];
  for (let y = y0 - ring; y < Math.min(h, y1 + ring); y += step)
    for (let x = x0 - ring; x < x1 + ring; x += step) if (x >= 0 && y >= 0 && x < w && known[y * w + x]) list.push([x, y]);
  const cx = (x0 + x1) / 2;
  let best = { q: Infinity, flip: false, dx: 0, dy: 0, g: [1, 1, 1] };
  const test = (flip: boolean, dx: number, dy: number) => {
    const X = (x: number) => Math.round((flip ? 2 * cx - x : x) + dx),
      a = [0, 0, 0],
      b = [0, 0, 0];
    /* the piece itself has to be there completely */
    for (const y of [y0, (y0 + y1) >> 1, y1 - 1])
      for (let x = x0; x <= x1; x += step) {
        const u = X(x),
          v = clamp(y + dy, 0, h - 1);
        if (u < 0 || u >= w || !known[v * w + u]) return;
      }
    let n = 0;
    for (const [x, y] of list) {
      const u = X(x),
        v = y + dy;
      if (u < 0 || u >= w || v < 0 || v >= h || !known[v * w + u]) continue;
      n++;
      for (let c = 0; c < 3; c++) ((a[c] += p.d[(y * w + x) * 4 + c]), (b[c] += p.d[(v * w + u) * 4 + c]));
    }
    if (n < list.length * 0.55) return;
    const g = a.map((v, c) => clamp(v / b[c], 0.75, 1.33));
    let e = 0;
    for (const [x, y] of list) {
      const u = X(x),
        v = y + dy;
      if (u < 0 || u >= w || v < 0 || v >= h || !known[v * w + u]) continue;
      for (let c = 0; c < 3; c++) e += Math.abs(p.d[(y * w + x) * 4 + c] - p.d[(v * w + u) * 4 + c] * g[c]);
    }
    if (e / n < best.q) best = { q: e / n, flip, dx, dy, g };
  };
  const reach = Math.round(h * 0.014);
  for (const flip of [false, true])
    for (let dx = -Math.round(w * 0.6); dx <= w * 0.6; dx += step)
      for (let dy = -reach; dy <= reach; dy += step) test(flip, dx, dy);
  if (best.q === Infinity) return false;
  const near = { ...best };
  for (let dx = -step; dx <= step; dx++) for (let dy = -step; dy <= step; dy++) test(near.flip, near.dx + dx, near.dy + dy);
  const soft = Math.max(2, Math.round(w * 0.006));
  for (let y = Math.max(0, y0 - soft); y < Math.min(h, y1 + soft); y++)
    for (let x = Math.max(0, x0 - soft); x < Math.min(w, x1 + soft); x++) {
      const out = Math.max(x0 - x, x - x1 + 1, y0 - y, y - y1 + 1, 0),
        u = Math.round((best.flip ? 2 * cx - x : x) + best.dx),
        v = clamp(y + best.dy, 0, h - 1),
        i = y * w + x;
      if (u < 0 || u >= w || !known[v * w + u] || (!known[i] && out > 0)) continue;
      const a = known[i] ? out / (soft + 1) : 0;
      for (let c = 0; c < 3; c++)
        p.d[i * 4 + c] = p.d[i * 4 + c] * a + clamp(p.d[(v * w + u) * 4 + c] * best.g[c], 0, 255) * (1 - a);
    }
  for (let y = y0; y < Math.min(h, y1); y++) known.fill(1, y * w + x0, y * w + x1);
  return true;
}

/** brings back some of the detail that the photo lost at the far end; sharp places stay as they are */
export function crisp(p: Pic, amount: Float32Array): void {
  const { w, h } = p,
    l = new Float32Array(w * h);
  for (let i = 0; i < l.length; i++) l[i] = p.d[i * 4] * 0.3 + p.d[i * 4 + 1] * 0.59 + p.d[i * 4 + 2] * 0.11;
  const b = blur(l, w, h, Math.max(1, w * 0.0022));
  for (let i = 0; i < l.length; i++) {
    const v = clamp((l[i] - b[i]) * amount[i], -38, 38);
    for (let c = 0; c < 3; c++) p.d[i * 4 + c] += v;
  }
}

/**
 * Takes away what shows along the edges and isn't rug: a hair of floor, or the white fringe (the website draws its own). bad: 1 for
 * floor; without it, the edge that no photo and no copy could fill. The last bit of the rug is stretched by that much.
 */
export function tidy(p: Pic, known: Uint8Array, bad: Uint8Array | null): void {
  const { w, h } = p,
    white = (i: number) => Math.min(p.d[i * 4], p.d[i * 4 + 1], p.d[i * 4 + 2]) > 172 && p.d[i * 4 + 2] >= p.d[i * 4] - 14,
    light = (i: number) => p.d[i * 4] + p.d[i * 4 + 1] + p.d[i * 4 + 2];
  for (const [n, m, at, limit] of [
    [w, h, (s: number, d: number) => (h - 1 - d) * w + s, 0.03 * h],
    [w, h, (s: number, d: number) => d * w + s, 0.03 * h],
    [h, w, (s: number, d: number) => s * w + d, (bad ? 0.016 : 0.033) * w],
    [h, w, (s: number, d: number) => s * w + w - 1 - d, (bad ? 0.016 : 0.033) * w],
  ] as [number, number, (s: number, d: number) => number, number][]) {
    const L = Math.round(limit),
      ends = n === w,
      cut = new Float32Array(n);
    for (let s = 0; s < n; s++) {
      const inner = at(s, Math.min(m - 1, L * 2));
      let k = 0;
      for (let d = 0; d < L; d++) {
        const i = at(s, d);
        if (!bad) {
          if (!known[i]) k = d + 1;
        } else if (known[i] && (bad[i] || (ends && white(i) && known[inner] && light(i) > light(inner) + 45))) k = d + 1;
      }
      cut[s] = k;
    }
    /* one straight line that leaves out nearly all of it; where the edge isn't known, it says nothing */
    const list: number[][] = [];
    for (let s = 0; s < n; s++) if (!bad || known[at(s, L * 2)]) list.push([s / n - 0.5, cut[s]]);
    if (!list.length) continue;
    const part = (from: number, to: number) => {
        const l = list.filter((o) => o[0] >= from && o[0] < to).map((o) => o[1]);
        l.sort((a, b) => a - b);
        return l.length > n * 0.06 ? l[Math.floor(l.length * (bad ? 0.9 : 0.999))] : null;
      },
      a = part(-0.5, 0),
      b = part(0, 0.5),
      from = a ?? b ?? 0,
      to = b ?? a ?? 0,
      line = Float32Array.from({ length: n }, (_, s) => Math.max(0, from + (to - from) * ((s / n - 0.25) * 2))),
      band = L * 4,
      row = new Float32Array(band * 3),
      has = new Uint8Array(band);
    for (let s = 0; s < n; s++) {
      const t = line[s] > 0.3 ? line[s] + 1.5 : 0;
      if (!t) continue;
      for (let d = 0; d < band; d++) {
        const x = t + (d * (band - t)) / band,
          a = Math.min(band - 1, Math.floor(x)),
          b = Math.min(band - 1, a + 1),
          f = x - a,
          i = at(s, a),
          j = at(s, b);
        has[d] = known[i] && known[j] ? 1 : 0;
        for (let c = 0; c < 3; c++) row[d * 3 + c] = p.d[i * 4 + c] * (1 - f) + p.d[j * 4 + c] * f;
      }
      for (let d = 0; d < band; d++) {
        const i = at(s, d);
        known[i] = has[d];
        for (let c = 0; c < 3; c++) p.d[i * 4 + c] = row[d * 3 + c];
      }
    }
  }
}

/** shadows and folds: every place gets the light that the four matching places of the rug have together */
export function evenLight(p: Pic): void {
  const { w, h } = p,
    k = 6,
    sw = Math.ceil(w / k),
    sh = Math.ceil(h / k),
    sum = new Float32Array(sw * sh),
    n = new Float32Array(sw * sh);
  for (let y = 0; y < h; y += 2)
    for (let x = 0; x < w; x += 2) {
      const o = (y * w + x) * 4,
        s = Math.floor(y / k) * sw + Math.floor(x / k);
      sum[s] += p.d[o] * 0.3 + p.d[o + 1] * 0.59 + p.d[o + 2] * 0.11;
      n[s]++;
    }
  const l = blur(
      sum.map((v, i) => Math.log(4 + v / n[i])),
      sw,
      sh,
      sw * 0.045,
    ),
    gain = l.map((v, i) => {
      const x = i % sw,
        y = (i - x) / sw,
        a = sw - 1 - x,
        b = (sh - 1 - y) * sw;
      return clamp(Math.exp((l[i] + l[y * sw + a] + l[b + x] + l[b + a]) / 4 - v), 0.6, 1.7);
    });
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = clamp(x / k - 0.5, 0, sw - 1.001),
        v = clamp(y / k - 0.5, 0, sh - 1.001),
        i = Math.floor(u),
        j = Math.floor(v),
        e = u - i,
        f = v - j,
        g =
          (gain[j * sw + i] * (1 - e) + gain[j * sw + i + 1] * e) * (1 - f) +
          (gain[(j + 1) * sw + i] * (1 - e) + gain[(j + 1) * sw + i + 1] * e) * f,
        o = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) p.d[o + c] *= g;
    }
}
