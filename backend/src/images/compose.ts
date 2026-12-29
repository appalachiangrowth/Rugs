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

/** like pick, but with the 16 pixels around the place: keeps lines sharp where the photo has to be made bigger */
export function pickSharp(p: Pic, x: number, y: number, out: number[]): boolean {
  const i = Math.floor(x),
    j = Math.floor(y);
  if (i < 1 || j < 1 || i >= p.w - 2 || j >= p.h - 2) return pick(p, null, x, y, out);
  const part = (t: number) => [
      ((-0.5 * t + 1) * t - 0.5) * t,
      (1.5 * t - 2.5) * t * t + 1,
      ((-1.5 * t + 2) * t + 0.5) * t,
      (0.5 * t - 0.5) * t * t,
    ],
    a = part(x - i),
    b = part(y - j);
  for (let c = 0; c < 3; c++) {
    let v = 0;
    for (let m = 0; m < 4; m++) {
      const o = ((j + m - 1) * p.w + i - 1) * 4 + c;
      v += b[m] * (a[0] * p.d[o] + a[1] * p.d[o + 4] + a[2] * p.d[o + 8] + a[3] * p.d[o + 12]);
    }
    out[c] = clamp(v, 0, 255);
  }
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
      real = inside(known, w, h, Math.max(2, w * (renew ? 0.006 : 0.014)));
    /* the two halves are not alike everywhere: where the photo shows another colour or another figure, the photo is right */
    const same = new Float32Array(w * h).fill(1);
    if (renew) {
      const gap = new Float32Array(w * h),
        both = new Float32Array(w * h);
      for (let i = 0; i < w * h; i++) both[i] = known[i] && has[i] ? 1 : 0;
      const share = blur(both, w, h, w * 0.013);
      for (let c = 0; c < 3; c++) {
        const d = new Float32Array(w * h);
        for (let i = 0; i < w * h; i++)
          if (both[i])
            d[i] = p.d[i * 4 + c] - copy[i * 3 + c] * tone[c][Math.floor(Math.floor(i / w) / k) * sw + Math.floor((i % w) / k)];
        const o = blur(d, w, h, w * 0.013);
        for (let i = 0; i < w * h; i++) gap[i] += Math.abs(o[i] / Math.max(0.2, share[i])) / 3;
      }
      const wide = blur(gap, w, h, w * 0.02);
      for (let i = 0; i < w * h; i++)
        same[i] = Math.max(clamp((26 - wide[i]) / 8, 0, 1), /* too blurred to tell */ clamp((vague[i] - 0.6) * 4, 0, 1));
    }
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (!has[i]) continue;
        /* with soft: only blurred places of the real rug are laid out again, and only where both ends really have the same pattern */
        const a =
          renew && known[i]
            ? 1 -
              clamp((vague[i] - blurred[i]) * 1.6, 0, 1) *
                same[i] *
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
      vague[i] = known[i] ? (renew && same[i] > 0.5 ? Math.min(vague[i], blurred[i]) : vague[i]) : blurred[i];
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

/** one long side or half an end, from a corner: s runs along the edge away from the corner, d is the distance from the edge */
type Arm = { n: number; at: (s: number, d: number) => number };

/** the line at the edge of the rug: how deep it lies, its colour and the colour of the plain stripe outside of it */
type Rim = { at: number; line: number[]; plain: number[] };

/** finds the line at the edge on one side, piece by piece, and lays it exactly straight; the pattern next to it follows */
function straightHem(p: Pic, t: Arm, rim: Rim): void {
  const { w } = p,
    step = 3,
    n = Math.ceil(t.n / step),
    most = Math.round(rim.at + w * 0.024),
    fade = Math.round(w * 0.065),
    half = Math.max(4, Math.round(w * 0.007)),
    out = Math.max(3, Math.round(w * 0.005)),
    /* mean colour along the edge, one row for every depth */
    rows = new Float32Array(n * (most + 2) * 3),
    of = (k: number, d: number, c: number) => rows[(k * (most + 2) + d) * 3 + c];
  for (let k = 0; k < n; k++)
    for (let d = 0; d < most + 2; d++)
      for (let c = 0; c < 3; c++) {
        let v = 0,
          m = 0;
        for (let x = -half; x <= half; x += 2) ((v += p.d[t.at(clamp(k * step + x, 0, t.n - 1), d) * 4 + c]), m++);
        rows[(k * (most + 2) + d) * 3 + c] = v / m;
      }
  const lum = (k: number, d: number) => (of(k, d, 0) + of(k, d, 1) + of(k, d, 2)) / 3,
    deepest = (rim.plain[0] + rim.plain[1] + rim.plain[2] - rim.line[0] - rim.line[1] - rim.line[2]) / 3,
    /* a line is darker than the stripe right outside of it, however light or dark the photo is there */
    cost = (k: number, d: number) => {
      if (d < out + 1) return 150;
      let o = 0,
        low = 255,
        high = 0;
      for (let e = 3; e <= out + 1; e++) {
        const l = lum(k, d - e);
        ((o += l / (out - 1)), (low = Math.min(low, l)), (high = Math.max(high, l)));
      }
      return Math.max(0, deepest * 0.8 - (o - lum(k, d))) + (high - low) * 0.5 + Math.abs(d - rim.at) * 0.5;
    };
  /* the best way along the side; the line may jump where two pieces meet, but only for a good reason */
  let v = new Float32Array(most);
  for (let d = 0; d < most; d++) v[d] = cost(0, d);
  const back: Int16Array[] = [];
  for (let k = 1; k < n; k++) {
    const o = new Float32Array(most),
      b = new Int16Array(most);
    for (let d = 0; d < most; d++) {
      let m = Infinity;
      for (let f = 0; f < most; f++) {
        const e = Math.abs(d - f),
          q = v[f] + (e === 0 ? 0 : e === 1 ? 12 : 170 + e * 5);
        if (q < m) ((m = q), (b[d] = f));
      }
      o[d] = m + cost(k, d);
    }
    back.push(b);
    v = o;
  }
  const off = new Float32Array(n);
  let d0 = v.indexOf(v.reduce((x, y) => Math.min(x, y)));
  for (let k = n - 1; k >= 0; k--) {
    off[k] = d0 - rim.at;
    if (k) d0 = back[k - 1][d0];
  }
  const row = new Float32Array(fade * 3),
    keep = rim.at + 3;
  for (let s = 0; s < t.n; s++) {
    const e = off[Math.min(n - 1, Math.round(s / step))];
    if (!e) continue;
    const stop = Math.min(fade, s + 1, t.n - s);
    for (let d = 0; d < stop; d++) {
      const x = Math.max(0, d + e * (d < keep ? 1 : (fade - d) / (fade - keep))),
        a = Math.floor(x),
        r = x - a;
      for (let c = 0; c < 3; c++) row[d * 3 + c] = p.d[t.at(s, a) * 4 + c] * (1 - r) + p.d[t.at(s, a + 1) * 4 + c] * r;
    }
    for (let d = 0; d < stop; d++) for (let c = 0; c < 3; c++) p.d[t.at(s, d) * 4 + c] = row[d * 3 + c];
  }
}

/**
 * The lines between the bands of the border: each one that can be followed all along a side is laid exactly straight, and the bands
 * between them move along. Only the border moves; the middle of the rug stays as it is.
 */
export function straightBands(p: Pic): void {
  const { w, h } = p,
    sides: Arm[] = [
      { n: w, at: (s, d) => (h - 1 - d) * w + s },
      { n: w, at: (s, d) => d * w + s },
      { n: h, at: (s, d) => (h - 1 - s) * w + d },
      { n: h, at: (s, d) => (h - 1 - s) * w + w - 1 - d },
    ],
    step = 3,
    most = Math.round(w * 0.27),
    half = Math.max(5, Math.round(w * 0.009)),
    reach = Math.max(3, Math.round(w * 0.004)),
    slack = Math.round(w * 0.024);
  for (const t of sides) {
    const n = Math.floor(t.n / step),
      light = new Float32Array(n * most),
      ridge = new Float32Array(n * most);
    for (let k = 0; k < n; k++)
      for (let d = 0; d < most; d++) {
        let v = 0,
          m = 0;
        for (let x = -half; x <= half; x += 2) {
          const i = t.at(clamp(k * step + x, 0, t.n - 1), d) * 4;
          ((v += p.d[i] + p.d[i + 1] + p.d[i + 2]), m++);
        }
        light[k * most + d] = v / m / 3;
      }
    for (let k = 0; k < n; k++)
      for (let d = reach; d < most - reach; d++) {
        const l = light[k * most + d];
        ridge[k * most + d] = clamp(Math.min(light[k * most + d - reach], light[k * most + d + reach]) - l, 0, 30);
      }
    const lines: { at: number; move: Float32Array }[] = [],
      taken = new Uint8Array(most);
    for (let round = 0; round < 6; round++) {
      /* the clearest line that is left: where most of the side has one at about the same depth */
      let best = { q: 0, d: 0 };
      for (let d = Math.round(w * 0.045); d < most - slack; d++) {
        if (taken[d]) continue;
        let q = 0;
        for (let part = 0; part < 12; part++) {
          let top = 0;
          for (let e = -Math.round(slack / 2); e <= slack / 2; e++) {
            let v = 0;
            const a = Math.floor((n * (part + 2)) / 16),
              b = Math.floor((n * (part + 3)) / 16);
            for (let k = a; k < b; k++) v += ridge[k * most + clamp(d + e, 0, most - 1)];
            top = Math.max(top, v / (b - a) - Math.abs(e) * 0.12);
          }
          q += Math.min(top, 16);
        }
        if (q > best.q) best = { q, d };
      }
      if (best.q < 12 * 7) break;
      const lo = Math.max(reach, best.d - slack),
        m = Math.min(most - reach, best.d + slack) - lo;
      for (let d = Math.max(0, best.d - slack); d < Math.min(most, best.d + slack); d++) taken[d] = 1;
      let v = new Float32Array(m);
      const back: Int8Array[] = [];
      for (let k = 0; k < n; k++) {
        const o = new Float32Array(m),
          b = new Int8Array(m);
        for (let d = 0; d < m; d++) {
          let c = v[d];
          if (d && v[d - 1] + 7 < c) ((c = v[d - 1] + 7), (b[d] = -1));
          if (d < m - 1 && v[d + 1] + 7 < c) ((c = v[d + 1] + 7), (b[d] = 1));
          const deep = d + lo,
            s = k * step,
            /* behind the corner the line belongs to the other side */
            real = s > deep && s < t.n - deep;
          o[d] = c + (real ? 16 - Math.min(16, ridge[k * most + deep]) : 4);
        }
        back.push(b);
        v = o;
      }
      const way = new Float32Array(n);
      let d = v.indexOf(v.reduce((x, y) => Math.min(x, y)));
      for (let k = n - 1; k >= 0; k--) ((way[k] = d + lo), (d += back[k][d]));
      /* is it really there nearly everywhere? */
      const from = Math.ceil(best.d / step) + 3;
      let hits = 0;
      for (let k = from; k < n - from; k++) if (ridge[k * most + way[k]] > 4) hits++;
      if (hits < (n - 2 * from) * 0.7) continue;
      const at = [...way].slice(from, n - from).sort((x, y) => x - y)[(n - 2 * from) >> 1];
      /* knot by knot the line may wander a little: that is the weave */
      const move = new Float32Array(n);
      for (let k = 0; k < n; k++) {
        let a = 0,
          c = 0;
        for (let e = -8; e <= 8; e++) {
          const g = Math.exp(-(e * e) / 18);
          ((a += g * way[clamp(k + e, from, n - 1 - from)]), (c += g));
        }
        move[k] = a / c - at;
      }
      /* a real line leans or bows gently; an ornament that looks like one jumps */
      let rough = 0;
      const r = Math.round(n / 14);
      for (let k = from; k < n - from; k++) {
        /* the straight piece that fits best around this place */
        const m = [0, 0, 0, 0, 0];
        for (let e = -r; e <= r; e += 2) {
          const g = k + e;
          if (g < from || g >= n - from) continue;
          [1, e, e * e, way[g], e * way[g]].forEach((q, i) => (m[i] += q));
        }
        const here = (m[3] * m[2] - m[1] * m[4]) / Math.max(1, m[0] * m[2] - m[1] * m[1]);
        rough += Math.abs(way[k] - here) / (n - 2 * from);
      }
      if (rough > w * 0.00095) continue;
      /* and no two lines right next to each other, nor one that would squeeze the band beside it */
      if (
        lines.some((l) => {
          const gap = Math.abs(l.at - at);
          return gap < w * 0.02 || l.move.some((v, k) => Math.abs(v - move[k]) > gap * 0.3);
        })
      )
        continue;
      lines.push({ at, move });
    }
    lines.sort((a, b) => a.at - b.at);
    if (!lines.length) continue;
    const rim = Math.round(w * 0.04),
      end = Math.min(w * 0.45, lines[lines.length - 1].at + w * 0.1),
      deep = Math.ceil(end),
      row = new Float32Array(deep * 3);
    for (let s = 0; s < t.n; s++) {
      const x = clamp(s / step, 0, n - 1.001),
        k = Math.floor(x),
        f = x - k,
        off = lines.map((l) => l.move[k] * (1 - f) + l.move[k + 1] * f),
        stop = Math.min(deep, s + 1, t.n - s);
      if (off.every((v) => Math.abs(v) < 0.15)) continue;
      for (let d = 0; d < stop; d++) {
        let j = 0;
        while (j < lines.length && lines[j].at < d) j++;
        const a = j ? lines[j - 1].at : rim,
          b = j < lines.length ? lines[j].at : end,
          e0 = j ? off[j - 1] : 0,
          e1 = j < lines.length ? off[j] : 0,
          z = Math.max(0, d + e0 + (e1 - e0) * clamp((d - a) / Math.max(1, b - a), 0, 1)),
          g = Math.floor(z),
          r = z - g;
        for (let c = 0; c < 3; c++) row[d * 3 + c] = p.d[t.at(s, g) * 4 + c] * (1 - r) + p.d[t.at(s, g + 1) * 4 + c] * r;
      }
      for (let d = 0; d < stop; d++) for (let c = 0; c < 3; c++) p.d[t.at(s, d) * 4 + c] = row[d * 3 + c];
    }
  }
}

/** the plain stripes and the line right at the edge run round the whole rug: the sides get them from the end, where they are clear */
export function edging(p: Pic): void {
  const { w, h } = p,
    t: Arm = { n: w, at: (s, d) => (h - 1 - d) * w + s },
    others: Arm[] = [
      { n: h, at: (s, d) => (h - 1 - s) * w + d },
      { n: h, at: (s, d) => (h - 1 - s) * w + w - 1 - d },
      { n: w, at: (s, d) => d * w + s },
    ],
    a = Math.round(w * 0.12),
    b = w - a;
  /* how deep the plain stripes go; without any there is nothing to do */
  let even = 0;
  for (; even < w * 0.03; even++) {
    const v: number[] = [];
    for (let s = a; s < b; s += 3) v.push((p.d[t.at(s, even) * 4] + p.d[t.at(s, even) * 4 + 1] + p.d[t.at(s, even) * 4 + 2]) / 3);
    v.sort((x, y) => x - y);
    if (v[Math.floor(v.length * 0.8)] - v[Math.floor(v.length * 0.2)] > 26) break;
  }
  if (even < w * 0.006) return;
  /* the line: the darkest place just behind the stripes */
  const mid = (d: number) =>
      [0, 1, 2].map((c) => {
        const v: number[] = [];
        for (let s = a; s < b; s += 3) v.push(p.d[t.at(s, d) * 4 + c]);
        return v.sort((x, y) => x - y)[v.length >> 1];
      }),
    sum = (v: number[]) => v[0] + v[1] + v[2];
  let at = even;
  for (let d = Math.max(3, even - 4); d < even + w * 0.012; d++) if (sum(mid(d)) < sum(mid(at))) at = d;
  const rim: Rim = { at, line: mid(at), plain: mid(Math.max(1, Math.round(at * 0.45))) };
  if (sum(rim.plain) - sum(rim.line) < 60) return;
  straightHem(p, t, rim);
  let deep = 0,
    last = 255,
    first = 0,
    plain = 0;
  const light = (i: number) => (p.d[i * 4] + p.d[i * 4 + 1] + p.d[i * 4 + 2]) / 3;
  for (let d = 0; d < w * 0.035; d++) {
    let n = 0,
      m = 0,
      mm = 0;
    for (let s = a; s < b; s += 7) {
      let v = 0;
      for (let e = 0; e < 7; e++) {
        const i = t.at(s + e, d);
        v += (p.d[i * 4] + p.d[i * 4 + 1] + p.d[i * 4 + 2]) / 21;
      }
      n++;
      m += v;
      mm += v * v;
    }
    const sd = Math.sqrt(Math.max(0, mm / n - (m / n) ** 2));
    /* plain stripes, and then the dark line down to its middle */
    if (sd > 28 || (sd > 17 && (m / n > last || d > plain + w * 0.01))) break;
    if (!d) first = m / n;
    /* behind the line the pattern begins */
    if (last < first - 12 && m / n > last) break;
    if (sd <= 17) plain = d;
    last = m / n;
    deep = d + 1;
    if (sd > 17) continue;
    /* specks across the stripes */
    for (let s = 0; s < w; s++) {
      const i = t.at(s, d);
      if (Math.abs(light(i) - m / n) < 30 + sd) continue;
      for (let e = 1; e < 40; e++) {
        const j = [s - e, s + e]
          .filter((x) => x >= 0 && x < w)
          .map((x) => t.at(x, d))
          .find((k) => Math.abs(light(k) - m / n) < 12 + sd);
        if (j === undefined) continue;
        for (let c = 0; c < 3; c++) p.d[i * 4 + c] = p.d[j * 4 + c];
        break;
      }
    }
  }
  if (deep < w * 0.006) return;
  for (const o of others) {
    straightHem(p, o, rim);
    for (let s = 0; s < o.n; s++)
      for (let d = 0; d < deep && d <= s && d < o.n - s; d++) {
        const x = s % (2 * (b - a)),
          j = t.at(s < b ? s : a + (x < b - a ? x : 2 * (b - a) - 1 - x), d),
          i = o.at(s, d),
          f = clamp((deep - d) / 2, 0, 1);
        for (let c = 0; c < 3; c++) p.d[i * 4 + c] = p.d[i * 4 + c] * (1 - f) + p.d[j * 4 + c] * f;
      }
  }
}

/**
 * Closes the border of the rug all the way round: the corners that lie outside the photo, the place under a sheet of paper, or a whole
 * end that the photo cuts off. What is missing is continued with the same border from further along; the corners are mitred, so that
 * all lines meet; every join is laid where both pieces look alike. false: the photo doesn't show enough of the border for that.
 */
export function closeBorder(p: Pic, known: Uint8Array, vague: Float32Array, whole: boolean, shown: number[]): boolean {
  const { w, h } = p,
    end =
      (far: boolean, right: boolean): Arm["at"] =>
      (s, d) =>
        (far ? d : h - 1 - d) * w + (right ? w - 1 - s : s),
    side =
      (far: boolean, right: boolean): Arm["at"] =>
      (s, d) =>
        (far ? s : h - 1 - s) * w + (right ? w - 1 - d : d),
    ends = (far: boolean, right: boolean): Arm => ({ n: w, at: end(far, right) }),
    sides = (far: boolean, right: boolean): Arm => ({ n: h, at: side(far, right) }),
    most = Math.round(w * 0.27),
    step = Math.max(2, Math.round(w / 330)),
    ring = Math.round(w * 0.13),
    differ = (i: number, j: number, g = [1, 1, 1]) => {
      let e = 0;
      for (let c = 0; c < 3; c++) e += Math.abs(p.d[i * 4 + c] - p.d[j * 4 + c] * g[c]);
      return e;
    };

  /** continues a border into a gap with the one piece of border that fits best to what is next to the gap */
  const fill = (t: Arm, s0: number, s1: number, from: Arm[]) => {
    const need: number[][] = [],
      see: number[][] = [];
    let a = Infinity,
      b = -1,
      deep = 0;
    for (let s = s0; s < s1; s++)
      for (let d = 0; d < most; d++)
        if (s >= d && t.n - 1 - s >= d && !known[t.at(s, d)])
          ((a = Math.min(a, s)), (b = Math.max(b, s)), (deep = Math.max(deep, d)));
    if (b < 0) return true;
    for (let s = Math.max(0, a - ring); s < Math.min(t.n, b + ring); s += step)
      for (let d = 0; d < Math.min(most, deep + ring / 3); d += step) {
        if (s < d || t.n - 1 - s < d) continue;
        (known[t.at(s, d)] ? see : need).push([s, d]);
      }
    if (see.length < 30) return false;
    const mid = (a + b) >> 1;
    let best = { q: Infinity, o: t, sign: 1, to: 0, dd: 0, g: [1, 1, 1] };
    const test = (o: Arm, sign: number, to: number, dd: number, z = 1) => {
      const j = (s: number, d: number) => {
        const S = to + sign * (s - mid);
        return S < 0 || S >= o.n ? -1 : o.at(S, Math.max(0, d + dd));
      };
      let blurred = 0;
      for (let k = 0; k < need.length; k += z) {
        const i = j(need[k][0], need[k][1]);
        if (i < 0 || !known[i]) return;
        blurred += vague[i];
      }
      const A = [0, 0, 0],
        B = [0, 0, 0];
      let n = 0;
      for (let k = 0; k < see.length; k += z) {
        const i = j(see[k][0], see[k][1]);
        if (i < 0 || !known[i]) continue;
        n++;
        const e = t.at(see[k][0], see[k][1]);
        for (let c = 0; c < 3; c++) ((A[c] += p.d[e * 4 + c]), (B[c] += p.d[i * 4 + c]));
      }
      if (n < (see.length / z) * 0.34) return;
      const g = A.map((v, c) => clamp((v + n) / (B[c] + n), 0.7, 1.45));
      let e = 0;
      for (let k = 0; k < see.length; k += z) {
        const i = j(see[k][0], see[k][1]);
        if (i >= 0 && known[i]) e += differ(t.at(see[k][0], see[k][1]), i, g);
      }
      const q = e / n + (blurred / Math.max(1, need.length / z)) * 260 + (1 - (n * z) / see.length) * 20 + (o === t ? 0 : 30);
      if (q < best.q) best = { q, o, sign, to, dd, g };
    };
    for (const o of from) for (const sign of [1, -1]) for (let to = 0; to < o.n; to += step) test(o, sign, to, 0, 3);
    if (best.q === Infinity) return false;
    const k = { ...best };
    best.q = Infinity;
    for (let e = -step; e <= step; e++) for (let f = -1; f <= 1; f++) test(k.o, k.sign, k.to + e, f);
    if (best.q === Infinity) return false;
    /* right at the join the lines have to meet */
    const edge2 = see.filter(([s, d]) => {
      for (const e of [-0.03 * w, 0.03 * w]) {
        const S = Math.round(s + e);
        if (S >= d && S < t.n - d && !known[t.at(S, d)]) return true;
      }
      return false;
    });
    let least = Infinity,
      dd = best.dd;
    for (let f = -2; f <= 2; f++) {
      let e = Math.abs(f - best.dd) * 0.4,
        n = 0;
      for (const [s, d] of edge2) {
        const S = best.to + best.sign * (s - mid),
          i = S < 0 || S >= best.o.n ? -1 : best.o.at(S, Math.max(0, d + f));
        if (i < 0 || !known[i]) continue;
        n++;
        e += (differ(t.at(s, d), i, best.g) - e) / n;
      }
      if (n > edge2.length * 0.3 && e < least) ((least = e), (dd = f));
    }
    best.dd = dd;
    /* the join: along every line of the border where both pieces look most alike */
    const B = best,
      soft = 3,
      from2 = (s: number, d: number) => {
        const S = B.to + B.sign * (s - mid);
        return S < 0 || S >= B.o.n ? -1 : B.o.at(S, Math.max(0, d + B.dd));
      },
      list: [number, number, number][] = [];
    for (const way of [1, -1]) {
      const edge = new Int32Array(deep + 1).fill(-1);
      for (let d = 0; d <= deep; d++) {
        for (let s = Math.max(a, d); s <= Math.min(b, t.n - 1 - d); s++)
          if (!known[t.at(s, d)]) edge[d] = edge[d] < 0 ? s : way > 0 ? Math.max(edge[d], s) : Math.min(edge[d], s);
      }
      const cut = seam(deep + 1, Math.round(ring * 0.8), (d, k) => {
        if (edge[d] < 0) return 0;
        const s = edge[d] + way * (k + soft);
        if (s < d || s > t.n - 1 - d) return 200;
        const i = t.at(s, d),
          j = from2(s, d);
        return j < 0 || !known[j] || !known[i] ? 900 : differ(i, j, B.g) + k * 0.12;
      });
      for (let d = 0; d <= deep; d++) {
        if (edge[d] < 0) continue;
        for (let k = 1; k <= cut[d] + 2 * soft; k++) {
          const s = edge[d] + way * k;
          if (s >= d && s <= t.n - 1 - d) list.push([s, d, clamp((cut[d] + 2 * soft + 1 - k) / (2 * soft), 0, 1)]);
        }
      }
    }
    for (let d = 0; d <= deep; d++)
      for (let s = Math.max(a, d); s <= Math.min(b, t.n - 1 - d); s++) if (!known[t.at(s, d)]) list.push([s, d, 1]);
    const put = list
      .map(([s, d, f]) => [t.at(s, d), from2(s, d), f])
      .filter((o) => o[1] >= 0 && known[o[1]])
      .map(([i, j, f]) => [i, f, vague[j], ...[0, 1, 2].map((c) => clamp(p.d[j * 4 + c] * B.g[c], 0, 255))]);
    for (const [i, f, v, ...c] of put) {
      for (let k = 0; k < 3; k++) p.d[i * 4 + k] = p.d[i * 4 + k] * (1 - f) + c[k] * f;
      if (!known[i] || f > 0.5) vague[i] = v;
      known[i] = 1;
    }
    return true;
  };

  /** the corner as a mitre: the long side begins like the end does, and goes over into what is really there */
  const corner = (t: Arm, o: Arm) => {
    const first = new Int32Array(most).fill(-1);
    let deep = -1,
      up = 0;
    const limit = Math.round(h * 0.42);
    for (let d = 0; d < most; d++)
      for (let s = d; s < limit; s++) if (!known[t.at(s, d)]) ((first[d] = s), (deep = d), (up = Math.max(up, s)));
    if (deep < 0) return;
    deep = Math.min(most - 1, deep + Math.round(w * 0.012));
    const again = () => {
      for (let d = 0; d <= deep; d++) {
        first[d] = d;
        for (let s = d; s < limit; s++) if (!known[t.at(s, d)]) first[d] = s;
      }
    };
    again();
    const reach = Math.round(w * 0.05);
    let best = { q: Infinity, off: 0, g: [1, 1, 1] };
    const test = (off: number) => {
      const A = [0, 0, 0],
        B = [0, 0, 0],
        list: number[][] = [];
      let all = 0;
      for (let d = 0; d <= deep; d += step)
        for (let s = first[d] + 2; s < first[d] + ring; s += step) {
          all++;
          if (s >= o.n || s + off < 0) continue;
          const i = t.at(s + off, d),
            j = o.at(s, d);
          if (!known[i] || !known[j]) continue;
          list.push([i, j]);
          for (let c = 0; c < 3; c++) ((A[c] += p.d[i * 4 + c]), (B[c] += p.d[j * 4 + c]));
        }
      if (list.length < all * 0.45) return;
      const g = A.map((v, c) => clamp(v / Math.max(1, B[c]), 0.7, 1.45)),
        q = list.reduce((e, [i, j]) => e + differ(i, j, g), 0) / list.length + (Math.abs(off) / w) * 180;
      if (q < best.q) best = { q, off, g };
    };
    for (let off = -reach; off <= reach; off += 3) test(off);
    const about = best.off;
    for (let e = -3; e <= 3; e++) test(about + e);
    /* the long side is moved along by a little, so that its pattern continues the one in the corner; the middle stays */
    const half = Math.round(h * 0.5),
      top = Math.min(up + ring, Math.round(h * 0.4));
    /* ... but never so much that it looks stretched */
    best.off = Math.round(clamp(best.off, -(half - top) * 0.09, (half - top) * 0.09));
    if (best.off) {
      const fade = 2;
      /* up to a line of the border, where the change can't be seen: there the colour stays the same all along */
      let calm = Infinity,
        line0 = deep;
      for (let d = Math.max(3, deep - Math.round(w * 0.03)); d < Math.min(most - 3, deep + Math.round(w * 0.03)); d++) {
        const v = [0, 0];
        let n = 0;
        for (let s = Math.max(first[Math.min(d, deep)], d); s < half; s += 2) {
          const i = t.at(s, d);
          if (!known[i]) continue;
          const l = p.d[i * 4] * 0.3 + p.d[i * 4 + 1] * 0.59 + p.d[i * 4 + 2] * 0.11;
          n++;
          v[0] += l;
          v[1] += l * l;
        }
        const q = n ? v[1] / n - (v[0] / n) ** 2 : Infinity;
        if (q < calm) ((calm = q), (line0 = d));
      }
      for (let d = 0; d < Math.min(most, line0 + fade); d++) {
        const line: number[][] = [],
          e = clamp((line0 + fade - d) / fade, 0, 1);
        for (let s = 0; s < half; s++) {
          const f = clamp((half - s) / (half - top), 0, 1),
            x = clamp(s + best.off * e * f * f * (3 - 2 * f), 0, h - 2),
            k = Math.floor(x),
            [i, j] = [t.at(k, d), t.at(k + 1, d)],
            r = x - k;
          line.push([
            known[i] && known[j] ? 1 : 0,
            vague[i] * (1 - r) + vague[j] * r,
            ...[0, 1, 2].map((c) => p.d[i * 4 + c] * (1 - r) + p.d[j * 4 + c] * r),
          ]);
        }
        line.forEach((v, s) => {
          const i = t.at(s, d);
          if (s < d) return;
          known[i] = v[0];
          vague[i] = v[1];
          for (let c = 0; c < 3; c++) p.d[i * 4 + c] = v[2 + c];
        });
      }
    }
    again();
    const soft = 3,
      cut = seam(deep + 1, Math.round(ring * 0.9), (d, k) => {
        const s = first[d] + k + soft,
          i = t.at(s, d);
        if (s >= o.n) return 900;
        const j = o.at(s, d);
        return known[i] && known[j] ? differ(i, j, best.g) + k * 0.12 : 900;
      });
    for (let d = 0; d <= deep; d++) {
      const last = first[d] + cut[d] + soft;
      for (let s = d; s <= last + soft; s++) {
        const i = t.at(s, d),
          j = s < o.n ? o.at(s, d) : -1;
        if (j < 0 || !known[j]) continue;
        const f = known[i] ? clamp((last + soft + 1 - s) / (2 * soft), 0, 1) : 1,
          /* the light of the end at the corner, the light of the long side at the join */
          m = clamp((s - d) / Math.max(1, last - d), 0, 1);
        for (let c = 0; c < 3; c++)
          p.d[i * 4 + c] = p.d[i * 4 + c] * (1 - f) + clamp(p.d[j * 4 + c] * (1 + (best.g[c] - 1) * m), 0, 255) * f;
        if (f > 0.5) vague[i] = vague[j];
        known[i] = 1;
      }
    }
  };

  /** lays one border over another; the join runs along the lines of the border, where both look alike */
  const lay = (t: Arm, n: number, o: Arm["at"], shift: number, like?: { dd: number; cut: number }) => {
    const from = new Int32Array(n);
    for (let s = 0; s < n; s++) for (let d = 0; d < Math.min(most, s + 1); d++) if (!known[t.at(s, d)]) from[s] = d;
    const low = Math.round(w * 0.14),
      cost = (s: number, d: number, dd: number) => {
        if (d > s) return 0;
        if (d <= from[s]) return 900;
        const i = t.at(s, d),
          j = o(s, Math.max(0, d + dd));
        return known[j] ? differ(i, j) : 900;
      };
    /* one straight cut, along the line of the border that hides it best */
    let best = { q: Infinity, dd: 0, cut: 0 };
    for (let dd = like?.dd ?? -shift; dd <= (like?.dd ?? shift); dd += Math.max(1, Math.round(shift / 6)))
      for (let d = like?.cut ?? low; d < (like ? like.cut + 1 : w * 0.215); d++) {
        let q = (d / w) * 150,
          k = 0;
        let e = 0;
        for (let s = d; s < n; s += 2) ((e += cost(s, d, dd)), k++);
        q += e / Math.max(1, k) + Math.abs(dd) * 0.5;
        if (q < best.q) best = { q, dd, cut: d };
      }
    /* both pieces get the same light and the same contrast */
    const A = [0, 0, 0],
      AA = [0, 0, 0],
      B = [0, 0, 0],
      BB = [0, 0, 0];
    let both = 0;
    for (let s = 0; s < n; s += 2)
      for (let d = from[s] + 1; d <= Math.min(s, best.cut + 6); d += 2) {
        const i = t.at(s, d),
          j = o(s, Math.max(0, d + best.dd));
        if (!known[i] || !known[j]) continue;
        both++;
        for (let c = 0; c < 3; c++) {
          const [x, y] = [p.d[i * 4 + c], p.d[j * 4 + c]];
          ((A[c] += x), (AA[c] += x * x), (B[c] += y), (BB[c] += y * y));
        }
      }
    const wide = (x: number, xx: number) => Math.sqrt(Math.max(1, xx / both - (x / both) ** 2)),
      tone = [0, 1, 2].map((c) =>
        both > 200 ? [clamp(wide(A[c], AA[c]) / wide(B[c], BB[c]), 0.9, 1.1), A[c] / both, B[c] / both] : [1, 0, 0],
      ),
      lit = (v: number, c: number) => clamp((v - tone[c][2]) * tone[c][0] + tone[c][1], 0, 255);
    const put: number[][] = [];
    for (let s = 0; s < n; s++)
      for (let d = 0; d <= Math.min(s, best.cut + 2); d++) {
        const j = o(s, Math.max(0, d + best.dd)),
          i = t.at(s, d);
        if (!known[j]) continue;
        const f = known[i] ? clamp((best.cut + 3 - d) / 5, 0, 1) : 1;
        put.push([i, f, vague[j], lit(p.d[j * 4], 0), lit(p.d[j * 4 + 1], 1), lit(p.d[j * 4 + 2], 2)]);
      }
    for (const [i, f, v, ...c] of put) {
      for (let k = 0; k < 3; k++) p.d[i * 4 + k] = p.d[i * 4 + k] * (1 - f) + c[k] * f;
      if (f > 0.5) vague[i] = v;
      known[i] = 1;
    }
    return best;
  };

  /** a hair along the diagonal of a corner may still be open */
  const rest = () => {
    for (const right of [false, true])
      for (const far of [false, true]) {
        const [t, o] = [ends(far, right), sides(far, right)];
        for (let s = 0; s < most; s++)
          for (let d = 0; d < most; d++) {
            const i = t.at(s, d),
              list = [
                /* the other corners show the same */
                ends(far, !right).at(s, d),
                ends(!far, right).at(s, d),
                ends(!far, !right).at(s, d),
                sides(far, !right).at(s, d),
                sides(!far, right).at(s, d),
                sides(!far, !right).at(s, d),
                o.at(s, d),
                t.at(s + 3, d),
                t.at(s, d + 3),
                t.at(s + 6, d),
                t.at(s, d + 6),
              ];
            if (known[i] || Math.abs(s - d) > w * 0.05) continue;
            const j = list.find((k) => known[k]);
            if (j === undefined) continue;
            for (let c = 0; c < 3; c++) p.d[i * 4 + c] = p.d[j * 4 + c];
            known[i] = 1;
            vague[i] = vague[j];
          }
      }
  };

  /* a hair along an edge that the photo doesn't show gets what is next to it */
  const hair = new Map<number, number>();
  for (const t of [ends(false, false), sides(false, false), sides(false, true)])
    for (let s = 0; s < t.n; s++) {
      let d = 0;
      while (d < w * 0.022 && !known[t.at(s, d)]) d++;
      if (!d || d >= w * 0.022 || s < d + 3 || t.n - 1 - s < d + 3) continue;
      hair.set(t.at(0, 1), Math.max(hair.get(t.at(0, 1)) ?? 0, d + 2));
      for (let k = 0; k < d + 2; k++) {
        const i = t.at(s, k),
          /* never a second line at the edge: with a plain stripe there, only the stripe goes on */
          j = t.at(s, whole ? d + 2 + (k % 2) : 2 * d + 4 - k);
        for (let c = 0; c < 3; c++) p.d[i * 4 + c] = p.d[j * 4 + c];
        known[i] = 1;
        vague[i] = vague[j];
      }
    }
  /**
   * The photo shows the outer edge of the rug only in places. The clearest straight piece of it goes round the whole rug, up to a place
   * where the border is calm, so that the edge is the same on all sides.
   */
  const hem = () => {
    const all = [near, L, R, ends(true, false)],
      light = (i: number) => (p.d[i * 4] + p.d[i * 4 + 1] + p.d[i * 4 + 2]) / 3;
    let deep = 0,
      calm = Infinity;
    for (let d = Math.round(w * 0.03); d < w * 0.075; d++) {
      let q = 0;
      for (const t of all) {
        let m = 0,
          mm = 0,
          n = 0;
        for (let s = Math.round(w * 0.15); s < t.n - w * 0.15; s += 3) {
          const v = light(t.at(s, d));
          ((m += v), (mm += v * v), n++);
        }
        q += Math.sqrt(Math.max(0, mm / n - (m / n) ** 2));
      }
      if (q < calm) ((calm = q), (deep = d));
    }
    /* the piece: sharp, and with lines that run straight */
    const len = Math.round(w * 0.3);
    let best = { q: Infinity, t: L, s: 0 };
    for (const t of [L, R])
      for (let s0 = Math.round(w * 0.12); s0 + len < t.n - w * 0.12; s0 += Math.round(w * 0.02)) {
        let soft = 0,
          n = 0,
          bent = 0;
        const parts = [0, 1, 2, 3].map(() => new Float32Array(deep));
        for (let s = s0; s < s0 + len; s += 2)
          for (let d = 0; d < deep; d++) {
            const i = t.at(s, d);
            soft += known[i] ? vague[i] : 5;
            n++;
            parts[Math.floor(((s - s0) / len) * 4)][d] += light(i) / (len / 8);
          }
        for (const o of parts)
          for (let d = 0; d < deep; d++) bent += Math.abs(o[d] - (parts[0][d] + parts[1][d] + parts[2][d] + parts[3][d]) / 4);
        const q = (soft / n) * 40 + bent / deep / 4;
        if (q < best.q) best = { q, t, s: s0 };
      }
    const skip = hair.get(best.t.at(0, 1)) ?? 0,
      strip = new Float32Array(len * deep * 3),
      blurry = new Float32Array(len * deep);
    for (let s = 0; s < len; s++)
      for (let d = 0; d < deep; d++) {
        const i = best.t.at(best.s + s, Math.min(deep, Math.round(skip + (d * (deep - skip)) / deep)));
        blurry[s * deep + d] = vague[i];
        for (let c = 0; c < 3; c++) strip[(s * deep + d) * 3 + c] = p.d[i * 4 + c];
      }
    /* the same light as the border next to it */
    const g = [0, 1, 2].map((c) => {
      let a = 0,
        b = 0,
        n = 0,
        m = 0;
      for (const t of all)
        for (let s = Math.round(w * 0.15); s < t.n - w * 0.15; s += 2)
          for (let d = deep - 4; d < deep + 5; d++) ((a += p.d[t.at(s, d) * 4 + c]), n++);
      for (let s = 0; s < len; s++) for (let d = deep - 4; d < deep + 5; d++) ((b += p.d[best.t.at(best.s + s, d) * 4 + c]), m++);
      return clamp((a / n + 2) / (b / m + 2), 0.75, 1.7);
    });
    for (const t of all)
      for (let s = 0; s < t.n; s++) {
        const u = Math.min(s, t.n - 1 - s),
          x = u % (2 * len),
          k = x < len ? x : 2 * len - 1 - x;
        for (let d = 0; d < deep && d <= u; d++) {
          const i = t.at(s, d),
            f = clamp((deep - d) / 4, 0, 1);
          for (let c = 0; c < 3; c++)
            p.d[i * 4 + c] = p.d[i * 4 + c] * (1 - f) + clamp(strip[(k * deep + d) * 3 + c] * g[c], 0, 255) * f;
          if (f > 0.5) vague[i] = blurry[k * deep + d];
          known[i] = 1;
        }
      }
  };

  const near = ends(false, false),
    [L, R] = [sides(false, false), sides(false, true)];
  if (whole) {
    fill(near, Math.round(w * 0.25), Math.round(w * 0.75), [near]);
    fill(near, 0, w >> 1, [near, L, R]);
    fill(near, w >> 1, w, [near, L, R]);
    corner(L, near);
    corner(R, ends(false, true));
    rest();
    return true;
  }
  /* a long side that is mostly outside the photo gets the border of the other one */
  const cut = Math.round(w * 0.02);
  if (shown[1] < shown[0] * 0.6) lay(R, h, L.at, cut);
  else if (shown[0] < shown[1] * 0.6) lay(L, h, R.at, cut);
  /* the near end isn't completely in the photo: the long sides show the same border */
  const holes = [L, R].map((t) => {
      let n = 0;
      for (let s = 0; s < h * 0.5; s += 3)
        for (let d = 0; d < Math.min(s + 1, w * 0.2); d += 3) n += known[t.at(s, d)] ? vague[t.at(s, d)] : 2;
      return n;
    }),
    right = holes[1] < holes[0],
    best = right ? R : L;
  const before = { d: p.d.slice(), known: known.slice(), vague: vague.slice() };
  if (!fill(best, 0, Math.round(h * 0.5), [best, right ? L : R])) return false;
  /* the middle of the end falls on a place where the border is the same to the left and to the right */
  let turn = { q: Infinity, s: w / 2 };
  for (let m = Math.round(w * 0.43); m <= w * 0.57; m++) {
    let e = 0,
      n = 0;
    for (let k = 2; k < w * 0.12; k += step)
      for (let d = 0; d < w * 0.2; d += step) {
        const [i, j] = [best.at(m - k, d), best.at(m + k, d)];
        if (m - k < d || !known[i] || !known[j]) continue;
        e += differ(i, j);
        n++;
      }
    const q = n > 40 ? e / n + (Math.abs(m - w / 2) / w) * 60 : Infinity;
    if (q < turn.q) turn = { q, s: m };
  }
  const half = Math.ceil(w / 2),
    knee = Math.round(w * 0.26),
    long = (s: number) => (s < knee ? s : knee + ((s - knee) * (turn.s - knee)) / (half - knee)),
    as: Arm["at"] = (s, d) => best.at(clamp(Math.round(long(s < half ? s : w - 1 - s)), 0, h - 1), d);
  const one = lay(ends(false, right), half, as, Math.round(w * 0.02));
  /* a medallion that reaches into the border: here the sides say nothing about the end */
  if (one.q > 155) {
    p.d.set(before.d);
    known.set(before.known);
    vague.set(before.vague);
    return false;
  }
  lay(ends(false, !right), half, as, Math.round(w * 0.02), one);
  corner(right ? L : R, ends(false, !right));
  /* the far end is like the near one */
  const two = lay(ends(true, false), half, end(false, false), Math.round(w * 0.02));
  lay(ends(true, true), half, end(false, true), Math.round(w * 0.02), two);
  corner(sides(true, false), ends(true, false));
  corner(sides(true, true), ends(true, true));
  rest();
  hem();
  return true;
}

/**
 * Lays the lines of the border at the same distance from the edge on every side, and straight: each piece of the border is compared
 * with the mean of the side that shows it best.
 */
export function alignBorder(p: Pic, known: Uint8Array, vague: Float32Array, whole: boolean): void {
  const { w, h } = p,
    arms: Arm[] = [
      { n: w, at: (s, d) => (h - 1 - d) * w + s },
      { n: h, at: (s, d) => (h - 1 - s) * w + d },
      { n: h, at: (s, d) => (h - 1 - s) * w + w - 1 - d },
    ],
    gap = w * 0.03,
    K = 9,
    deep = Math.round(gap * (K + 2.5)),
    half = Math.round(gap * 1.15);
  type Line = (number[] | null)[];
  const mean = (t: Arm, a: number, b: number): Line =>
    Array.from({ length: deep }, (_, d) => {
      const m = [0, 0, 0];
      let n = 0,
        all = 0;
      for (let s = Math.max(0, Math.round(a)); s < Math.min(t.n, b); s += 2) {
        all++;
        if (s < d || t.n - 1 - s < d) continue;
        const i = t.at(s, d);
        if (!known[i]) continue;
        n++;
        for (let c = 0; c < 3; c++) m[c] += p.d[i * 4 + c];
      }
      return n > all * 0.7 ? m.map((v) => v / n) : null;
    });
  const seen = (t: Arm) => {
      let v = 0;
      for (let s = Math.round(t.n * 0.25); s < t.n * 0.75; s += 3)
        for (let d = 0; d < w * 0.2; d += 3) v += known[t.at(s, d)] ? 1.2 - vague[t.at(s, d)] : -2;
      return v / t.n;
    },
    lead = whole ? arms[0] : arms.reduce((a, b) => (seen(b) > seen(a) ? b : a)),
    ref = mean(lead, lead.n * 0.2, lead.n * 0.8);
  /** how far the line at distance c lies off the one of the reference */
  const off = (line: Line, c: number, reach: number): [number, number] => {
    const score: number[] = [];
    for (let e = -reach; e <= reach; e++) {
      let n = 0,
        a = 0,
        b = 0,
        aa = 0,
        bb = 0,
        ab = 0;
      for (let d = Math.round(c) - half; d <= c + half; d++) {
        const x = ref[d],
          y = line[d + e];
        if (!x || !y) continue;
        for (let k = 0; k < 3; k++)
          (n++, (a += x[k]), (b += y[k]), (aa += x[k] * x[k]), (bb += y[k] * y[k]), (ab += x[k] * y[k]));
      }
      score.push(
        n < half * 3
          ? -1
          : (ab - (a * b) / n) / Math.sqrt(Math.max(1, (aa - (a * a) / n) * (bb - (b * b) / n))) - 0.1 * Math.abs(e / reach),
      );
    }
    const top = score.indexOf(Math.max(...score)),
      q = score[top];
    return q < 0.5 || top === 0 || top === score.length - 1 ? [0, 0] : [top - reach, (q - 0.45) ** 1.5];
  };
  for (const t of arms) {
    const n = Math.round((t.n / w) * 16),
      size = t.n / n;
    for (const reach of [Math.round(w * 0.03), Math.round(w * 0.014), Math.round(w * 0.01)]) {
      const first = reach > w * 0.02,
        found = new Float32Array(n * K),
        sure = new Float32Array(n * K),
        all = first ? mean(t, t.n * 0.15, t.n * 0.85) : null;
      if (first && t === lead) continue;
      for (let k = 0; k < n; k++) {
        const line = all ?? mean(t, (k - 0.35) * size, (k + 1.35) * size);
        for (let m = 0; m < K; m++) [found[k * K + m], sure[k * K + m]] = off(line, gap * (m + 0.5), reach);
      }
      const move = new Float32Array(n * K);
      for (let k = 0; k < n; k++) {
        for (let m = 0; m < K; m++) {
          const v = [0, 0, 0, 0.01];
          for (let i = 0; i < n; i++)
            for (let j = Math.max(0, m - 2); j < Math.min(K, m + 3); j++) {
              const q = sure[i * K + j] * Math.exp(-((j - m) ** 2) / 0.9),
                a = q * Math.exp(-((i - k) ** 2) / 3),
                b = q * Math.exp(-((i - k) ** 2) / 60) * 0.1;
              v[0] += a * found[i * K + j];
              v[1] += a;
              v[2] += b * found[i * K + j];
              v[3] += b;
            }
          move[k * K + m] = (v[0] + v[2]) / (v[1] + v[3]);
        }
        for (let m = K - 2; m >= 0; m--)
          move[k * K + m] = clamp(move[k * K + m], move[k * K + m + 1] - gap * 0.16, move[k * K + m + 1] + gap * 0.16);
      }
      const at = (k: number, m: number) =>
        m >= K ? move[k * K + K - 1] * Math.max(0, 1 - (m - K + 1) / 2.5) : move[k * K + Math.max(0, m)];
      const row = new Float32Array(deep * 5);
      for (let s = 0; s < t.n; s++) {
        const x = clamp(s / size - 0.5, 0, n - 1.001),
          k = Math.floor(x),
          f = x - k,
          /* through the corners as well, so that no line of the border breaks there */
          stop = deep;
        for (let d = 0; d < stop; d++) {
          const y = Math.max(-0.5, d / gap - 0.5),
            m = Math.floor(y),
            g = y - m,
            e = (at(k, m) * (1 - g) + at(k, m + 1) * g) * (1 - f) + (at(k + 1, m) * (1 - g) + at(k + 1, m + 1) * g) * f,
            z = Math.max(0, d + e),
            a = Math.floor(z),
            r = z - a,
            i = t.at(s, a),
            j = t.at(s, a + 1);
          row[d * 5] = d + e > -1 && known[i] && (r < 0.01 || known[j]) ? 1 : 0;
          row[d * 5 + 1] = vague[i] * (1 - r) + vague[j] * r;
          for (let c = 0; c < 3; c++) row[d * 5 + 2 + c] = p.d[i * 4 + c] * (1 - r) + p.d[j * 4 + c] * r;
        }
        for (let d = 0; d < stop; d++) {
          const i = t.at(s, d);
          known[i] = row[d * 5];
          vague[i] = row[d * 5 + 1];
          for (let c = 0; c < 3; c++) p.d[i * 4 + c] = row[d * 5 + 2 + c];
        }
      }
    }
  }
}

/**
 * The middle of the long sides is far from the camera and soft in the photo. The same pattern of the border is there once more, sharp,
 * near the camera: every soft piece looks for its sharp twin and takes over the fine lines from it. Colours and shapes stay its own.
 */
export function sharpTwins(p: Pic, vague: Float32Array, ends: boolean): void {
  const { w, h } = p,
    arms: Arm[] = [
      { n: w, at: (s, d) => (h - 1 - d) * w + s },
      { n: h, at: (s, d) => (h - 1 - s) * w + d },
      { n: h, at: (s, d) => (h - 1 - s) * w + w - 1 - d },
    ],
    N = w * h,
    r = Math.max(1, w * 0.0056),
    /* what stays the same however soft the photo is */
    soft = [0, 1, 2].map((c) => {
      const v = new Float32Array(N);
      for (let i = 0; i < N; i++) v[i] = p.d[i * 4 + c];
      return blur(v, w, h, r);
    }),
    size = Math.round(w * 0.085),
    hop = Math.round(size / 2),
    st = Math.max(2, Math.round(w / 240)),
    most = Math.round(w * 0.215),
    sum = new Float32Array(N * 3),
    weight = new Float32Array(N),
    grid: number[][] = [];
  for (let a = 0; a < size; a += st) for (let b = 0; b < size; b += st) grid.push([a, b]);
  const G = grid.length;
  const far: Arm = { n: w, at: (s, d) => d * w + s };
  for (const t of ends ? [...arms, far] : arms.slice(1))
    for (let s0 = Math.round(w * 0.1); s0 + size < t.n - w * 0.1; s0 += hop)
      for (let d0 = 0; d0 + size <= most; d0 += hop) {
        if (vague[t.at(s0 + hop, d0 + hop)] < 0.25) continue;
        const me = new Float32Array(G * 3),
          m = [0, 0, 0];
        for (let k = 0; k < G; k++) {
          const i = t.at(s0 + grid[k][0], d0 + grid[k][1]);
          for (let c = 0; c < 3; c++) m[c] += (me[k * 3 + c] = soft[c][i]) / G;
        }
        let mm = 0;
        for (let k = 0; k < G * 3; k++) mm += (me[k] -= m[k % 3]) ** 2;
        /* a plain piece has no lines to take over */
        if (mm / G < 60) continue;
        let best = { q: 0, o: t, sign: 1, to: 0, dd: 0 };
        const test = (o: Arm, sign: number, to: number, dd: number, z: number) => {
          const S = (a: number) => (sign > 0 ? to + a : to + size - 1 - a);
          if (to < 0 || to + size >= o.n || d0 + dd < 0) return;
          const mid = o.at(S(hop), d0 + dd + hop);
          if (vague[mid] > 0.12 || vague[o.at(S(0), d0 + dd + hop)] > 0.2 || vague[o.at(S(size - 1), d0 + dd + hop)] > 0.2)
            return;
          let ab = 0,
            bb = 0,
            n = 0;
          const u = [0, 0, 0];
          for (let k = 0; k < G; k += z) {
            const i = o.at(S(grid[k][0]), d0 + dd + grid[k][1]);
            n++;
            for (let c = 0; c < 3; c++) {
              const v = soft[c][i];
              ab += me[k * 3 + c] * v;
              bb += v * v;
              u[c] += v;
            }
          }
          bb -= (u[0] ** 2 + u[1] ** 2 + u[2] ** 2) / n;
          const q = (ab * z) / Math.sqrt(Math.max(1, mm * bb * z));
          if (q > best.q) best = { q, o, sign, to, dd };
        };
        for (const o of arms)
          for (const sign of [1, -1]) for (let to = 0; to < Math.min(o.n, w); to += 3) test(o, sign, to, 0, 3);
        if (best.q < 0.6) continue;
        const b = { ...best };
        best.q = 0;
        for (let e = -4; e <= 4; e++) for (let f = -4; f <= 4; f++) test(b.o, b.sign, b.to + e, f, 1);
        const { q, o, sign, to, dd } = best;
        /* only a real twin: anything less would change the design */
        if (q < 0.86) continue;
        const good = (q - 0.8) ** 2 * 6;
        for (let a = 0; a < size; a++)
          for (let d = 0; d < size && d0 + d < w / 2; d++) {
            const i = t.at(s0 + a, d0 + d),
              j = o.at(sign > 0 ? to + a : to + size - 1 - a, d0 + dd + d),
              f = good * Math.min(a + 1, size - a) * Math.min(d + 1 + (d0 ? 0 : hop), size - d);
            weight[i] += f;
            for (let c = 0; c < 3; c++) sum[i * 3 + c] += f * (p.d[j * 4 + c] - soft[c][j]);
          }
      }
  const full = (size / 2) ** 2 * 0.02;
  for (let i = 0; i < N; i++) {
    if (!weight[i]) continue;
    const f = clamp((vague[i] - 0.1) * 2.5, 0, 1) * clamp(weight[i] / full, 0, 1);
    for (let c = 0; c < 3; c++) {
      const x = p.d[i * 4 + c];
      p.d[i * 4 + c] = x + (soft[c][i] + (sum[i * 3 + c] / weight[i]) * 1.1 - x) * f;
    }
    vague[i] *= 1 - f * 0.8;
  }
}

/** the cheapest way through n rows of m places, one step to the side at most from row to row */
function seam(n: number, m: number, cost: (row: number, k: number) => number): Int32Array {
  const back = new Int8Array(n * m),
    way = new Int32Array(n);
  let v = new Float32Array(m);
  for (let r = 0; r < n; r++) {
    const o = new Float32Array(m);
    for (let k = 0; k < m; k++) {
      let b = 0;
      if (r) {
        if (k && v[k - 1] + 2 < v[k]) b = -1;
        if (k < m - 1 && v[k + 1] + 2 < v[k + b] + (b ? 2 : 0)) b = 1;
        back[r * m + k] = b;
      }
      o[k] = cost(r, k) + (r ? v[k + b] + (b ? 2 : 0) : 0);
    }
    v = o;
  }
  let k = v.indexOf(v.reduce((a, b) => Math.min(a, b)));
  for (let r = n - 1; r >= 0; r--) ((way[r] = k), (k += back[r * m + k]));
  return way;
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
  const parts: number[][] = [];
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
    if (n > 5) parts.push(box);
    if (bw > w * 0.05 && bw < w * 0.24 && bh > h * 0.007 && bh < h * 0.16 && n > bw * bh * 0.55 && n > most)
      ((most = n), (best = box));
  }
  if (!best) return null;
  /* a line of writing cuts the sheet into pieces: they belong together */
  for (let k = 0; k < 3; k++)
    for (const b of parts) {
      const wide = Math.max(best[2], b[2]) - Math.min(best[0], b[0]),
        gap = Math.max(best[1], b[1]) - Math.min(best[3], b[3]);
      if (gap < h * 0.014 && wide < w * 0.2 && wide < (best[2] - best[0]) * 1.35)
        best = [Math.min(best[0], b[0]), Math.min(best[1], b[1]), Math.max(best[2], b[2]), Math.max(best[3], b[3])];
    }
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

/** brings back some of the detail that the photo lost at the far end; sharp places stay as they are */
export function crisp(p: Pic, amount: Float32Array, vague: Float32Array): void {
  const { w, h } = p,
    l = new Float32Array(w * h);
  for (let i = 0; i < l.length; i++) l[i] = p.d[i * 4] * 0.3 + p.d[i * 4 + 1] * 0.59 + p.d[i * 4 + 2] * 0.11;
  const b = blur(l, w, h, Math.max(1, w * 0.0022)),
    b2 = blur(l, w, h, Math.max(2, w * 0.005)),
    /* no hard edges between sharpened and other places */
    much = blur(vague, w, h, w * 0.01);
  for (let i = 0; i < l.length; i++) {
    const v = clamp((l[i] - b[i]) * amount[i] + (l[i] - b2[i]) * 0.75 * much[i], -46, 46);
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
