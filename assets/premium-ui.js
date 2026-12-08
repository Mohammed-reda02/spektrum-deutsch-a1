/* Premium UI motion — progressive enhancement, no dependencies, no scroll hijacking. */
(function () {
  "use strict";
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  function enhanceCards(root) {
    if (!root) return;
    const selectors = ".grammar-explanation-card,.satzbau-card,.shortcut-card,.rule-shortcut-card,.exam-index-card,.redemittel-hero";
    const cards = Array.from(root.querySelectorAll(selectors));
    if (!cards.length) return;

    cards.forEach((card, index) => {
      if (card.dataset.spPremiumEnhanced === "1") return;
      card.dataset.spPremiumEnhanced = "1";
      card.classList.add("sp-premium-hover");
      if (index < 8) card.style.setProperty("--sp-reveal-delay", (Math.min(index, 5) * 45) + "ms");
    });

    if (reduce || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver((entries, instance) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        instance.unobserve(entry.target);
      });
    }, { root: document.getElementById("mainContentArea") || null, threshold: 0.08, rootMargin: "0px 0px -24px 0px" });

    cards.forEach(card => {
      if (!card.classList.contains("sp-reveal")) card.classList.add("sp-reveal");
      if (!card.classList.contains("is-visible")) observer.observe(card);
    });
  }

  function animateView() {
    const viewport = document.getElementById("contentViewport");
    if (!viewport || reduce) return;
    viewport.classList.remove("sp-premium-enter");
    void viewport.offsetWidth;
    viewport.classList.add("sp-premium-enter");
    enhanceCards(viewport);
  }

  function init() {
    const viewport = document.getElementById("contentViewport");
    if (!viewport) return;
    enhanceCards(viewport);
    requestAnimationFrame(animateView);
    if ("MutationObserver" in window) {
      let queued = false;
      const observer = new MutationObserver(() => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(() => {
          queued = false;
          enhanceCards(viewport);
        });
      });
      observer.observe(viewport, { childList:true, subtree:true });
    }

    ["switchViewMode","selectChapter","selectQuizChapter","renderExamIndexPage"].forEach(name => {
      const original = window[name];
      if (typeof original !== "function" || original.__spPremiumMotion) return;
      const wrapped = function (...args) {
        const result = original.apply(this,args);
        requestAnimationFrame(animateView);
        return result;
      };
      wrapped.__spPremiumMotion = true;
      window[name] = wrapped;
    });

    if (finePointer && !reduce) {
      document.addEventListener("pointerover", event => {
        const button = event.target.closest("#redesignSidebarNav .redesign-nav-btn");
        if (button) button.style.setProperty("--sp-pointer-ready","1");
      }, { passive:true });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once:true });
  else init();
})();