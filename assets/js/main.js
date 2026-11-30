/* Tanya Kathuria — progressive enhancement only. No dependencies. */
(function () {
  "use strict";
  var doc = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- Draft bar height → header offset ---- */
  var draft = document.querySelector(".draft-bar");
  function syncDraft() { if (draft) doc.style.setProperty("--draft-h", draft.offsetHeight + "px"); }
  syncDraft();
  window.addEventListener("resize", syncDraft, { passive: true });

  /* ---- Header state on scroll ---- */
  var header = document.querySelector(".site-header");
  var ticking = false;
  function onScroll() {
    if (!header) return;
    var past = window.scrollY > 24;
    header.classList.toggle("is-scrolled", past);
    if (draft) header.style.top = Math.max(0, (draft.offsetHeight - window.scrollY)) + "px";
    ticking = false;
  }
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* ---- Mobile navigation ---- */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  function setNav(open) {
    if (!toggle || !nav) return;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    if (open && header) {
      var b = Math.round(header.getBoundingClientRect().bottom);
      nav.style.top = header.offsetHeight + "px"; /* header is the containing block (see .site-header transform) */
      nav.style.height = "calc(100dvh - " + b + "px)";
    }
    nav.classList.toggle("is-open", open);
    document.body.style.overflow = open ? "hidden" : "";
  }
  if (toggle && nav) {
    toggle.addEventListener("click", function () { setNav(toggle.getAttribute("aria-expanded") !== "true"); });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) setNav(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && nav.classList.contains("is-open")) { setNav(false); toggle.focus(); } });
    window.matchMedia("(min-width: 861px)").addEventListener("change", function (m) { if (m.matches) setNav(false); });
  }

  /* ---- Scroll-spy for § navigation ---- */
  var links = Array.prototype.slice.call(document.querySelectorAll(".nav__link[href^='#']"));
  if ("IntersectionObserver" in window && links.length) {
    var map = {};
    links.forEach(function (a) { var s = document.querySelector(a.getAttribute("href")); if (s) map[s.id] = a; });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && map[en.target.id]) {
          links.forEach(function (l) { l.removeAttribute("aria-current"); });
          map[en.target.id].setAttribute("aria-current", "true");
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(map).forEach(function (id) { spy.observe(document.getElementById(id)); });
  }

  /* ---- Reveal on scroll (restrained) ---- */
  var reveals = document.querySelectorAll(".reveal");
  if (!reduce && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-in"); });
  }

  /* ---- BCI disclaimer gate ---- */
  var gate = document.getElementById("gate");
  if (gate) {
    var KEY = "tk-disclaimer-accepted";
    var accepted = false;
    try { accepted = sessionStorage.getItem(KEY) === "1"; } catch (e) {}
    var main = document.getElementById("main");
    var hdr = document.querySelector(".site-header");
    function lockPage(lock) {
      [main, hdr, document.querySelector(".site-footer")].forEach(function (el) { if (el) { if (lock) el.setAttribute("inert", ""); else el.removeAttribute("inert"); } });
      document.body.style.overflow = lock ? "hidden" : "";
    }
    if (accepted) { gate.hidden = true; }
    else {
      gate.hidden = false; lockPage(true);
      var panel = gate.querySelector(".gate__panel");
      setTimeout(function () { panel && panel.focus(); }, 50);
      gate.addEventListener("keydown", function (e) {
        if (e.key !== "Tab") return;
        var f = gate.querySelectorAll("button, a[href]");
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      });
    }
    var agree = document.getElementById("gate-agree");
    var decline = document.getElementById("gate-decline");
    if (agree) agree.addEventListener("click", function () {
      try { sessionStorage.setItem(KEY, "1"); } catch (e) {}
      gate.hidden = true; lockPage(false);
      var h = document.querySelector("h1"); if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
    });
    if (decline) decline.addEventListener("click", function () {
      var txt = gate.querySelector(".gate__text");
      if (txt) txt.innerHTML = "<p>You have chosen not to proceed. No information from this page has been displayed. You may close this window.</p>";
      decline.remove(); if (agree) agree.textContent = "I have changed my mind — I agree";
    });
  }

  /* ---- Review flags toggle (private portfolio) ---- */
  var rt = document.querySelector(".review-toggle");
  if (rt) {
    rt.addEventListener("click", function () {
      var on = rt.getAttribute("aria-pressed") !== "true";
      rt.setAttribute("aria-pressed", String(on));
      rt.lastChild.textContent = on ? " Verification flags on" : "Verification flags off";
      document.body.classList.toggle("no-flags", !on);
    });
  }

  /* ---- Current year stamp ---- */
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();

/* ---- Posts: left-to-right scroller ---- */
(function () {
  var track = document.getElementById("posts-track");
  if (!track) return;
  var btns = document.querySelectorAll(".posts__btn");
  var bar = document.querySelector(".posts__progress span");
  function step() {
    var card = track.querySelector(".post");
    var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    return card ? card.getBoundingClientRect().width + gap : track.clientWidth * 0.8;
  }
  function update() {
    var max = track.scrollWidth - track.clientWidth;
    var sec = track.closest(".posts"); if (sec) sec.classList.toggle("is-static", max <= 2);
    btns.forEach(function (b) {
      var d = +b.dataset.dir;
      b.disabled = max <= 2 || (d < 0 ? track.scrollLeft <= 2 : track.scrollLeft >= max - 2);
    });
    if (bar) bar.parentElement.style.setProperty("--p", (max <= 2 ? 100 : Math.round((track.clientWidth + track.scrollLeft) / track.scrollWidth * 100)) + "%");
    if (bar) bar.style.width = "var(--p)";
  }
  btns.forEach(function (b) {
    b.addEventListener("click", function () { track.scrollBy({ left: +b.dataset.dir * step(), behavior: "smooth" }); });
  });
  track.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); track.scrollBy({ left: (e.key === "ArrowRight" ? 1 : -1) * step(), behavior: "smooth" }); }
  });
  track.addEventListener("scroll", function () { requestAnimationFrame(update); }, { passive: true });
  window.addEventListener("resize", update, { passive: true });
  update();
})();
