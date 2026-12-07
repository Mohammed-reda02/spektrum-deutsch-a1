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


  function navButton(label, icon, action) {
    const b=document.createElement("button"); b.type="button"; b.className="redesign-nav-btn";
    b.innerHTML='<i class="fa-solid '+icon+'" aria-hidden="true"></i><span>'+label+'</span>';
    b.addEventListener("click",action); return b;
  }
  function closeGuestSidebar() {
    if(!window.matchMedia("(max-width: 1023px)").matches) return;
    const s=byId("sidebarNav");
    if(s&&!s.classList.contains("-translate-x-full")&&typeof window.toggleSidebar==="function") window.toggleSidebar();
  }
  function closeMenus() {
    document.querySelectorAll(".redesign-section-submenu").forEach(s=>{
      s.hidden=true; s.style.removeProperty("display");
      s.closest(".redesign-section-group")?.querySelectorAll(".redesign-section-main,.redesign-nav-arrow")
        .forEach(b=>b.setAttribute("aria-expanded","false"));
    });
  }
  function go(mode) {
    if(typeof window.switchViewMode==="function") window.switchViewMode(mode);
    closeMenus(); closeGuestSidebar();
  }
  function getChapters() { return typeof bookData!=="undefined"&&Array.isArray(bookData)?bookData:[]; }
  function chapterTitle(ch) { return String(ch.titleDe||ch.code||"Kapitel").replace(/^Kapitel\s*\d+\s*:?\s*/i,"").trim(); }
  function makeIndexButton(label,meta,icon,action,extra="") {
    const b=document.createElement("button"); b.type="button"; b.className="redesign-index-link "+extra;
    const lead=document.createElement("span"); lead.className="redesign-index-link-main";
    const glyph=document.createElement("i"); glyph.className="fa-solid "+icon;
    const wrap=document.createElement("span"); wrap.className="redesign-index-link-text";
    const title=document.createElement("span"); title.className="redesign-index-link-title"; title.textContent=label;
    wrap.appendChild(title);
    if(meta){const m=document.createElement("span");m.className="redesign-index-link-meta";m.textContent=meta;wrap.appendChild(m);}
    lead.append(glyph,wrap); b.appendChild(lead); b.addEventListener("click",action); return b;
  }
  function buildLessonIndex(sub) {
    sub.replaceChildren();
    getChapters().forEach(ch=>{
      const card=document.createElement("section"); card.className="redesign-chapter-group";
      card.appendChild(makeIndexButton(String(ch.code||"")+" · "+chapterTitle(ch),"","fa-book-open",()=>{
        if(typeof window.selectChapter==="function") window.selectChapter(ch.id);
        closeMenus(); closeGuestSidebar();
      },"redesign-chapter-title"));
      const metrics=document.createElement("div"); metrics.className="redesign-chapter-metrics";
      [["G"+(Array.isArray(ch.rules)?ch.rules.length:0),"fa-scale-balanced","قواعد"],
       ["R"+(Array.isArray(ch.structures)?ch.structures.length:0),"fa-comments","Redemittel"],
       ["D"+(Array.isArray(ch.dialogues)?ch.dialogues.length:0),"fa-message","حوارات"]].forEach(([v,ic,label])=>{
        const m=document.createElement("span");m.className="redesign-chapter-metric";
        m.innerHTML='<i class="fa-solid '+ic+'" aria-hidden="true"></i><strong>'+v+'</strong>';m.title=label+" "+v.slice(1);metrics.appendChild(m);
      });
      card.appendChild(metrics); sub.appendChild(card);
    });
    if(!sub.children.length){const e=document.createElement("p");e.className="redesign-index-empty";e.textContent="لا توجد فصول متاحة حاليًا";sub.appendChild(e);}
  }
  function buildExamIndex(sub) {
    sub.replaceChildren();
    getChapters().forEach(ch=>{
      const count=typeof quizBank!=="undefined"&&Array.isArray(quizBank[ch.id])?quizBank[ch.id].length:0;
      sub.appendChild(makeIndexButton(String(ch.code||"")+" · "+chapterTitle(ch),count+" أسئلة","fa-clipboard-check",()=>{
        if(typeof window.selectQuizChapter==="function") window.selectQuizChapter(ch.id);
        closeMenus(); closeGuestSidebar();
      },"redesign-exam-link"));
    });
    if(!sub.children.length){const e=document.createElement("p");e.className="redesign-index-empty";e.textContent="لا توجد اختبارات متاحة حاليًا";sub.appendChild(e);}
  }
  function expandableNavItem(label,icon,makeIndex,id) {
    const group=document.createElement("div");group.className="redesign-section-group";
    const row=document.createElement("div");row.className="redesign-section-row";
    const main=document.createElement("button");main.type="button";main.className="redesign-nav-btn redesign-section-main";
    main.innerHTML='<i class="fa-solid '+icon+'"></i><span>'+label+'</span>';
    const arrow=document.createElement("button");arrow.type="button";arrow.className="redesign-nav-arrow";
    arrow.setAttribute("aria-label","فتح فهرس "+label);arrow.setAttribute("aria-controls",id+"Index");arrow.setAttribute("aria-expanded","false");
    arrow.innerHTML='<i class="fa-solid fa-chevron-down"></i>';
    const sub=document.createElement("div");sub.className="redesign-section-submenu";sub.id=id+"Index";sub.hidden=true;sub.setAttribute("aria-label",label);
    const setOpen=open=>{
      if(open){
        document.querySelectorAll(".redesign-section-submenu").forEach(other=>{
          if(other!==sub){other.hidden=true;other.style.removeProperty("display");
            other.closest(".redesign-section-group")?.querySelectorAll(".redesign-section-main,.redesign-nav-arrow").forEach(b=>b.setAttribute("aria-expanded","false"));}
        });
        makeIndex(sub);sub.hidden=false;sub.style.setProperty("display","flex","important");
      }else{sub.hidden=true;sub.style.removeProperty("display");}
      main.setAttribute("aria-expanded",String(open));arrow.setAttribute("aria-expanded",String(open));
    };
    const toggle=e=>{e.preventDefault();e.stopPropagation();setOpen(sub.hidden);};
    main.setAttribute("aria-controls",id+"Index");main.setAttribute("aria-expanded","false");
    main.addEventListener("click",toggle);arrow.addEventListener("click",toggle);
    row.append(main,arrow);group.append(row,sub);return group;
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
  function buildDesktopNav() {
    const sidebar=byId("sidebarNav");if(!sidebar||byId("redesignSidebarNav"))return;
    const nav=document.createElement("nav");nav.id="redesignSidebarNav";nav.setAttribute("aria-label","القائمة الرئيسية");
    nav.innerHTML='<span class="redesign-nav-label">Navigation</span>';
    nav.appendChild(navButton("Startseite","fa-house",()=>go("home")));
    nav.appendChild(expandableNavItem("Lektionen","fa-book-open",buildLessonIndex,"a1Lessons"));
    nav.appendChild(expandableNavItem("Prüfungen","fa-clipboard-check",buildExamIndex,"a1Exams"));
    nav.appendChild(navButton("Redemittel","fa-comments",()=>go("appendix")));
    nav.appendChild(navButton("Dialoge","fa-message",()=>go("dialogues")));
    nav.appendChild(navButton("Shortcuts","fa-bolt",()=>go("shortcuts")));
    nav.appendChild(navButton("Fortschritt","fa-chart-line",()=>go("progress")));
    const account=byId("sidebarAccountActions");if(account)sidebar.insertBefore(nav,account);else sidebar.insertBefore(nav,sidebar.firstChild);
  }

  function init() {
    installThemeReveal();
    buildDesktopNav();
    window.renderExamIndexPage = renderExamIndexPage;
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