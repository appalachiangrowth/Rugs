document.documentElement.classList.add("js");

(function () {
  var h = document.documentElement;
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (/[?&]preview=/.test(location.search)) return;
  /* no entrance on the legal pages */
  if (/^\/(privacy-policy|terms-of-service|rug-cleaning-waiver)\b/.test(location.pathname)) return;
  h.classList.add("flyin");
  setTimeout(function () {
    h.classList.remove("flyin");
  }, 40000);
})();

(function () {
  var d = document.documentElement,
    safe = function () {
      d.classList.add("safe");
    };
  try {
    var n = performance.getEntriesByType("navigation")[0];
    if (n && n.type !== "navigate") safe();
  } catch (e) {}
  addEventListener("load", function () {
    (function k() {
      setTimeout(function () {
        if (d.classList.contains("ready")) return;
        if (window.TRG_WAIT) return k();
        safe();
      }, 1500);
    })();
  });
  if (!window.IntersectionObserver) safe();
})();

(function () {
  var er = [];
  addEventListener("error", function (e) {
    er.push(e.message || "load error");
  });
  addEventListener("unhandledrejection", function (e) {
    er.push(String((e.reason && e.reason.message) || e.reason));
  });
  addEventListener(
    "click",
    function (e) {
      if (!e.target.closest || !e.target.closest("[data-go3d]")) return;
      setTimeout(function () {
        var q = document.getElementById("sr");
        if (q && !q.hidden) return;
        var t = document.getElementById("toast");
        if (t && t.classList.contains("on")) return;
        var o = document.getElementById("srdiag") || document.body.appendChild(document.createElement("div"));
        o.id = "srdiag";
        o.textContent =
          "The 3D showroom couldn’t open in this window. Please try it in Chrome or Safari. Details: page " +
          (document.documentElement.classList.contains("ready") ? "ready" : "not ready") +
          "; " +
          (er.slice(0, 2).join(" | ") || "no error reported") +
          ".";
        setTimeout(function () {
          o.remove();
        }, 20000);
      }, 1800);
    },
    true,
  );
})();
