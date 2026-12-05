(function () {
  "use strict";

  const data = window.SITE_DATA;
  if (!data) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const state = {
    activeStageIndex: 3, // 默认落在「引领者」也可点击任意轨道切换
    activeDrawer: null,
    activeProjectFilter: "全部",
    expandedProjects: new Set(),
    activeThoughtsTab: "sparks",
    readingEssayId: null,
    lastTriggerEl: null,
    orbitSpeedTarget: data.stages[3].speed,
    orbitSpeedCurrent: data.stages[3].speed,
    scene3d: null,
    pointer: { x: window.innerWidth * 0.5, y: window.innerHeight * 0.5, active: false }
  };

  /* ------------------------------------------------------------------------
     Utility helpers
     ------------------------------------------------------------------------ */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  let toastTimer = null;
  function showToast(message) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-visible"), 2800);
  }

  /* ------------------------------------------------------------------------
     1. Live Telemetry Clock & Profile Hydration
     ------------------------------------------------------------------------ */
  function initProfileAndClock() {
    const { profile, socials, projects, sparks, essays } = data;
    const titleEl = $("#brand-title");
    if (titleEl) {
      titleEl.dataset.text = profile.name;
      const core = $(".wordmark-core", titleEl);
      if (core) core.textContent = profile.name;
    }
    const taglineEl = $("#hero-tagline");
    if (taglineEl) taglineEl.textContent = profile.tagline;
    const manifestoEl = $("#hero-manifesto");
    if (manifestoEl) manifestoEl.textContent = profile.manifesto;

    const pad = (n) => String(n).padStart(2, "0");
    $("#count-social").textContent = `${pad(socials.length)} CH`;
    $("#count-projects").textContent = `${pad(projects.length)} REPOS`;
    $("#count-thoughts").textContent = `${pad(sparks.length + essays.length)} ENTRIES`;

    const clockEl = $("#live-clock");
    const updateClock = () => {
      const now = new Date();
      clockEl.textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())} UTC+8`;
    };
    updateClock();
    setInterval(updateClock, 1000);
  }

  /* ------------------------------------------------------------------------
     2. Interactive 4-Stage Trajectory Orbit
     ------------------------------------------------------------------------ */
  let scrambleFrame = null;
  function scrambleText(el, targetText) {
    if (reducedMotion) {
      el.textContent = targetText;
      return;
    }
    cancelAnimationFrame(scrambleFrame);
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/·";
    let step = 0;
    const total = 14;
    const tick = () => {
      step += 1;
      const revealCount = Math.floor((step / total) * targetText.length);
      let out = "";
      for (let i = 0; i < targetText.length; i++) {
        if (i < revealCount || targetText[i] === " ") {
          out += targetText[i];
        } else {
          out += chars[Math.floor(Math.random() * chars.length)];
        }
      }
      el.textContent = out;
      if (step < total) {
        scrambleFrame = requestAnimationFrame(tick);
      } else {
        el.textContent = targetText;
      }
    };
    scrambleFrame = requestAnimationFrame(tick);
  }

  function renderStages() {
    const track = $("#stage-track");
    track.innerHTML = data.stages
      .map(
        (stage, idx) => `
          <button
            type="button"
            class="stage-node ${idx === state.activeStageIndex ? "is-active" : ""}"
            role="tab"
            aria-selected="${idx === state.activeStageIndex}"
            data-stage-index="${idx}"
            data-cursor="ORBIT"
          >
            <span class="stage-dot" aria-hidden="true"></span>
            <span class="stage-label">${escapeHtml(stage.label)}</span>
            <span class="stage-num">${escapeHtml(stage.index)}</span>
          </button>
        `
      )
      .join("");

    applyStage(state.activeStageIndex, true);

    track.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-stage-index]");
      if (!btn) return;
      const idx = Number(btn.dataset.stageIndex);
      if (idx === state.activeStageIndex) return;
      state.activeStageIndex = idx;
      applyStage(idx, false);
    });
  }

  function applyStage(idx, immediate) {
    const stage = data.stages[idx];
    if (!stage) return;
    state.orbitSpeedTarget = stage.speed;
    if (state.scene3d) {
      state.scene3d.setOrbitSpeed(stage.speed, stage.glow);
      if (!immediate) state.scene3d.triggerPulse();
    }

    $$(".stage-node").forEach((node, i) => {
      const active = i === idx;
      node.classList.toggle("is-active", active);
      node.setAttribute("aria-selected", String(active));
    });

    const codeEl = $("#stage-code");
    const quoteEl = $("#stage-quote");
    if (immediate) {
      codeEl.textContent = stage.code;
      quoteEl.textContent = stage.quote;
      return;
    }

    scrambleText(codeEl, stage.code);
    quoteEl.classList.add("is-switching");
    setTimeout(() => {
      quoteEl.textContent = stage.quote;
      quoteEl.classList.remove("is-switching");
    }, 150);
  }

  /* ------------------------------------------------------------------------
     3. Drawer 01: Social Signals (小红书 / 知乎 / X / 观猹 / 抖音)
     ------------------------------------------------------------------------ */
  function getSocialIcon(id) {
    switch (id) {
      case "xiaohongshu":
        return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3.5" width="16" height="17" rx="3"/><path d="M8.5 9h7M8.5 13h5M8.5 16.5h3.5"/></svg>`;
      case "zhihu":
        return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M9 9.5h6M12 9.5v5.5M9.5 15l2.5-2.5 2.5 2.5"/></svg>`;
      case "x":
        return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M5 4.5l14 15M19 4.5l-14 15"/></svg>`;
      case "guancha":
        return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="11.5" cy="11.5" r="6.5"/><circle cx="11.5" cy="11.5" r="2.2"/><path d="M16.5 16.5L20 20"/></svg>`;
      case "douyin":
        return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4.5v10.2a3.8 3.8 0 1 1-2.8-3.65"/><path d="M14.5 5.5c1.1 2 2.9 3.1 5 3.3"/></svg>`;
      default:
        return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="8"/></svg>`;
    }
  }

  function renderSocials() {
    const list = $("#social-list");
    list.innerHTML = data.socials
      .map((item) => {
        const isLive = Boolean(item.url && item.url.trim());
        const handleText = item.handle ? item.handle : "@待绑定";
        const tag = isLive ? "a" : "button";
        const attrs = isLive
          ? `href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer"`
          : `type="button" data-reserved-social="${escapeHtml(item.name)}"`;

        return `
          <${tag} class="social-card" ${attrs} data-cursor="${isLive ? "VISIT" : "SLOT"}">
            <div class="social-icon-box" aria-hidden="true">${getSocialIcon(item.id)}</div>
            <div class="social-info">
              <div class="social-title-row">
                <span class="social-name">${escapeHtml(item.name)}</span>
                <span class="social-en">${escapeHtml(item.channel)} · ${escapeHtml(item.en)}</span>
              </div>
              <div class="social-role">${escapeHtml(item.role)}</div>
              <div class="social-desc">${escapeHtml(item.desc)}</div>
            </div>
            <div class="social-status">
              <span class="status-pill ${isLive ? "status-pill--live" : ""}">
                <span class="status-dot" aria-hidden="true"></span>
                ${isLive ? "CONNECTED" : "RESERVED"}
              </span>
              <span class="social-handle">${escapeHtml(handleText)}</span>
            </div>
          </${tag}>
        `;
      })
      .join("");

    list.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-reserved-social]");
      if (!btn) return;
      showToast(`「${btn.dataset.reservedSocial}」社媒位已预留 — 在 data.js 填入链接即可直达`);
    });
  }

  /* ------------------------------------------------------------------------
     4. Drawer 02: GitHub Lab Projects
     ------------------------------------------------------------------------ */
  function renderProjects() {
    const { profile, projects } = data;
    const banner = $("#github-banner");
    const hasGithub = Boolean(profile.githubUrl && profile.githubUrl.trim());
    banner.innerHTML = `
      <div class="github-banner-left">
        <div class="social-icon-box" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <path d="M9 19c-4.5 1.4-4.5-2.3-6.2-2.8m12.4 5.6v-3.5c0-1 .1-1.4-.5-2 2.6-.3 5.3-1.3 5.3-5.8 0-1.3-.5-2.3-1.2-3.1.1-.3.5-1.5-.1-3.1 0 0-1-.3-3.2 1.2a11.2 11.2 0 0 0-5.8 0C7.5 4 6.5 4.3 6.5 4.3c-.6 1.6-.2 2.8-.1 3.1-.7.8-1.2 1.8-1.2 3.1 0 4.5 2.7 5.5 5.3 5.8-.4.4-.5 1.1-.5 2v3.5"/>
          </svg>
        </div>
        <div>
          <div class="github-banner-title">${hasGithub ? `@${escapeHtml(profile.githubHandle || "GitHub")}` : "GitHub 主页待绑定"}</div>
          <div class="github-banner-sub">${hasGithub ? "访问完整开源仓库与提交记录" : "在 data.js 填入 githubUrl 与项目列表即可同步展示"}</div>
        </div>
      </div>
      ${
        hasGithub
          ? `<a class="ghost-btn" href="${escapeHtml(profile.githubUrl)}" target="_blank" rel="noopener noreferrer" data-cursor="GITHUB">主页 ↗</a>`
          : `<button type="button" class="ghost-btn" data-reserved-gh>配置说明</button>`
      }
    `;

    const categories = ["全部", ...Array.from(new Set(projects.map((p) => p.tag)))];
    const filterBar = $("#project-filters");
    filterBar.innerHTML = categories
      .map(
        (cat) => `
          <button
            type="button"
            class="filter-pill ${cat === state.activeProjectFilter ? "is-active" : ""}"
            role="tab"
            aria-selected="${cat === state.activeProjectFilter}"
            data-project-filter="${escapeHtml(cat)}"
          >${escapeHtml(cat)}</button>
        `
      )
      .join("");

    const filtered =
      state.activeProjectFilter === "全部"
        ? projects
        : projects.filter((p) => p.tag === state.activeProjectFilter);

    const listEl = $("#project-list");
    listEl.innerHTML = filtered
      .map((proj) => {
        const expanded = state.expandedProjects.has(proj.id);
        const hasRepo = Boolean(proj.repoUrl && proj.repoUrl.trim());
        const hasDemo = Boolean(proj.demoUrl && proj.demoUrl.trim());
        return `
          <article class="project-card">
            <div class="project-top">
              <h3 class="project-name">${escapeHtml(proj.name)}</h3>
              <span class="project-status">${escapeHtml(proj.status)}</span>
            </div>
            <p class="project-summary">${escapeHtml(proj.summary)}</p>
            <div class="stack-row">
              ${proj.stack.map((s) => `<span class="stack-tag">${escapeHtml(s)}</span>`).join("")}
            </div>
            ${expanded ? `<div class="project-details">${escapeHtml(proj.details)}</div>` : ""}
            <div class="project-actions">
              <button type="button" class="ghost-btn" data-toggle-project="${escapeHtml(proj.id)}" aria-expanded="${expanded}">
                ${expanded ? "收起详情 ↑" : "架构与动机 ↓"}
              </button>
              <div style="display:flex;gap:8px;">
                ${
                  hasDemo
                    ? `<a class="ghost-btn" href="${escapeHtml(proj.demoUrl)}" target="_blank" rel="noopener noreferrer">Demo ↗</a>`
                    : ""
                }
                ${
                  hasRepo
                    ? `<a class="ghost-btn" href="${escapeHtml(proj.repoUrl)}" target="_blank" rel="noopener noreferrer">Repo ↗</a>`
                    : `<button type="button" class="ghost-btn" data-reserved-repo="${escapeHtml(proj.name)}">绑定 Repo</button>`
                }
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function bindProjectsEvents() {
    const drawer = $("#drawer-projects");
    drawer.addEventListener("click", (e) => {
      const filterBtn = e.target.closest("[data-project-filter]");
      if (filterBtn) {
        state.activeProjectFilter = filterBtn.dataset.projectFilter;
        renderProjects();
        return;
      }

      const toggleBtn = e.target.closest("[data-toggle-project]");
      if (toggleBtn) {
        const id = toggleBtn.dataset.toggleProject;
        if (state.expandedProjects.has(id)) state.expandedProjects.delete(id);
        else state.expandedProjects.add(id);
        renderProjects();
        return;
      }

      if (e.target.closest("[data-reserved-gh]")) {
        showToast("在 data.js 的 profile.githubUrl 中填入你的 GitHub 地址即可激活");
        return;
      }

      const repoBtn = e.target.closest("[data-reserved-repo]");
      if (repoBtn) {
        showToast(`「${repoBtn.dataset.reservedRepo}」为示例项目 — 可在 data.js 替换为真实仓库`);
      }
    });
  }

  /* ------------------------------------------------------------------------
     5. Drawer 03: Thoughts (Sparks + Essays + Inline Reader)
     ------------------------------------------------------------------------ */
  function renderThoughts() {
    $("#sparks-count").textContent = String(data.sparks.length).padStart(2, "0");
    $("#essays-count").textContent = String(data.essays.length).padStart(2, "0");

    $("#sparks-panel").innerHTML = data.sparks
      .map(
        (spark) => `
          <article class="spark-card">
            <div class="spark-meta">
              <span class="spark-tag">${escapeHtml(spark.tag)}</span>
              <span class="mono-text dim">${escapeHtml(spark.date)}</span>
            </div>
            <p class="spark-text">${escapeHtml(spark.content)}</p>
          </article>
        `
      )
      .join("");

    $("#essays-panel").innerHTML = data.essays
      .map(
        (essay) => `
          <button type="button" class="essay-card" data-open-essay="${escapeHtml(essay.id)}" data-cursor="READ">
            <div class="essay-card-meta mono-text">
              <span>${escapeHtml(essay.date)}</span>
              <span>·</span>
              <span>${escapeHtml(essay.readTime)}</span>
              <span>·</span>
              <span>${escapeHtml(essay.tag)}</span>
            </div>
            <h3 class="essay-card-title">${escapeHtml(essay.title)}</h3>
            <p class="essay-card-summary">${escapeHtml(essay.summary)}</p>
            <span class="essay-read-cue mono-text">抽屉内阅读全文 →</span>
          </button>
        `
      )
      .join("");

    syncThoughtsView();
  }

  function syncThoughtsView() {
    const listView = $("#thoughts-list-view");
    const reader = $("#essay-reader");
    const isReading = Boolean(state.readingEssayId);

    listView.hidden = isReading;
    reader.hidden = !isReading;

    if (isReading) {
      const essay = data.essays.find((e) => e.id === state.readingEssayId);
      if (essay) {
        $("#essay-reader-content").innerHTML = `
          <div class="essay-card-meta mono-text">
            <span>${escapeHtml(essay.date)}</span>
            <span>·</span>
            <span>${escapeHtml(essay.readTime)}</span>
            <span>·</span>
            <span>${escapeHtml(essay.tag)}</span>
          </div>
          <h3>${escapeHtml(essay.title)}</h3>
          ${essay.body.map((p) => `<p>${escapeHtml(p)}</p>`).join("")}
        `;
        $("#drawer-thoughts .drawer-body").scrollTop = 0;
      }
      return;
    }

    $$("[data-thoughts-tab]").forEach((btn) => {
      const active = btn.dataset.thoughtsTab === state.activeThoughtsTab;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    $("#sparks-panel").hidden = state.activeThoughtsTab !== "sparks";
    $("#essays-panel").hidden = state.activeThoughtsTab !== "essays";
  }

  function bindThoughtsEvents() {
    const drawer = $("#drawer-thoughts");
    drawer.addEventListener("click", (e) => {
      const tabBtn = e.target.closest("[data-thoughts-tab]");
      if (tabBtn) {
        state.activeThoughtsTab = tabBtn.dataset.thoughtsTab;
        syncThoughtsView();
        return;
      }

      const essayBtn = e.target.closest("[data-open-essay]");
      if (essayBtn) {
        state.readingEssayId = essayBtn.dataset.openEssay;
        syncThoughtsView();
        return;
      }

      if (e.target.closest("#essay-back-btn")) {
        state.readingEssayId = null;
        syncThoughtsView();
      }
    });
  }

  /* ------------------------------------------------------------------------
     6. Independent Drawers Manager (Three Separate Drawers)
     ------------------------------------------------------------------------ */
  const drawerMap = {
    social: "#drawer-social",
    projects: "#drawer-projects",
    thoughts: "#drawer-thoughts"
  };

  function openDrawer(name, triggerEl) {
    if (!drawerMap[name]) return;
    if (triggerEl && !state.activeDrawer) {
      state.lastTriggerEl = triggerEl;
    }

    // Smooth switch if another drawer is currently open
    Object.entries(drawerMap).forEach(([key, sel]) => {
      const el = $(sel);
      const isTarget = key === name;
      el.classList.toggle("is-open", isTarget);
      el.setAttribute("aria-hidden", String(!isTarget));
    });

    const backdrop = $("#drawer-backdrop");
    backdrop.hidden = false;
    requestAnimationFrame(() => backdrop.classList.add("is-visible"));

    document.body.classList.add("is-drawer-open");
    state.activeDrawer = name;
    if (state.scene3d) state.scene3d.setDrawerOpen(true);

    $$("[data-open-drawer]").forEach((btn) => {
      if (btn.hasAttribute("aria-expanded")) {
        btn.setAttribute("aria-expanded", String(btn.dataset.openDrawer === name));
      }
    });

    const closeBtn = $(`${drawerMap[name]} [data-close-drawer]`);
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }

  function closeDrawer() {
    if (!state.activeDrawer) return;
    Object.values(drawerMap).forEach((sel) => {
      const el = $(sel);
      el.classList.remove("is-open");
      el.setAttribute("aria-hidden", "true");
    });

    const backdrop = $("#drawer-backdrop");
    backdrop.classList.remove("is-visible");
    setTimeout(() => {
      if (!state.activeDrawer) backdrop.hidden = true;
    }, 420);

    document.body.classList.remove("is-drawer-open");
    state.activeDrawer = null;
    if (state.scene3d) state.scene3d.setDrawerOpen(false);
    state.readingEssayId = null;
    syncThoughtsView();

    $$("[data-open-drawer][aria-expanded]").forEach((btn) => {
      btn.setAttribute("aria-expanded", "false");
    });

    if (state.lastTriggerEl && typeof state.lastTriggerEl.focus === "function") {
      state.lastTriggerEl.focus({ preventScroll: true });
      state.lastTriggerEl = null;
    }
  }

  function initDrawers() {
    document.addEventListener("click", (e) => {
      const opener = e.target.closest("[data-open-drawer]");
      if (opener) {
        openDrawer(opener.dataset.openDrawer, opener);
        return;
      }

      if (e.target.closest("[data-close-drawer]") || e.target.id === "drawer-backdrop") {
        closeDrawer();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;

      if (e.key === "Escape") {
        if (state.activeDrawer === "thoughts" && state.readingEssayId) {
          state.readingEssayId = null;
          syncThoughtsView();
        } else {
          closeDrawer();
        }
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "1") openDrawer("social");
      if (e.key === "2") openDrawer("projects");
      if (e.key === "3") openDrawer("thoughts");
    });
  }

  /* ------------------------------------------------------------------------
     7. Mouse Parallax, Card Glow Tracking & Magnetic Reticle
     ------------------------------------------------------------------------ */
  function initPointerPhysics() {
    const parallaxEl = $("#parallax-layer");
    const coordEl = $("#coord-readout");
    const dot = $("#cursor-dot");
    const ring = $("#cursor-ring");
    const label = $("#cursor-label");

    let targetPx = 0;
    let targetPy = 0;
    let curPx = 0;
    let curPy = 0;

    let ringX = state.pointer.x;
    let ringY = state.pointer.y;

    if (finePointer && !reducedMotion) {
      document.body.classList.add("has-custom-cursor");
    }

    window.addEventListener(
      "pointermove",
      (e) => {
        state.pointer.x = e.clientX;
        state.pointer.y = e.clientY;
        state.pointer.active = true;

        const nx = (e.clientX / window.innerWidth - 0.5) * 2;
        const ny = (e.clientY / window.innerHeight - 0.5) * 2;
        targetPx = -nx * 14;
        targetPy = -ny * 10;

        if (coordEl) {
          const raMin = Math.round(45 + nx * 12);
          const decDeg = (-29 + ny * 4.5).toFixed(1);
          coordEl.textContent = `RA 17h ${String(raMin).padStart(2, "0")}m · DEC ${decDeg}°`;
        }

        if (finePointer && !reducedMotion) {
          dot.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
        }

        // Hover glow coordinate inside dock cards
        const card = e.target.closest(".dock-card");
        if (card) {
          const rect = card.getBoundingClientRect();
          card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
          card.style.setProperty("--my", `${e.clientY - rect.top}px`);
        }

        // Dynamic cursor ring state
        const cursorTarget = e.target.closest("[data-cursor]");
        if (cursorTarget && finePointer) {
          ring.classList.add("is-active");
          label.textContent = cursorTarget.dataset.cursor || "";
        } else {
          ring.classList.remove("is-active");
          label.textContent = "";
        }
      },
      { passive: true }
    );

    window.addEventListener("pointerleave", () => {
      state.pointer.active = false;
      targetPx = 0;
      targetPy = 0;
    });

    // Subtle magnetic pull on .magnetic buttons
    if (finePointer && !reducedMotion) {
      $$(".magnetic").forEach((el) => {
        el.addEventListener("pointermove", (e) => {
          const rect = el.getBoundingClientRect();
          const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.14;
          const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.14;
          el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
        });
        el.addEventListener("pointerleave", () => {
          el.style.transform = "";
        });
      });
    }

    if (reducedMotion) return;

    function tickPointer() {
      curPx += (targetPx - curPx) * 0.06;
      curPy += (targetPy - curPy) * 0.06;
      if (parallaxEl) {
        parallaxEl.style.transform = `translate3d(${curPx.toFixed(2)}px, ${curPy.toFixed(2)}px, 0) scale(1.03)`;
      }

      if (finePointer) {
        ringX += (state.pointer.x - ringX) * 0.16;
        ringY += (state.pointer.y - ringY) * 0.16;
        ring.style.transform = `translate3d(${ringX.toFixed(2)}px, ${ringY.toFixed(2)}px, 0)`;
      }
      requestAnimationFrame(tickPointer);
    }
    requestAnimationFrame(tickPointer);
  }

  /* ------------------------------------------------------------------------
     8. Gravitational Accretion Particle Field (Canvas 2D)
     Matches the tilted disk angle & photon ring of assets/event-horizon.jpg
     ------------------------------------------------------------------------ */
  function initGravityCanvas() {
    const canvas = $("#gravity-canvas");
    if (!canvas || reducedMotion) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let cx = 0;
    let cy = 0;
    let baseRadius = 180;
    let rafId = null;

    const DISK_TILT = -0.35; // ~-20deg matching the black hole's tilted accretion plane
    const cosT = Math.cos(DISK_TILT);
    const sinT = Math.sin(DISK_TILT);

    const particles = [];

    function seedParticles() {
      particles.length = 0;
      const diskCount = width < 768 ? 48 : 88;
      const ringCount = width < 768 ? 22 : 40;

      // Tilted accretion disk dust streams
      for (let i = 0; i < diskCount; i++) {
        const radiusFactor = 0.72 + Math.random() * 2.15;
        particles.push({
          kind: "disk",
          angle: Math.random() * Math.PI * 2,
          rx: baseRadius * radiusFactor,
          ry: baseRadius * radiusFactor * (0.14 + Math.random() * 0.09),
          speed: (0.0022 + Math.random() * 0.0036) / Math.sqrt(radiusFactor),
          size: 0.7 + Math.random() * 1.45,
          alpha: 0.18 + Math.random() * 0.56,
          warm: Math.random() > 0.25
        });
      }

      // Circular gravitational lensing photon-ring motes
      for (let i = 0; i < ringCount; i++) {
        const ringR = baseRadius * (0.86 + Math.random() * 0.34);
        particles.push({
          kind: "ring",
          angle: Math.random() * Math.PI * 2,
          rx: ringR,
          ry: ringR * (0.96 + Math.random() * 0.06),
          speed: 0.0032 + Math.random() * 0.0044,
          size: 0.65 + Math.random() * 1.25,
          alpha: 0.16 + Math.random() * 0.52,
          warm: true
        });
      }
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cx = width < 768 ? width * 0.72 : width * 0.765;
      cy = width < 768 ? height * 0.34 : height * 0.455;
      baseRadius = Math.min(width, height) * (width < 768 ? 0.26 : 0.235);
      seedParticles();
    }

    function draw() {
      if (document.hidden) {
        rafId = requestAnimationFrame(draw);
        return;
      }

      state.orbitSpeedCurrent += (state.orbitSpeedTarget - state.orbitSpeedCurrent) * 0.04;
      ctx.clearRect(0, 0, width, height);

      const px = state.pointer.x;
      const py = state.pointer.y;
      const pointerOn = state.pointer.active && !state.activeDrawer;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.angle += p.speed * state.orbitSpeedCurrent;

        let x = 0;
        let y = 0;
        let depthFade = 1;

        if (p.kind === "disk") {
          const lx = Math.cos(p.angle) * p.rx;
          const ly = Math.sin(p.angle) * p.ry;
          x = cx + lx * cosT - ly * sinT;
          y = cy + lx * sinT + ly * cosT;
          // Slightly brighter on front arc of the accretion plane
          depthFade = Math.sin(p.angle) >= 0 ? 1 : 0.45;
        } else {
          x = cx + Math.cos(p.angle) * p.rx;
          y = cy + Math.sin(p.angle) * p.ry;
          depthFade = 0.85;
        }

        // Subtle pointer gravitational bend
        let boost = 0;
        if (pointerOn) {
          const dx = px - x;
          const dy = py - y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 26000 && distSq > 4) {
            const dist = Math.sqrt(distSq);
            const pull = (1 - dist / 161) * 14;
            x += (dx / dist) * pull;
            y += (dy / dist) * pull;
            boost = (1 - dist / 161) * 0.45;
          }
        }

        const alpha = Math.min(0.95, p.alpha * depthFade + boost);
        ctx.beginPath();
        ctx.fillStyle = p.warm
          ? `rgba(248, 243, 232, ${alpha.toFixed(3)})`
          : `rgba(214, 228, 245, ${alpha.toFixed(3)})`;
        ctx.arc(x, y, p.size + boost * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = requestAnimationFrame(draw);
    }

    resize();
    window.addEventListener("resize", resize);
    rafId = requestAnimationFrame(draw);

    window.addEventListener("beforeunload", () => cancelAnimationFrame(rafId));
  }

  /* ------------------------------------------------------------------------
     Bootstrap (Init WebGL 3D Scene first; fallback to Canvas 2D if unavailable)
     ------------------------------------------------------------------------ */
  if (window.HorizonScene3D) {
    state.scene3d = window.HorizonScene3D.init({
      canvas: $("#horizon-3d-canvas"),
      reducedMotion,
      onInteract: (message) => showToast(message)
    });
    if (state.scene3d) {
      document.body.classList.add("has-webgl-3d");
    }
  }

  initProfileAndClock();
  renderStages();
  renderSocials();
  renderProjects();
  bindProjectsEvents();
  renderThoughts();
  bindThoughtsEvents();
  initDrawers();
  initPointerPhysics();
  if (!state.scene3d) {
    initGravityCanvas();
  }
})();
