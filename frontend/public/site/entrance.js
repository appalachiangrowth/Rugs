/* flying carpet entrance */
(function () {
  var W = window,
    D = document,
    H = D.documentElement,
    box = D.getElementById("intro"),
    dst = D.getElementById("navlogo"),
    im = D.getElementById("introimg"),
    cv = D.getElementById("introcv");
  if (!box || !dst || !im || !cv) return;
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
  var ASP = 1.5,
    END = 4.8,
    AT = new Image(),
    NR = 0,
    NV = 0,
    QF = 1,
    FC = 0,
    FS = 0,
    T0 = 0,
    HB = -9,
    T = 0,
    last = 0,
    run = 0,
    over = 0,
    gl = null,
    pr = null,
    ext = null,
    U = {},
    cnt = 0,
    sky = D.getElementById("introsky"),
    puffs = box.getElementsByClassName("ipf"),
    born = performance.now();
  var KT = [0, 0.54, 1.11, 1.63, 2.09, 2.51, 2.89, 3.28, 3.73, 4.24, END];
  var KX = [0.9, 0.805, 0.705, 0.605, 0.51, 0.42, 0.337, 0.262, 0.19, 0.09, 0];
  var KY = [0.05, 0.21, 0.4, 0.505, 0.475, 0.415, 0.425, 0.385, 0.28, 0.14, 0];
  var KQ = [1, 0.64, 0.39, 0.21, 0.095, 0.05, 0.11, 0.28, 0.52, 0.79, 1];
  var KA = [-26, -28, -33, -43, -62, -92, -129, -170, -216, -279, -360];
  AT.src = box.getAttribute("data-atlas");
  function cl(v, a, b) {
    return v < a ? a : v > b ? b : v;
  }
  function ss(a, b, v) {
    v = cl((v - a) / (b - a), 0, 1);
    return v * v * (3 - 2 * v);
  }
  function spline(t, y) {
    var n = t.length,
      h = [],
      a = [],
      b = [],
      c = [],
      d = [],
      m = [],
      i,
      w;
    for (i = 0; i < n - 1; i++) h[i] = t[i + 1] - t[i];
    b[0] = 2 * h[0];
    c[0] = h[0];
    d[0] = ((6 * (y[1] - y[0])) / h[0]) * 0.45;
    for (i = 1; i < n - 1; i++) {
      a[i] = h[i - 1];
      b[i] = 2 * (h[i - 1] + h[i]);
      c[i] = h[i];
      d[i] = 6 * ((y[i + 1] - y[i]) / h[i] - (y[i] - y[i - 1]) / h[i - 1]);
    }
    a[n - 1] = h[n - 2];
    b[n - 1] = 2 * h[n - 2];
    d[n - 1] = (-6 * (y[n - 1] - y[n - 2])) / h[n - 2];
    for (i = 1; i < n; i++) {
      w = a[i] / b[i - 1];
      b[i] -= w * c[i - 1];
      d[i] -= w * d[i - 1];
    }
    m[n - 1] = d[n - 1] / b[n - 1];
    for (i = n - 2; i >= 0; i--) m[i] = (d[i] - c[i] * m[i + 1]) / b[i];
    return function (x) {
      x = cl(x, t[0], t[n - 1]);
      var k = 0;
      while (k < n - 2 && x > t[k + 1]) k++;
      var hh = h[k],
        p = t[k + 1] - x,
        q = x - t[k],
        A = y[k] / hh - (m[k] * hh) / 6,
        B = y[k + 1] / hh - (m[k + 1] * hh) / 6;
      return [
        (m[k] * p * p * p) / (6 * hh) + (m[k + 1] * q * q * q) / (6 * hh) + A * p + B * q,
        (-m[k] * p * p) / (2 * hh) + (m[k + 1] * q * q) / (2 * hh) - A + B,
        (m[k] * p + m[k + 1] * q) / hh,
      ];
    };
  }
  function goal() {
    var r = dst.getBoundingClientRect(),
      w = Math.min(r.width, r.height * ASP);
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: w };
  }
  function from() {
    var i,
      r,
      l = [D.querySelector("#hdr button[data-go3d]"), D.getElementById("burger")];
    for (i = 0; i < 2; i++)
      if (l[i]) {
        r = l[i].getBoundingClientRect();
        if (r.width > 4 && r.left < H.clientWidth) return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      }
    return { x: H.clientWidth * 0.9, y: 40 };
  }
  function pose(t) {
    var vw = H.clientWidth,
      vh = W.innerHeight,
      g = goal(),
      w0 = Math.min(vw * 0.92, vh * 1.02, 1120),
      x,
      y,
      q,
      a,
      e,
      s,
      bob,
      b,
      p = vw < vh;
    b = from();
    KX[0] = b.x / vw;
    KY[0] = b.y / vh;
    KQ[0] = 0.92;
    KX[2] = p ? 0.68 : 0.705;
    KX[3] = p ? 0.57 : 0.605;
    KX[10] = g.x / vw;
    KY[10] = g.y / vh;
    KX[9] = KX[10] + (p ? 0.06 : 0.045);
    KY[9] = KY[10] + (p ? 0.05 : 0.075);
    x = spline(KT, KX)(t);
    y = spline(KT, KY)(t);
    q = spline(KT, KQ)(t);
    a = spline(KT, KA)(t);
    e = 1 - ss(3.95, END - 0.04, t);
    s = Math.pow(g.w / w0, q[0]);
    bob = Math.sin(t * 3.1) * 0.005 * e;
    return {
      vw: vw,
      vh: vh,
      w: w0,
      x: x[0] * vw,
      y: (y[0] + bob) * vh,
      s: s,
      yaw: (a[0] * Math.PI) / 180,
      roll: (Math.tanh(a[1] / 130) * 26 * e * Math.PI) / 180,
      pitch: ((Math.tanh(q[1] * 1.1) * 7 - Math.tanh(y[1] * 1.6) * 6) * e * Math.PI) / 180,
      rel: e,
      q: q[0],
    };
  }
  function setup() {
    var o = { alpha: true, premultipliedAlpha: true, antialias: true, depth: true, powerPreference: "high-performance" },
      vs,
      fs,
      raw,
      n,
      i,
      j,
      V,
      I,
      p,
      b,
      ib,
      tx,
      af;
    gl = cv.getContext("webgl2", o);
    if (!gl) return false;

    vs =
      "precision highp float;attribute vec3 p;attribute vec4 uv;attribute vec2 k;uniform vec4 R;uniform vec4 P;uniform vec4 A;uniform float tm;varying vec4 v;varying float kd;varying float sh;void main(){v=uv;kd=k.x;float bk=.5-.5*cos(A.z);float fx=k.y/255.;vec3 q=p*.1;if(k.x<2.5){q.y=mix(q.y,48.+(q.y-48.)*.42,bk);float f=sin(q.x*.008-q.z*.006-tm*7.);q.y+=fx*A.w*20.*f;if(k.x>.5)q.x+=fx*A.w*9.*sin(tm*8.+q.z*.012);}if(k.x>2.5){float d=0.,e=cos(d),g=sin(d);q.xz-=vec2(-125.,30.);q.xz=vec2(q.x*e+q.z*g,-q.x*g+q.z*e)+vec2(-125.,30.);}q.y-=60.*A.w;vec3 a=vec3(.695,0.,.719);float c=cos(A.x),s=sin(A.x);q=q*c+cross(a,q)*s+a*dot(a,q)*(1.-c);a=vec3(.719,0.,-.695);c=cos(A.y);s=sin(A.y);q=q*c+cross(a,q)*s+a*dot(a,q)*(1.-c);q.y+=60.*A.w;c=cos(A.z);s=sin(A.z);q=vec3(q.x*c+q.z*s,q.y,-q.x*s+q.z*c);float zc=q.z*.95605+q.y*.29321;vec2 o=vec2(q.x,q.y*.95605-q.z*.29321);float w=1.-zc/2950.;vec3 nq=k.x<1.5?vec3(.695,0.,.719):vec3(-.716,0.,.695);sh=k.x>2.5?fx:smoothstep(.06,.30,abs(nq.z*cos(A.z)-nq.x*sin(A.z)));gl_Position=vec4(R.xy*w+(o+vec2(-25.,-148.)*w)*P.x*R.zw,-zc/1500.*w,w);}";
    fs =
      "precision highp float;uniform sampler2D S;uniform sampler2D B;uniform float op;uniform float mx;uniform float mh;varying vec4 v;varying float kd;varying float sh;vec4 at(vec2 u){vec3 c=texture2D(B,vec2(u.x,u.y*.5)).rgb;return vec4(c,texture2D(B,vec2(u.x,u.y*.5+.5)).g);}void main(){vec4 f=texture2D(S,v.xy);vec3 c;float a=1.;if(kd<.5){vec4 b=at(v.zw);c=mix(b.rgb,f.rgb/max(f.a,.01),b.a*mx*smoothstep(.5,.95,f.a));if(gl_FrontFacing!=true)c=mix(vec3(dot(c,vec3(.33))),c,.75)*.5;}else if(kd<2.5){a=f.a*sh;c=f.rgb/max(a,.01);}else{c=mix(at(v.xy).rgb,at(v.zw).rgb,mh)*sh;}if(a<.3)discard;a*=op;gl_FragColor=vec4(c*a,a);}";
    function mk(t, s) {
      var h = gl.createShader(t);
      gl.shaderSource(h, s);
      gl.compileShader(h);
      if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h));
      return h;
    }
    pr = gl.createProgram();
    gl.attachShader(pr, mk(gl.VERTEX_SHADER, vs));
    gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error("link");
    gl.useProgram(pr);

    raw = atob(box.getAttribute("data-mesh"));
    NV = +box.getAttribute("data-n");
    NR = +box.getAttribute("data-i");
    if (raw.length !== NV * 16 + NR * 2) throw new Error("mesh");
    V = new Uint8Array(raw.length);
    for (i = 0; i < V.length; i++) V[i] = raw.charCodeAt(i);
    b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, V.subarray(0, NV * 16), gl.STATIC_DRAW);
    ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, V.slice(NV * 16), gl.STATIC_DRAW);
    cnt = NR;
    i = gl.getAttribLocation(pr, "p");
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 3, gl.SHORT, false, 6, 0);
    i = gl.getAttribLocation(pr, "uv");
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 4, gl.UNSIGNED_SHORT, true, 8, NV * 6);
    i = gl.getAttribLocation(pr, "k");
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 2, gl.UNSIGNED_BYTE, false, 2, NV * 14);
    af = gl.getExtension("EXT_texture_filter_anisotropic");
    [im, AT].forEach(function (g, n) {
      gl.activeTexture(gl.TEXTURE0 + n);
      tx = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tx);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, n === 0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, g);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (af) gl.texParameterf(gl.TEXTURE_2D, af.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    });
    gl.uniform1i(gl.getUniformLocation(pr, "S"), 0);
    gl.uniform1i(gl.getUniformLocation(pr, "B"), 1);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    ["R", "P", "A", "tm", "op", "mx", "mh"].forEach(function (k) {
      U[k] = gl.getUniformLocation(pr, k);
    });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
    return true;
  }
  function draw(o, op) {
    var dpr = Math.max(0.6, Math.min(W.devicePixelRatio || 1, o.vw < 800 ? 1.75 : 1.5) * QF),
      cw = Math.round(o.vw * dpr),
      ch = Math.round(o.vh * dpr);
    if (gl) {
      if (cv.width !== cw || cv.height !== ch) {
        cv.width = cw;
        cv.height = ch;
        gl.viewport(0, 0, cw, ch);
      }
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform4f(U.R, (o.x / o.vw) * 2 - 1, 1 - (o.y / o.vh) * 2, 2 / o.vw, 2 / o.vh);
      gl.uniform4f(U.P, (o.w * o.s) / 1560, 0, 0, 0);
      gl.uniform1f(U.mx, ss(0.1, 0.55, Math.cos(o.yaw)));
      gl.uniform1f(U.mh, ss(0.62, 0.96, Math.cos(o.yaw)));
      gl.uniform4f(U.A, o.roll, o.pitch, o.yaw, o.rel);
      gl.uniform1f(U.tm, T);
      gl.uniform1f(U.op, op);
      gl.drawElements(gl.TRIANGLES, cnt, gl.UNSIGNED_SHORT, 0);
    } else {
      im.style.width = o.w + "px";
      im.style.opacity = op;
      im.style.transform =
        "translate(" +
        (o.x - o.w / 2) +
        "px," +
        (o.y - o.w / ASP / 2) +
        "px) scale(" +
        o.s +
        ") perspective(" +
        o.w * 1.6 +
        "px) rotateZ(" +
        o.roll +
        "rad) rotateX(" +
        -o.pitch +
        "rad) rotateY(" +
        Math.sin(o.yaw) * 0.5 +
        "rad)";
    }
  }
  function clouds(t) {
    var i, p, z, k, a;
    k = Math.floor(Math.max(0, D.getElementById("hdr").getBoundingClientRect().bottom)) - 1;
    if (k !== HB) {
      HB = k;
      sky.style.top = k + "px";
    }
    for (i = 0; i < puffs.length; i++) {
      p = puffs[i];
      z = (i * 0.37) % 1;
      k = 0.55 + z * 0.9 + ss(0, 1.4, t) * (0.5 + z) + t * 0.03;
      a = ss(1.4, 2.9, t);
      p.style.transform =
        "translate3d(" +
        ((i % 2 ? 1 : -1) * (ss(0, 1.4, t) * (7 + z * 16)) - a * (14 + z * 22)) +
        "vw," +
        (a * (8 + z * 14) + t * 0.6) +
        "vh,0) scale(" +
        k +
        ")";
    }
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
          if (gl) {
            ext = gl.getExtension("WEBGL_lose_context");
            if (ext) ext.loseContext();
          }
          gl = null;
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
    if (e.key === "Escape") skip();
  }
  function skip() {
    if (run && !over) finish();
    else if (!over) {
      run = 1;
      finish();
    }
  }
  function tick(now) {
    if (over) return;
    var dt = last ? Math.min((now - last) / 1000, 0.09) : 0,
      o,
      b;
    if (!T0) T0 = now;
    if (last && T > 0.12) {
      FC++;
      FS += now - last;
      if (FC === 8) {
        if (FS / FC > 23 && QF > 0.45) QF *= 0.75;
        FC = 0;
        FS = 0;
      }
    }
    last = now;
    T += dt;
    if (now - T0 > 9000) T = END;
    if (T >= END) T = END;
    o = pose(T);
    draw(o, ss(0, 0.2, T));
    clouds(T);
    b = 1 - ss(2.75, 3.65, T);
    sky.style.opacity = b;
    box.style.pointerEvents = T > 3.6 ? "none" : "auto";
    if (T >= END) {
      finish();
      return;
    }
    requestAnimationFrame(tick);
  }
  function begin() {
    if (run) return;
    run = 1;
    var ok = false;
    try {
      ok = setup();
    } catch (e) {
      ok = false;
    }
    if (!ok) {
      gl = null;
      cv.style.display = "none";
      im.style.display = "block";
    }
    W.TRG_INTRO = {
      raw: function (o) {
        draw(o, 1);
      },
      at: function (t) {
        T = t;
        last = 0;
        draw(pose(t), 1);
        clouds(t);
        sky.style.opacity = 1 - ss(2.75, 3.65, t);
      },
      pose: pose,
      end: END,
      gl: !!gl,
      time: function () {
        return T;
      },
    };
    clouds(0);
    requestAnimationFrame(tick);
  }
  function wait() {
    if (over || run) return;
    var t = performance.now() - born,
      ready = H.classList.contains("ready");
    if (im.complete && im.naturalWidth && AT.complete && AT.naturalWidth && (home || ready || t > 2500)) {
      setTimeout(begin, home ? 0 : 120);
      return;
    }
    if (t > 7000) {
      skip();
      return;
    }
    setTimeout(wait, 16);
  }
  D.getElementById("introskip").onclick = skip;
  W.addEventListener("keydown", esc);
  im.onerror = skip;
  clouds(0);
  wait();
})();
