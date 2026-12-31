/* flying carpet entrance: the carpet comes in at the top right, glides down in one long curve and lands as the logo.
   The path (KX, KY) and the size (KW) are measured from the video of the wanted movement, one value every 0.25 s,
   as parts of the window's width and height. */
(function () {
  var W = window,
    D = document,
    H = D.documentElement,
    box = D.getElementById("intro"),
    dst = D.getElementById("navlogo"),
    im = D.getElementById("introimg"),
    sky = D.getElementById("introsky");
  if (!box || !dst || !im || !sky) return;
  if (!H.classList.contains("flyin")) {
    box.remove();
    return;
  }
  var home = location.pathname === "/" && !/[?&]preview=/.test(location.search);
  W.TRG_WAIT = home;
  D.addEventListener(
    "pointerdown",
    function (e) {
      if (W.TRG_WAIT && !box.contains(e.target)) done();
    },
    true,
  );
  function done() {
    W.TRG_WAIT = false;
    if (W.TRG_GO) W.TRG_GO();
  }
  var STEP = 0.25,
    KX = [
      0.9317, 0.9252, 0.9072, 0.8791, 0.8421, 0.7976, 0.7467, 0.6909, 0.6314, 0.5695, 0.5066, 0.4438, 0.3826, 0.3241, 0.2692,
      0.2187, 0.1734, 0.1341, 0.1017, 0.0779, 0.0684,
    ],
    KY = [
      0.2051, 0.251, 0.2952, 0.3365, 0.374, 0.4066, 0.4331, 0.4525, 0.4646, 0.469, 0.4656, 0.4547, 0.4365, 0.4116, 0.3797, 0.3407,
      0.2944, 0.2406, 0.1792, 0.1169, 0.0861,
    ],
    KW = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0.97, 0.86, 0.63, 0.33, 0.1, 0],
    N = KX.length - 1,
    END = STEP * N,
    ASP = 1.5,
    T = 0,
    T0 = 0,
    last = 0,
    run = 0,
    over = 0,
    top = -9,
    born = performance.now();
  function cl(v, a, b) {
    return v < a ? a : v > b ? b : v;
  }
  function ss(a, b, v) {
    v = cl((v - a) / (b - a), 0, 1);
    return v * v * (3 - 2 * v);
  }
  /* a smooth curve through the values; it stands still at the end */
  function at(k, t) {
    var u = cl(t / STEP, 0, N),
      i = Math.min(N - 1, Math.floor(u)),
      f = u - i,
      a = k[i],
      b = k[i + 1],
      m = i ? (b - k[i - 1]) / 2 : b - a,
      n = i < N - 1 ? (k[i + 2] - a) / 2 : 0,
      g = f * f,
      h = g * f;
    return (2 * h - 3 * g + 1) * a + (h - 2 * g + f) * m + (3 * g - 2 * h) * b + (h - g) * n;
  }
  function draw(t) {
    var vw = H.clientWidth,
      vh = W.innerHeight,
      r = dst.getBoundingClientRect(),
      gw = Math.min(r.width, r.height * ASP),
      gx = r.left + r.width / 2,
      gy = r.top + r.height / 2,
      /* phones: a little larger than in the video, or it would be tiny */
      w = Math.max(vw * 0.1537, Math.min(170, vw * 0.4)),
      x0 = Math.min(KX[0] * vw, vw - w * 0.46),
      x = gx + ((at(KX, t) - KX[N]) / (KX[0] - KX[N])) * (x0 - gx),
      y = at(KY, t) * vh + (gy - KY[N] * vh) * ss(3, END, t),
      s = (gw + (w - gw) * at(KW, t)) / w,
      k = Math.max(0, Math.floor(D.getElementById("hdr").getBoundingClientRect().bottom) - 1);
    if (k !== top) {
      top = k;
      sky.style.top = k + "px";
    }
    im.style.width = w + "px";
    im.style.transform = "translate3d(" + (x - w / 2) + "px," + (y - w / ASP / 2) + "px,0) scale(" + s + ")";
    im.style.opacity = ss(0, 0.2, t);
    sky.style.opacity = 1 - ss(4.35, END, t);
    box.style.pointerEvents = t > 4.6 ? "none" : "auto";
  }
  function finish() {
    if (over) return;
    over = 1;
    dst.classList.add("here");
    H.classList.add("introland");
    box.style.transition = "opacity .22s linear";
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        box.style.opacity = "0";
        setTimeout(function () {
          H.classList.remove("flyin");
          box.remove();
          setTimeout(done, 30);
          W.addEventListener(
            "hashchange",
            function () {
              H.classList.remove("introland");
            },
            { once: true },
          );
        }, 260);
      });
    });
    W.removeEventListener("keydown", esc);
  }
  function esc(e) {
    if (e.key === "Escape") finish();
  }
  function tick(now) {
    if (over) return;
    if (!T0) T0 = now;
    T += last ? Math.min((now - last) / 1000, 0.09) : 0;
    last = now;
    if (now - T0 > 9000 || T > END) T = END;
    draw(T);
    if (T >= END) return finish();
    requestAnimationFrame(tick);
  }
  function begin() {
    if (run || over) return;
    run = 1;
    im.style.display = "block";
    W.TRG_INTRO = { at: draw, end: END };
    requestAnimationFrame(tick);
  }
  function wait() {
    if (over || run) return;
    var t = performance.now() - born;
    if (im.complete && im.naturalWidth && (home || H.classList.contains("ready") || t > 2500))
      return setTimeout(begin, home ? 0 : 120);
    if (t > 7000) return finish();
    setTimeout(wait, 16);
  }
  D.getElementById("introskip").onclick = finish;
  W.addEventListener("keydown", esc);
  im.onerror = finish;
  im.style.display = "none";
  wait();
})();
