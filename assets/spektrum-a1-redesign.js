/* Spektrum Deutsch A1 — non-invasive interaction polish.
   Existing A1 navigation, authentication, progress and admin functions remain authoritative. */
(() => {
  "use strict";
  if (window.__SPEKTRUM_A1_REDESIGN__) return;
  window.__SPEKTRUM_A1_REDESIGN__ = true;

  const reducedMotion = () =>
    !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const byId = (id) => document.getElementById(id);
  const $ = byId;
  const isMobile = () => window.matchMedia("(max-width: 1023px)").matches;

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
        const desktop = window.matchMedia("(min-width: 1024px)").matches;
        const open = desktop
          ? !document.body.classList.contains("redesign-sidebar-collapsed")
          : !sidebar.classList.contains("-translate-x-full");
        toggleButtons.forEach((button) => button.setAttribute("aria-expanded", String(open)));
      };
      const observer = new MutationObserver(sync);
      observer.observe(document.body, { attributes: true, attributeFilter: ["class"] });
      sidebar.addEventListener("click", (event) => {
        const target = event.target.closest("button");
        if (!target || target.classList.contains("a1-nav-accordion-trigger")) return;
        const isNavigationAction =
          (target.id && /^mode/.test(target.id)) ||
          !!target.closest("#chapterListContainer");
        if (isNavigationAction &&
            window.matchMedia("(max-width: 1023px)").matches &&
            !sidebar.classList.contains("-translate-x-full") &&
            typeof window.toggleSidebar === "function") {
          window.toggleSidebar();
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


    function navButton(label, icon, action, extra = "") {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "redesign-nav-btn " + extra;
    b.innerHTML = '<i class="fa-solid ' + icon + '"></i><span>' + label + '</span>';
    b.addEventListener("click", action);
    return b;
  }

  function closeGuestSidebar() {
    if (!isMobile()) return;
    const sidebar = $("sidebarNav");
    if (sidebar && !sidebar.classList.contains("-translate-x-full") && typeof window.toggleSidebar === "function") {
      window.toggleSidebar();
    }
  }

  function go(mode) {
    if (typeof window.switchViewMode === "function") window.switchViewMode(mode);
    closeMenus();
    closeGuestSidebar();
  }

  function updateThemeIcons() {
    const dark = document.documentElement.classList.contains("dark");
    const headerIcon = $("themeIcon");
    const dockIcon = $("dockThemeBtn") && $("dockThemeBtn").querySelector("i");
    if (headerIcon) headerIcon.className = dark ? "fa-solid fa-sun" : "fa-solid fa-moon";
    if (dockIcon) dockIcon.className = dark ? "fa-solid fa-sun" : "fa-solid fa-moon";
  }

  function closeMenus() {
    document.querySelectorAll(".redesign-section-submenu").forEach((submenu) => {
      submenu.hidden = true;
      submenu.style.removeProperty("display");
      const group = submenu.closest(".redesign-section-group");
      group?.querySelectorAll(".redesign-section-main,.redesign-nav-arrow")
        .forEach((control) => control.setAttribute("aria-expanded", "false"));
    });
    const mobile = $("redesignMobileMenu");
    const dockContent = $("dockContentBtn");
    if (mobile) mobile.classList.remove("menu-open");
    if (dockContent) dockContent.setAttribute("aria-expanded", "false");
    document.body.classList.remove("dock-menu-open");
  }

  function getChapters() {
    return Array.isArray(bookData) ? bookData : [];
  }

  function chapterTitle(ch) {
    return String(ch.titleDe || ch.code || "Kapitel").replace(/^Kapitel\s*\d+\s*:\s*/i, "").trim();
  }

  function makeIndexButton(label, meta, icon, action, className = "") {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "redesign-index-link " + className;
    const leading = document.createElement("span");
    leading.className = "redesign-index-link-main";
    const glyph = document.createElement("i");
    glyph.className = "fa-solid " + icon;
    const textWrap = document.createElement("span");
    textWrap.className = "redesign-index-link-text";
    const title = document.createElement("span");
    title.className = "redesign-index-link-title";
    title.textContent = label;
    textWrap.appendChild(title);
    if (meta) {
      const detail = document.createElement("span");
      detail.className = "redesign-index-link-meta";
      detail.textContent = meta;
      textWrap.appendChild(detail);
    }
    leading.append(glyph, textWrap);
    button.appendChild(leading);
    button.addEventListener("click", action);
    return button;
  }

  function buildLessonIndex(submenu) {
    submenu.replaceChildren();
    getChapters().forEach((chapter) => {
      const card = document.createElement("section");
      card.className = "redesign-chapter-group";
      const titleButton = makeIndexButton(
        chapter.code + " · " + chapterTitle(chapter),
        "",
        "fa-book-open",
        () => {
          if (typeof window.selectChapter === "function") window.selectChapter(chapter.id);
          closeMenus();
          closeGuestSidebar();
        },
        "redesign-chapter-title"
      );
      card.appendChild(titleButton);
      const topics = document.createElement("div");
      topics.className = "redesign-chapter-metrics";
      const rules = Array.isArray(chapter.rules) ? chapter.rules.length : 0;
      const structures = Array.isArray(chapter.structures) ? chapter.structures.length : 0;
      const dialogues = Array.isArray(chapter.dialogues) ? chapter.dialogues.length : 0;
      [
        ["G" + rules, "fa-scale-balanced", "Grammatik: " + rules],
        ["R" + structures, "fa-comments", "Redemittel: " + structures],
        ["D" + dialogues, "fa-message", "Dialoge: " + dialogues]
      ].forEach(([label, icon, description]) => {
        const metric = document.createElement("span");
        metric.className = "redesign-chapter-metric";
        metric.setAttribute("aria-label", description);
        metric.title = description;
        metric.innerHTML = '<i class="fa-solid ' + icon + '" aria-hidden="true"></i><strong>' + label + '</strong>';
        topics.appendChild(metric);
      });
      card.appendChild(topics);
      submenu.appendChild(card);
    });
    if (!submenu.children.length) {
      const empty = document.createElement("p");
      empty.className = "redesign-index-empty";
      empty.textContent = "Noch keine Kapitel vorhanden";
      submenu.appendChild(empty);
    }
  }

  function buildExamIndex(submenu) {
    submenu.replaceChildren();
    getChapters().forEach((chapter) => {
      const count = typeof quizBank !== "undefined" && Array.isArray(quizBank[chapter.id])
        ? quizBank[chapter.id].length : 0;
      submenu.appendChild(makeIndexButton(
        chapter.code + " · " + chapterTitle(chapter),
        count + " Fragen",
        "fa-clipboard-check",
        () => {
          if (typeof window.selectQuizChapter === "function") window.selectQuizChapter(chapter.id);
          closeMenus();
          closeGuestSidebar();
        },
        "redesign-exam-link"
      ));
    });
    if (!submenu.children.length) {
      const empty = document.createElement("p");
      empty.className = "redesign-index-empty";
      empty.textContent = "Noch keine Kapitel vorhanden";
      submenu.appendChild(empty);
    }
  }

  function expandableNavItem(label, icon, openPage, makeIndex, id) {
    const group = document.createElement("div");
    group.className = "redesign-section-group";
    const row = document.createElement("div");
    row.className = "redesign-section-row";

    const main = document.createElement("button");
    main.type = "button";
    main.className = "redesign-nav-btn redesign-section-main";
    main.innerHTML = '<i class="fa-solid ' + icon + '"></i><span>' + label + '</span>';

    const arrow = document.createElement("button");
    arrow.type = "button";
    arrow.className = "redesign-nav-arrow";
    arrow.id = id + "Arrow";
    arrow.setAttribute("aria-label", "Inhaltsverzeichnis " + label + " öffnen");
    arrow.setAttribute("aria-controls", id + "Index");
    arrow.setAttribute("aria-expanded", "false");
    arrow.innerHTML = '<i class="fa-solid fa-chevron-down"></i>';

    const submenu = document.createElement("div");
    submenu.className = "redesign-section-submenu";
    submenu.id = id + "Index";
    submenu.hidden = true;
    submenu.setAttribute("aria-label", label);

    function setOpen(open) {
      if (open) {
        document.querySelectorAll(".redesign-section-submenu").forEach((other) => {
          if (other !== submenu) {
            other.hidden = true;
            other.style.removeProperty("display");
            const otherGroup = other.closest(".redesign-section-group");
            otherGroup?.querySelectorAll(".redesign-section-main,.redesign-nav-arrow")
              .forEach((control) => control.setAttribute("aria-expanded", "false"));
          }
        });
        makeIndex(submenu);
        submenu.hidden = false;
        submenu.style.setProperty("display", "flex", "important");
      } else {
        submenu.hidden = true;
        submenu.style.removeProperty("display");
      }
      main.setAttribute("aria-expanded", String(open));
      arrow.setAttribute("aria-expanded", String(open));
    }

    const toggle = (event) => {
      event.preventDefault();
      event.stopPropagation();
      setOpen(submenu.hidden);
    };
    main.setAttribute("aria-controls", id + "Index");
    main.setAttribute("aria-expanded", "false");
    main.addEventListener("click", toggle);
    arrow.addEventListener("click", toggle);

    row.append(main, arrow);
    group.append(row, submenu);
    return group;
  }

  function moveAccountControlsToSidebar() {
    const account = $("sidebarAccountActions");
    if (!account) return;
    ["loginBtn", "userBox", "adminMenuContainer"].forEach((id) => {
      const control = $(id);
      if (control && control.parentElement !== account) account.appendChild(control);
    });
  }

  function buildDesktopNav() {
    const sidebar = $("sidebarNav");
    if (!sidebar || $("redesignSidebarNav")) return;
    const nav = document.createElement("nav");
    nav.id = "redesignSidebarNav";
    nav.setAttribute("aria-label", "Hauptnavigation");
    nav.innerHTML = '<span class="redesign-nav-label">Navigation</span>';
    nav.appendChild(navButton("Startseite", "fa-house", () => go("home")));
    nav.appendChild(expandableNavItem("Lektionen", "fa-book-open", () => go("book"), buildLessonIndex, "desktopLessons"));
    nav.appendChild(expandableNavItem("Prüfungen", "fa-clipboard-check", () => {
      if (typeof window.renderExamIndexPage === "function") window.renderExamIndexPage();
      closeMenus();
    }, buildExamIndex, "desktopExams"));
    nav.appendChild(navButton("Redemittel", "fa-comments", () => go("appendix")));
    nav.appendChild(navButton("Dialoge", "fa-message", () => go("dialogues")));
    nav.appendChild(navButton("Shortcuts", "fa-bolt", () => go("shortcuts")));
    nav.appendChild(navButton("Fortschritt", "fa-chart-line", () => go("progress")));
    const account = $("sidebarAccountActions");
    if (account) sidebar.insertBefore(nav, account);
    else sidebar.insertBefore(nav, sidebar.firstChild);
  }

  function renderExamIndexPage() {
    const viewport=byId("contentViewport");if(!viewport)return;
    const section=document.createElement("section");section.className="space-y-5";
    const heading=document.createElement("header");heading.className="rounded-2xl p-5 sm:p-6 bg-white border border-slate-200 shadow-sm";
    const eyebrow=document.createElement("span");eyebrow.className="text-xs font-extrabold uppercase tracking-wider";eyebrow.style.color="var(--a1-emerald)";eyebrow.textContent="Prüfung";
    const title=document.createElement("h1");title.className="text-2xl font-extrabold mt-2";title.textContent="Wähle ein Kapitel";
    const desc=document.createElement("p");desc.className="text-sm text-slate-500 mt-1";desc.textContent="اختار الفصل لعرض الاختبارات المتاحة فيه.";
    heading.append(eyebrow,title,desc);section.appendChild(heading);
    const grid=document.createElement("div");grid.className="exam-index-grid";
    getChapters().forEach(ch=>{
      const count=typeof quizBank!=="undefined"&&Array.isArray(quizBank[ch.id])?quizBank[ch.id].length:0;
      const card=document.createElement("button");card.type="button";card.className="exam-index-card";
      const wrap=document.createElement("span");const name=document.createElement("strong");name.className="block text-sm font-extrabold";name.textContent=String(ch.titleDe||ch.code||"Kapitel");
      const sub=document.createElement("span");sub.className="block mt-1 text-xs text-slate-500";sub.textContent="Prüfung für "+String(ch.code||"");
      wrap.append(name,sub);const badge=document.createElement("span");badge.className="exam-index-count";badge.textContent=count+" Fragen";
      card.append(wrap,badge);card.addEventListener("click",()=>{if(typeof window.selectQuizChapter==="function")window.selectQuizChapter(ch.id);closeGuestSidebar();});
      grid.appendChild(card);
    });
    section.appendChild(grid);viewport.replaceChildren(section);closeMenus();
    const scroller=byId("mainContentArea");if(scroller)scroller.scrollTop=0;
  }

  function init() {
    installThemeReveal();
    window.renderExamIndexPage = renderExamIndexPage;
    if (typeof window.moveAccountActionsIntoSidebar === "function") window.moveAccountActionsIntoSidebar();
    moveAccountControlsToSidebar();
    buildDesktopNav();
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