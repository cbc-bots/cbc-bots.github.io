/**
 * AAA Game Start-Screen UI Controller for 陌上 (Web / GitHub Pages ONLY!)
 * Completely skipped inside the native desktop wallpaper host (moshang.local / WebView2).
 */
(function () {
  "use strict";

  const isDesktopWallpaper =
    window.location.hostname === "moshang.local" ||
    Boolean(window.chrome && window.chrome.webview);

  const hud = document.getElementById("game-hud");
  const bgLayer = document.getElementById("cosmic-bg-layer");
  const data = window.SITE_DATA;
  if (isDesktopWallpaper || !hud || !data) return;

  // Reveal fixed background "陌上" + game start menu only in web browsers / GitHub Pages
  if (bgLayer) bgLayer.hidden = false;
  hud.hidden = false;

  // Non-blocking sci-fi display font load (never blocks initial paint or runs on desktop wallpaper)
  const fontLink = document.createElement("link");
  fontLink.rel = "stylesheet";
  fontLink.href =
    "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=ZCOOL+QingKe+HuangYou&display=swap";
  document.head.appendChild(fontLink);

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
  function showToast(msg) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-visible"), 2800);
  }

  const state = {
    activePanel: null,
    activeStage: 3,
    projectFilter: "全部",
    expandedProjects: new Set(),
    articlesTab: "essays",
    readingEssayId: null,
    hudHidden: false,
    menuFocusIdx: -1
  };

  /* ------------------------------------------------------------------------
     1. Profile Panel (Bio + 4-Stage Trajectory + 5 Reserved Social Channels)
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

  function renderProfile() {
    $("#bio-manifesto").textContent = data.profile.manifesto;

    const track = $("#stage-track");
    track.innerHTML = data.stages
      .map(
        (st, i) => `
          <button type="button" class="stage-node ${i === state.activeStage ? "is-active" : ""}" role="tab" aria-selected="${i === state.activeStage}" data-stage="${i}">
            <span class="stage-num">${escapeHtml(st.index)}</span>
            <span class="stage-label">${escapeHtml(st.label)}</span>
          </button>
        `
      )
      .join("");

    const active = data.stages[state.activeStage];
    $("#stage-code").textContent = active.code;
    $("#stage-quote").textContent = active.quote;

    const list = $("#social-list");
    list.innerHTML = data.socials
      .map((item) => {
        const isLive = Boolean(item.url && item.url.trim());
        const tag = isLive ? "a" : "button";
        const attrs = isLive
          ? `href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer"`
          : `type="button" data-reserved-social="${escapeHtml(item.name)}"`;
        return `
          <${tag} class="social-card" ${attrs}>
            <span class="social-icon" aria-hidden="true">${getSocialIcon(item.id)}</span>
            <span>
              <span class="social-name">${escapeHtml(item.name)}</span>
              <span class="social-role" style="display:block">${escapeHtml(item.role)}</span>
            </span>
            <span class="status-pill ${isLive ? "status-pill--live" : ""}">${isLive ? "VISIT ↗" : "待绑定"}</span>
          </${tag}>
        `;
      })
      .join("");
  }

  $("#panel-profile").addEventListener("click", (e) => {
    const st = e.target.closest("[data-stage]");
    if (st) {
      state.activeStage = Number(st.dataset.stage);
      renderProfile();
      return;
    }
    const soc = e.target.closest("[data-reserved-social]");
    if (soc) {
      showToast(`「${soc.dataset.reservedSocial}」社媒位已预留 — 在 data.js 填入链接即可直达`);
    }
  });

  /* ------------------------------------------------------------------------
     2. Portfolio Panel (GitHub @cbc-bots + Filterable Projects)
     ------------------------------------------------------------------------ */
  function renderPortfolio() {
    const { profile, projects } = data;
    const hasGh = Boolean(profile.githubUrl && profile.githubUrl.trim());
    $("#github-banner").innerHTML = `
      <div>
        <div class="github-title">${hasGh ? `GitHub · @${escapeHtml(profile.githubHandle || "cbc-bots")}` : "GitHub 主页待绑定"}</div>
        <div class="github-sub">${hasGh ? "查看全部开源仓库与代码提交" : "在 data.js 填入 githubUrl 即可激活"}</div>
      </div>
      ${
        hasGh
          ? `<a class="ghost-btn" href="${escapeHtml(profile.githubUrl)}" target="_blank" rel="noopener noreferrer">访问主页 ↗</a>`
          : ""
      }
    `;

    const cats = ["全部", ...Array.from(new Set(projects.map((p) => p.tag)))];
    $("#project-filters").innerHTML = cats
      .map(
        (c) => `
          <button type="button" class="filter-pill ${c === state.projectFilter ? "is-active" : ""}" data-filter="${escapeHtml(c)}" role="tab" aria-selected="${c === state.projectFilter}">
            ${escapeHtml(c)}
          </button>
        `
      )
      .join("");

    const visible = state.projectFilter === "全部" ? projects : projects.filter((p) => p.tag === state.projectFilter);
    $("#project-list").innerHTML = visible
      .map((proj) => {
        const exp = state.expandedProjects.has(proj.id);
        const hasRepo = Boolean(proj.repoUrl && proj.repoUrl.trim());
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
            ${exp ? `<div class="project-details">${escapeHtml(proj.details)}</div>` : ""}
            <div class="project-actions">
              <button type="button" class="ghost-btn" data-toggle-proj="${escapeHtml(proj.id)}" aria-expanded="${exp}">
                ${exp ? "收起详情 ↑" : "架构与动机 ↓"}
              </button>
              ${
                hasRepo
                  ? `<a class="ghost-btn" href="${escapeHtml(proj.repoUrl)}" target="_blank" rel="noopener noreferrer">Repo ↗</a>`
                  : `<button type="button" class="ghost-btn" data-reserved-repo="${escapeHtml(proj.name)}">绑定 Repo</button>`
              }
            </div>
          </article>
        `;
      })
      .join("");
  }

  $("#panel-portfolio").addEventListener("click", (e) => {
    const f = e.target.closest("[data-filter]");
    if (f) {
      state.projectFilter = f.dataset.filter;
      renderPortfolio();
      return;
    }
    const t = e.target.closest("[data-toggle-proj]");
    if (t) {
      const id = t.dataset.toggleProj;
      if (state.expandedProjects.has(id)) state.expandedProjects.delete(id);
      else state.expandedProjects.add(id);
      renderPortfolio();
      return;
    }
    const r = e.target.closest("[data-reserved-repo]");
    if (r) showToast(`「${r.dataset.reservedRepo}」为示例占位 — 可在 data.js 替换为真实项目`);
  });

  /* ------------------------------------------------------------------------
     3. Articles Panel (Essays + Sparks + Inline Reader)
     ------------------------------------------------------------------------ */
  function renderArticles() {
    $("#essays-count").textContent = String(data.essays.length).padStart(2, "0");
    $("#sparks-count").textContent = String(data.sparks.length).padStart(2, "0");

    $("#essays-panel").innerHTML = data.essays
      .map(
        (es) => `
          <button type="button" class="essay-card" data-open-essay="${escapeHtml(es.id)}">
            <div class="essay-meta">${escapeHtml(es.date)} · ${escapeHtml(es.readTime)} · ${escapeHtml(es.tag)}</div>
            <h3 class="essay-title">${escapeHtml(es.title)}</h3>
            <p class="essay-summary">${escapeHtml(es.summary)}</p>
            <span class="essay-cue">展开阅读全文 →</span>
          </button>
        `
      )
      .join("");

    $("#sparks-panel").innerHTML = data.sparks
      .map(
        (sp) => `
          <article class="spark-card">
            <div class="spark-head">
              <span>${escapeHtml(sp.tag)}</span>
              <span>${escapeHtml(sp.date)}</span>
            </div>
            <p class="spark-text">${escapeHtml(sp.content)}</p>
          </article>
        `
      )
      .join("");

    syncArticlesView();
  }

  function syncArticlesView() {
    const isReading = Boolean(state.readingEssayId);
    $("#articles-list-view").hidden = isReading;
    $("#essay-reader").hidden = !isReading;

    if (isReading) {
      const es = data.essays.find((x) => x.id === state.readingEssayId);
      if (es) {
        $("#essay-reader-content").innerHTML = `
          <div class="essay-meta">${escapeHtml(es.date)} · ${escapeHtml(es.readTime)} · ${escapeHtml(es.tag)}</div>
          <h3>${escapeHtml(es.title)}</h3>
          ${es.body.map((p) => `<p>${escapeHtml(p)}</p>`).join("")}
        `;
        $("#panel-articles .panel-body").scrollTop = 0;
      }
      return;
    }

    $$("[data-articles-tab]").forEach((btn) => {
      const active = btn.dataset.articlesTab === state.articlesTab;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    $("#essays-panel").hidden = state.articlesTab !== "essays";
    $("#sparks-panel").hidden = state.articlesTab !== "sparks";
  }

  $("#panel-articles").addEventListener("click", (e) => {
    const tab = e.target.closest("[data-articles-tab]");
    if (tab) {
      state.articlesTab = tab.dataset.articlesTab;
      syncArticlesView();
      return;
    }
    const es = e.target.closest("[data-open-essay]");
    if (es) {
      state.readingEssayId = es.dataset.openEssay;
      syncArticlesView();
      return;
    }
    if (e.target.closest("#essay-back-btn")) {
      state.readingEssayId = null;
      syncArticlesView();
    }
  });

  /* ------------------------------------------------------------------------
     4. Game Start Menu Panel Manager + HUD Toggle + Keyboard Navigation
     ------------------------------------------------------------------------ */
  const panelMap = {
    profile: "#panel-profile",
    portfolio: "#panel-portfolio",
    articles: "#panel-articles"
  };

  function openPanel(name) {
    if (!panelMap[name]) return;
    if (state.hudHidden) setHudHidden(false);

    Object.entries(panelMap).forEach(([k, sel]) => {
      const el = $(sel);
      const active = k === name;
      el.classList.toggle("is-open", active);
      el.setAttribute("aria-hidden", String(!active));
    });

    $$(".menu-bar").forEach((btn) => {
      const active = btn.dataset.openPanel === name;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-expanded", String(active));
    });

    const bd = $("#panel-backdrop");
    bd.hidden = false;
    requestAnimationFrame(() => bd.classList.add("is-visible"));
    state.activePanel = name;
  }

  function closePanel() {
    if (!state.activePanel) return;
    Object.values(panelMap).forEach((sel) => {
      const el = $(sel);
      el.classList.remove("is-open");
      el.setAttribute("aria-hidden", "true");
    });
    $$(".menu-bar").forEach((btn) => {
      btn.classList.remove("is-active");
      btn.setAttribute("aria-expanded", "false");
    });
    const bd = $("#panel-backdrop");
    bd.classList.remove("is-visible");
    setTimeout(() => {
      if (!state.activePanel) bd.hidden = true;
    }, 360);
    state.activePanel = null;
    state.readingEssayId = null;
    syncArticlesView();
  }

  function setHudHidden(hidden) {
    state.hudHidden = Boolean(hidden);
    if (state.hudHidden && state.activePanel) closePanel();
    hud.classList.toggle("is-hud-hidden", state.hudHidden);
    $("#hud-toggle-label").textContent = state.hudHidden ? "显示菜单" : "隐藏界面";
  }

  hud.addEventListener("click", (e) => {
    const opener = e.target.closest("[data-open-panel]");
    if (opener) {
      const target = opener.dataset.openPanel;
      if (state.activePanel === target) closePanel();
      else openPanel(target);
      return;
    }
    if (e.target.closest("[data-close-panel]") || e.target.id === "panel-backdrop") {
      closePanel();
      return;
    }
    if (e.target.closest("#hud-toggle-btn")) {
      setHudHidden(!state.hudHidden);
    }
  });

  // Game-style keyboard navigation (Up/Down/Enter, 1-3, H, Esc)
  const menuBars = $$(".menu-bar");
  document.addEventListener("keydown", (e) => {
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;

    if (e.key === "Escape") {
      if (state.activePanel === "articles" && state.readingEssayId) {
        state.readingEssayId = null;
        syncArticlesView();
      } else if (state.activePanel) {
        closePanel();
      } else if (state.hudHidden) {
        setHudHidden(false);
      }
      return;
    }

    if (e.key === "h" || e.key === "H") {
      setHudHidden(!state.hudHidden);
      return;
    }
    if (e.key === "1") { openPanel("profile"); return; }
    if (e.key === "2") { openPanel("portfolio"); return; }
    if (e.key === "3") { openPanel("articles"); return; }

    if (!state.activePanel && !state.hudHidden && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault();
      const dir = e.key === "ArrowDown" ? 1 : -1;
      state.menuFocusIdx = (state.menuFocusIdx + dir + menuBars.length) % menuBars.length;
      menuBars[state.menuFocusIdx].focus();
    }
  });

  renderProfile();
  renderPortfolio();
  renderArticles();
})();
