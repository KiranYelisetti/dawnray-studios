// Dawnray Studios: theme, header state, the sunrise that follows the scroll, and reveals that rewind when you scroll back.
(function () {
  var root = document.documentElement;
  root.classList.add("js");

  // Theme: remembered per visitor when storage works, otherwise follows the system
  var KEY = "dawnray-theme";
  try {
    var saved = localStorage.getItem(KEY);
    if (saved === "dark" || saved === "light") root.setAttribute("data-theme", saved);
  } catch (e) {}

  function currentTheme() {
    var t = root.getAttribute("data-theme");
    if (t) return t;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  document.addEventListener("DOMContentLoaded", function () {
    var btn = document.querySelector(".theme");
    if (btn) {
      var label = function () {
        var dark = currentTheme() === "dark";
        btn.setAttribute("aria-label", dark ? "Switch to day mode" : "Switch to night mode");
        btn.setAttribute("aria-pressed", dark ? "true" : "false");
      };
      label();
      btn.addEventListener("click", function () {
        var next = currentTheme() === "dark" ? "light" : "dark";
        root.setAttribute("data-theme", next);
        try { localStorage.setItem(KEY, next); } catch (e) {}
        label();
      });
    }

    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var top = document.querySelector(".top");
    var hero = document.querySelector(".hero");

    // Words of the headline rise in, then the sun comes up
    if (hero) requestAnimationFrame(function () { hero.classList.add("ready"); });
    var words = document.querySelectorAll("h1 .w");
    for (var i = 0; i < words.length; i++) words[i].style.transitionDelay = (0.08 * i + 0.1) + "s";

    // The sun climbs and the sky warms as the hero scrolls away
    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        var y = window.scrollY || window.pageYOffset;
        if (top) top.classList.toggle("scrolled", y > 8);
        if (hero && !reduce) {
          var h = hero.offsetHeight || 1;
          var p = Math.max(0, Math.min(1, y / h));
          hero.style.setProperty("--p", p.toFixed(3));
        }
      });
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    // Reveals both ways: in when entering, back to their start when leaving
    var items = document.querySelectorAll(".reveal");
    if (reduce || !("IntersectionObserver" in window)) {
      for (var j = 0; j < items.length; j++) items[j].classList.add("in");
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { e.target.classList.toggle("in", e.isIntersecting); });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    for (var k = 0; k < items.length; k++) io.observe(items[k]);
  });
})();
