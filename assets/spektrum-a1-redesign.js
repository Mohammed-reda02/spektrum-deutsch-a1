/* Spektrum Deutsch A1 — non-invasive interaction polish.
   Existing A1 navigation, authentication, progress and admin functions remain authoritative. */
(() => {
  "use strict";
  if (window.__SPEKTRUM_A1_REDESIGN__) return;
  window.__SPEKTRUM_A1_REDESIGN__ = true;

  const reducedMotion = () =>
    !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const byId = (id) => document.getElementById(id);

  function installThemeReveal() {
    const original = window.toggleDarkMode;
    if (typeof original !== "function" || original.__a1RedesignWrapped) return;

    const wrapped = function (...args) {
      const button =
        document.querySelector('header button[onclick="toggleDarkMode()"]') ||
        document.activeElement?.closest?.("button");
      const rect = button?.getBoundingClientRect();
      const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
      const y = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;
      const radius = Math.ceil(Math.max(
        Math.hypot(x, y),
        Math.hypot(window.innerWidth - x, y),
        Math.hypot(x, window.innerHeight - y),
        Math.hypot(window.innerWidth - x, window.innerHeight - y)
      )) + 2;
      document.documentElement.style.setProperty("--a1-theme-x", x + "px");
      document.documentElement.style.setProperty("--a1-theme-y", y + "px");
      document.documentElement.style.setProperty("--a1-theme-radius", radius + "px");

      if (!reducedMotion() && typeof document.startViewTransition === "function") {
        try {
          document.startViewTransition(() => original.apply(this, args));
          return;
        } catch (error) {
          console.warn("A1 theme transition fallback:", error);
        }
      }
      return original.apply(this, args);
    };
    wrapped.__a1RedesignWrapped = true;
    window.toggleDarkMode = wrapped;
  }

  function installPageTransitions() {
    const wrap = (name) => {
      const original = window[name];
      if (typeof original !== "function" || original.__a1MotionWrapped) return;
      const wrapped = function (...args) {
        const viewport = byId("contentViewport");
        const animate = viewport && !reducedMotion();
        if (animate) viewport.classList.remove("sp-page-enter");
        const result = original.apply(this, args);
        if (animate) {
          requestAnimationFrame(() => {
            viewport.classList.remove("sp-page-enter");
            void viewport.offsetWidth;
            viewport.classList.add("sp-page-enter");
          });
        }
        return result;
      };
      wrapped.__a1MotionWrapped = true;
      window[name] = wrapped;
    };
    ["switchViewMode", "selectChapter", "selectQuizChapter"].forEach(wrap);
  }

  function installSearchMotion() {
    const original = window.handleGlobalSearch;
    if (typeof original !== "function" || original.__a1SearchWrapped) return;
    let frame = 0;
    let settleTimer = 0;
    const wrapped = function (...args) {
      const result = original.apply(this, args);
      const viewport = byId("contentViewport");
      if (viewport && !reducedMotion()) {
        window.clearTimeout(settleTimer);
        cancelAnimationFrame(frame);
        settleTimer = window.setTimeout(() => {
          frame = requestAnimationFrame(() => {
            viewport.classList.remove("sp-search-enter");
            void viewport.offsetWidth;
            viewport.classList.add("sp-search-enter");
          });
        }, 180);
      }
      return result;
    };
    wrapped.__a1SearchWrapped = true;
    window.handleGlobalSearch = wrapped;
  }

  function improveDrawerAccessibility() {
    const sidebar = byId("sidebarNav");
    if (!sidebar) return;
    sidebar.setAttribute("aria-label", "القائمة الرئيسية");
    const toggleButtons = document.querySelectorAll('button[onclick="toggleSidebar()"]');
    toggleButtons.forEach((button) => {
      button.setAttribute("aria-controls", "sidebarNav");
      button.setAttribute("aria-expanded", String(document.body.classList.contains("sidebar-open")));
    });

    if (!document.body.dataset.a1DrawerEvents) {
      document.body.dataset.a1DrawerEvents = "1";
      const sync = () => {
        const open = document.body.classList.contains("sidebar-open") ||
          !sidebar.classList.contains("-translate-x-full");
        toggleButtons.forEach((button) => button.setAttribute("aria-expanded", String(open)));
      };
      const observer = new MutationObserver(sync);
      observer.observe(document.body, { attributes: true, attributeFilter: ["class"] });
      sidebar.addEventListener("click", (event) => {
        const target = event.target.closest("button");
        if (!target) return;
        if (target.id && /^mode/.test(target.id)) {
          if (window.matchMedia("(max-width: 1023px)").matches &&
              typeof window.toggleSidebar === "function") {
            window.toggleSidebar();
          }
        }
      });
      document.addEventListener("keydown", (event) => {
        if (event.key !== "Escape") return;
        const mobile = window.matchMedia("(max-width: 1023px)").matches;
        if (mobile && !sidebar.classList.contains("-translate-x-full") &&
            typeof window.toggleSidebar === "function") window.toggleSidebar();
      });
      sync();
    }
  }

  function init() {
    installThemeReveal();
    installPageTransitions();
    installSearchMotion();
    improveDrawerAccessibility();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();