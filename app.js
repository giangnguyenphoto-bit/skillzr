(() => {
  const catalog = window.SKILLS_CATALOG;
  if (!catalog) return;

  const { groups, skills, sources, total } = catalog;

  // Curated hero preview tabs showing real skills from the 4 main workflows
  const PREVIEW_TABS = [
    {
      id: "video",
      label: "Dựng video & CapCut",
      ids: [183, 184, 185, 6, 13],
    },
    {
      id: "drama",
      label: "Phim ngắn AI",
      ids: [46, 69, 88, 99, 122],
    },
    {
      id: "marketing",
      label: "Growth & Marketing",
      ids: [207, 208, 209, 148, 200],
    },
    {
      id: "system",
      label: "Hệ thống & UI",
      ids: [206, 186, 180, 173, 166],
    },
  ];

  // 4 operational pillars spanning all 16 groups cleanly (paired by height for balanced rhythm)
  const PILLARS = [
    {
      title: "Dựng video thực tế, CapCut và 3D",
      desc: "Tự động cắt nói vấp bằng Whisper tiếng Việt, chèn B-roll, hiệu ứng talking-head, hoạt hình 3D và xuất thẳng dự án CapCut Desktop.",
      groupIds: [1, 11],
    },
    {
      title: "Marketing, Growth, SEO, CRO và 3C",
      desc: "Kết hợp Marketing Skills (53), Boring Marketing (32), Masterplan Agent 3C (19) và Last30Days (1) từ nghiên cứu đa kênh 30 ngày đến tối ưu chuyển đổi và RevOps.",
      groupIds: [8, 13, 15, 16],
    },
    {
      title: "Xưởng phim ngắn AI, biên kịch và đạo diễn",
      desc: "Đầy đủ chuỗi sản xuất từ phân tích tiểu thuyết, viết kịch bản nhịp 15 giây, phân cảnh 3D previs đến viết prompt cho Seedance, MiniMax H3, Kling, Vidu và ComfyUI.",
      groupIds: [2, 3, 4, 5, 6, 7],
    },
    {
      title: "Tài liệu, slide, giao diện và điều phối Swarm",
      desc: "Đồng bộ Google Docs/Drive, tạo bộ slide thuyết trình, khử mùi AI cho giao diện bằng unslop và điều phối nhiều agent chạy song song.",
      groupIds: [9, 10, 12, 14],
    },
  ];

  const ICON_COPY =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
  const ICON_CHECK =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

  const groupMap = new Map(groups.map((g) => [g.id, g]));
  const skillMap = new Map(skills.map((s) => [s.id, s]));

  // Normalize Vietnamese diacritics for forgiving instant search
  const fold = (value) =>
    String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .toLowerCase();

  const indexedSkills = skills.map((s) => ({
    ...s,
    _haystack: fold(
      `${s.code} ${s.name} ${s.command} ${s.groupName} ${s.groupShort} ${s.subgroup || ""} ${s.sourceSublabel} ${s.description} ${s.example}`
    ),
  }));

  const escapeHtml = (str) =>
    String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  // Clipboard helper with subtle toast feedback
  let toastTimer = null;
  const toastEl = document.getElementById("toast");
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("is-visible");
    }, 2000);
  }

  async function copyText(text, buttonEl, toastLabel) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      if (buttonEl && buttonEl.classList.contains("copy-btn")) {
        const original = buttonEl.innerHTML;
        buttonEl.classList.add("is-copied");
        buttonEl.innerHTML = `${ICON_CHECK}<span>Đã chép</span>`;
        setTimeout(() => {
          buttonEl.classList.remove("is-copied");
          buttonEl.innerHTML = original;
        }, 1500);
      }
      showToast(toastLabel || `Đã sao chép ${text}`);
    } catch {
      showToast("Không thể truy cập clipboard trên trình duyệt này");
    }
  }

  // =========================================================================
  // 1. Hero Interactive Command Preview
  // =========================================================================

  let activePreviewTab = PREVIEW_TABS[0].id;
  const previewTabsEl = document.getElementById("preview-tabs");
  const previewListEl = document.getElementById("preview-list");

  function renderPreviewTabs() {
    if (!previewTabsEl) return;
    previewTabsEl.innerHTML = PREVIEW_TABS.map(
      (tab) =>
        `<button type="button" class="preview-tab" role="tab" aria-selected="${tab.id === activePreviewTab}" data-tab="${tab.id}">${escapeHtml(tab.label)}</button>`
    ).join("");
  }

  function renderPreviewList() {
    if (!previewListEl) return;
    const current = PREVIEW_TABS.find((t) => t.id === activePreviewTab) || PREVIEW_TABS[0];
    const items = current.ids.map((id) => skillMap.get(id)).filter(Boolean);
    previewListEl.innerHTML = items
      .map((s) => {
        const cmdParts = s.command.startsWith("/")
          ? `<span class="preview-cmd-slash">/</span>${escapeHtml(s.command.slice(1))}`
          : escapeHtml(s.command);
        return `
          <div class="preview-row">
            <span class="preview-code tabular">${s.code}</span>
            <span class="preview-cmd">${cmdParts}</span>
            <span class="preview-desc">${escapeHtml(s.description)}</span>
            <button type="button" class="copy-btn" data-copy-example="${s.id}" aria-label="Sao chép lệnh mẫu ${escapeHtml(s.name)}">
              ${ICON_COPY}<span>Chép mẫu</span>
            </button>
          </div>
        `;
      })
      .join("");
  }

  previewTabsEl?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-tab]");
    if (!btn) return;
    activePreviewTab = btn.dataset.tab;
    renderPreviewTabs();
    renderPreviewList();
  });

  // =========================================================================
  // 2. Distribution Chart (14 Groups) — 1 Accent on Leading Group
  // =========================================================================

  const barChartEl = document.getElementById("bar-chart");
  function renderBarChart() {
    if (!barChartEl) return;
    const maxCount = Math.max(...groups.map((g) => g.count));
    const sorted = [...groups].sort((a, b) => b.count - a.count || a.id - b.id);

    barChartEl.innerHTML = sorted
      .map((g) => {
        const pct = Math.max(3, Math.round((g.count / maxCount) * 100));
        const isTop = g.count === maxCount;
        return `
          <button type="button" class="bar-row${isTop ? " is-top" : ""}" data-jump-group="${g.id}" title="Lọc Nhóm ${g.code}: ${escapeHtml(g.name)} (${g.count} skills)">
            <span class="bar-code tabular">${g.code}</span>
            <span class="bar-name">${escapeHtml(g.shortName)}</span>
            <span class="bar-track" aria-hidden="true">
              <span class="bar-fill" style="width:${pct}%"></span>
            </span>
            <span class="bar-count tabular">${g.count}</span>
          </button>
        `;
      })
      .join("");
  }

  // =========================================================================
  // 3. Four Operational Pillars covering all 14 Groups
  // =========================================================================

  const pillarsEl = document.getElementById("pillars-grid");
  function renderPillars() {
    if (!pillarsEl) return;
    pillarsEl.innerHTML = PILLARS.map((pillar) => {
      const subGroups = pillar.groupIds.map((id) => groupMap.get(id)).filter(Boolean);
      const sum = subGroups.reduce((acc, g) => acc + g.count, 0);
      return `
        <article class="pillar-card">
          <div class="pillar-head">
            <h3 class="pillar-title">${escapeHtml(pillar.title)}</h3>
            <span class="pillar-count tabular">${sum} skills</span>
          </div>
          <p class="pillar-desc">${escapeHtml(pillar.desc)}</p>
          <div class="pillar-groups">
            ${subGroups
              .map(
                (g) => `
              <button type="button" class="pillar-group-btn" data-jump-group="${g.id}">
                <span class="pg-code tabular">${g.code}</span>
                <span class="pg-name">${escapeHtml(g.shortName)}</span>
                <span class="pg-count tabular">${g.count}</span>
              </button>
            `
              )
              .join("")}
          </div>
        </article>
      `;
    }).join("");
  }

  // =========================================================================
  // 4. Full Interactive 206-Skill Catalog
  // =========================================================================

  const state = {
    groupId: "all",
    sourceKey: "all",
    query: "",
    view: "table",
    selectedId: null,
    limit: 40,
  };

  const sidebarGroupsEl = document.getElementById("sidebar-groups");
  const sidebarSourcesEl = document.getElementById("sidebar-sources");
  const mobileGroupSelect = document.getElementById("mobile-group-select");
  const searchInput = document.getElementById("catalog-search");
  const searchClear = document.getElementById("search-clear");
  const resultCountEl = document.getElementById("result-count");
  const groupBannerEl = document.getElementById("group-banner");
  const groupBannerTitle = document.getElementById("group-banner-title");
  const groupBannerDesc = document.getElementById("group-banner-desc");
  const tableWrap = document.getElementById("skills-table-wrap");
  const tableBody = document.getElementById("skills-tbody");
  const cardsEl = document.getElementById("skills-cards");
  const emptyStateEl = document.getElementById("empty-state");
  const catalogMoreEl = document.getElementById("catalog-more");
  const catalogMoreMeta = document.getElementById("catalog-more-meta");
  const showMoreBtn = document.getElementById("show-more-btn");
  const showAllBtn = document.getElementById("show-all-btn");

  const SOURCE_FILTERS = [
    { key: "all", label: "Tất cả", count: total },
    { key: "custom", label: "Custom", count: sources.custom },
    { key: "plugin", label: "Plugin", count: sources.plugin },
    { key: "builtin", label: "Built-in", count: sources.builtin },
  ];

  function renderSidebar() {
    if (sidebarSourcesEl) {
      sidebarSourcesEl.innerHTML = SOURCE_FILTERS.map(
        (sf) => `
        <button type="button" class="source-pill" data-source="${sf.key}" aria-pressed="${state.sourceKey === sf.key}">
          <span>${sf.label}</span>
          <span class="mono">${sf.count}</span>
        </button>
      `
      ).join("");
    }

    if (sidebarGroupsEl) {
      const allBtn = `
        <button type="button" class="filter-row" data-group="all" aria-pressed="${state.groupId === "all"}">
          <span class="f-code">00</span>
          <span class="f-name">Tất cả ${groups.length} nhóm</span>
          <span class="f-count tabular">${total}</span>
        </button>
      `;
      const groupBtns = groups
        .map(
          (g) => `
        <button type="button" class="filter-row" data-group="${g.id}" aria-pressed="${String(state.groupId) === String(g.id)}">
          <span class="f-code tabular">${g.code}</span>
          <span class="f-name">${escapeHtml(g.shortName)}</span>
          <span class="f-count tabular">${g.count}</span>
        </button>
      `
        )
        .join("");
      sidebarGroupsEl.innerHTML = allBtn + groupBtns;
    }

    if (mobileGroupSelect && mobileGroupSelect.options.length === 0) {
      const optAll = document.createElement("option");
      optAll.value = "all";
      optAll.textContent = `Tất cả ${groups.length} nhóm (${total})`;
      mobileGroupSelect.appendChild(optAll);
      for (const g of groups) {
        const opt = document.createElement("option");
        opt.value = String(g.id);
        opt.textContent = `${g.code}. ${g.shortName} (${g.count})`;
        mobileGroupSelect.appendChild(opt);
      }
    }
    if (mobileGroupSelect) {
      mobileGroupSelect.value = String(state.groupId);
    }
  }

  function getFilteredSkills() {
    const q = fold(state.query.trim());
    const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
    return indexedSkills.filter((s) => {
      if (state.groupId !== "all" && String(s.groupId) !== String(state.groupId)) {
        return false;
      }
      if (state.sourceKey !== "all" && s.sourceKey !== state.sourceKey) {
        return false;
      }
      if (tokens.length > 0 && !tokens.every((t) => s._haystack.includes(t))) {
        return false;
      }
      return true;
    });
  }

  function formatCommandMarkup(skill) {
    if (skill.command.startsWith("/")) {
      return `<span class="slash">/</span>${escapeHtml(skill.command.slice(1))}`;
    }
    return escapeHtml(skill.name);
  }

  function renderCatalog() {
    const filtered = getFilteredSkills();
    const visible = filtered.slice(0, state.limit);

    if (resultCountEl) {
      resultCountEl.textContent = `${filtered.length} / ${total} skills`;
    }

    if (searchClear) {
      searchClear.hidden = state.query.length === 0;
    }

    // Group context banner when a single group is selected
    if (groupBannerEl && groupBannerTitle && groupBannerDesc) {
      if (state.groupId !== "all") {
        const g = groupMap.get(Number(state.groupId));
        if (g) {
          groupBannerEl.hidden = false;
          groupBannerTitle.textContent = `Nhóm ${g.code}: ${g.name} (${g.count} skills)`;
          groupBannerDesc.textContent = g.description || "";
        }
      } else {
        groupBannerEl.hidden = true;
      }
    }

    // Empty state
    if (filtered.length === 0) {
      tableWrap.hidden = true;
      cardsEl.hidden = true;
      emptyStateEl.hidden = false;
      catalogMoreEl.hidden = true;
      return;
    }

    emptyStateEl.hidden = true;

    if (state.view === "table") {
      tableWrap.hidden = false;
      cardsEl.hidden = true;
      tableBody.innerHTML = visible
        .map((s) => {
          const isSelected = state.selectedId === s.id;
          const metaParts = [
            `Nhóm ${String(s.groupId).padStart(2, "0")}`,
            s.subgroup || s.sourceSublabel,
          ];
          return `
            <tr class="skill-tr${isSelected ? " is-selected" : ""}" data-skill-row="${s.id}">
              <td class="cell-code tabular">${s.code}</td>
              <td>
                <button type="button" class="skill-name-btn" data-copy-cmd="${s.id}" title="Sao chép lệnh ${escapeHtml(s.command)}">
                  ${formatCommandMarkup(s)}
                </button>
                <div class="skill-meta-line">${escapeHtml(metaParts.join(" · "))}</div>
              </td>
              <td>
                <p class="skill-desc-text">${escapeHtml(s.description)}</p>
                <div class="skill-example-box${s.isAutoTrigger ? " is-auto" : ""}">${escapeHtml(s.example)}</div>
              </td>
              <td>
                <button type="button" class="copy-btn" data-copy-example="${s.id}" aria-label="Sao chép ví dụ cho ${escapeHtml(s.name)}">
                  ${ICON_COPY}<span>${s.isAutoTrigger ? "Chép tên" : "Chép mẫu"}</span>
                </button>
              </td>
            </tr>
          `;
        })
        .join("");
    } else {
      tableWrap.hidden = true;
      cardsEl.hidden = false;
      cardsEl.innerHTML = visible
        .map((s) => {
          const metaText = `${s.sourceSublabel} · Nhóm ${String(s.groupId).padStart(2, "0")}`;
          return `
            <article class="skill-card" data-skill-row="${s.id}">
              <div>
                <div class="skill-card-head">
                  <button type="button" class="skill-name-btn" data-copy-cmd="${s.id}" title="Sao chép lệnh ${escapeHtml(s.command)}">
                    ${formatCommandMarkup(s)}
                  </button>
                  <span class="cell-code tabular">${s.code}</span>
                </div>
                <div class="skill-meta-line">${escapeHtml(metaText)}</div>
                <p class="skill-desc-text" style="margin-top: 10px;">${escapeHtml(s.description)}</p>
                <div class="skill-example-box${s.isAutoTrigger ? " is-auto" : ""}">${escapeHtml(s.example)}</div>
              </div>
              <div class="skill-card-footer">
                <span class="skill-meta-line" style="margin-top:0;">${escapeHtml(s.groupShort)}</span>
                <button type="button" class="copy-btn" data-copy-example="${s.id}">
                  ${ICON_COPY}<span>${s.isAutoTrigger ? "Chép tên" : "Chép mẫu"}</span>
                </button>
              </div>
            </article>
          `;
        })
        .join("");
    }

    // Pagination bar
    if (filtered.length > visible.length) {
      catalogMoreEl.hidden = false;
      catalogMoreMeta.textContent = `Đang hiển thị ${visible.length} / ${filtered.length} skills`;
    } else {
      catalogMoreEl.hidden = true;
    }
  }

  function jumpToGroup(groupId) {
    state.groupId = String(groupId);
    state.limit = 40;
    renderSidebar();
    renderCatalog();
    document.getElementById("danh-muc")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function resetFilters() {
    state.groupId = "all";
    state.sourceKey = "all";
    state.query = "";
    state.limit = 40;
    if (searchInput) searchInput.value = "";
    renderSidebar();
    renderCatalog();
  }

  // Event delegation for clicks across page
  document.addEventListener("click", (e) => {
    const jumpBtn = e.target.closest("[data-jump-group]");
    if (jumpBtn) {
      jumpToGroup(jumpBtn.dataset.jumpGroup);
      return;
    }

    const groupBtn = e.target.closest("[data-group]");
    if (groupBtn) {
      state.groupId = groupBtn.dataset.group;
      state.limit = 40;
      renderSidebar();
      renderCatalog();
      return;
    }

    const srcBtn = e.target.closest("[data-source]");
    if (srcBtn) {
      state.sourceKey = srcBtn.dataset.source;
      state.limit = 40;
      renderSidebar();
      renderCatalog();
      return;
    }

    const copyCmdBtn = e.target.closest("[data-copy-cmd]");
    if (copyCmdBtn) {
      const s = skillMap.get(Number(copyCmdBtn.dataset.copyCmd));
      if (s) {
        state.selectedId = s.id;
        renderCatalog();
        copyText(s.command, null, `Đã sao chép lệnh ${s.command}`);
      }
      return;
    }

    const copyExBtn = e.target.closest("[data-copy-example]");
    if (copyExBtn) {
      const s = skillMap.get(Number(copyExBtn.dataset.copyExample));
      if (s) {
        const payload = s.isAutoTrigger ? s.primaryName : s.example;
        copyText(payload, copyExBtn, `Đã sao chép mẫu cho ${s.primaryName}`);
      }
      return;
    }

    const quickCmdChip = e.target.closest("[data-quick-cmd]");
    if (quickCmdChip) {
      const cmd = quickCmdChip.dataset.quickCmd;
      copyText(cmd, null, `Đã sao chép lệnh ${cmd}`);
      return;
    }

    const viewBtn = e.target.closest("[data-view]");
    if (viewBtn) {
      state.view = viewBtn.dataset.view;
      document.querySelectorAll("[data-view]").forEach((el) => {
        el.setAttribute("aria-pressed", String(el.dataset.view === state.view));
      });
      renderCatalog();
      return;
    }
  });

  mobileGroupSelect?.addEventListener("change", (e) => {
    state.groupId = e.target.value;
    state.limit = 40;
    renderSidebar();
    renderCatalog();
  });

  searchInput?.addEventListener("input", (e) => {
    state.query = e.target.value;
    state.limit = 40;
    renderCatalog();
  });

  searchClear?.addEventListener("click", () => {
    state.query = "";
    if (searchInput) {
      searchInput.value = "";
      searchInput.focus();
    }
    renderCatalog();
  });

  document.getElementById("reset-group-btn")?.addEventListener("click", resetFilters);
  document.getElementById("empty-reset-btn")?.addEventListener("click", resetFilters);

  showMoreBtn?.addEventListener("click", () => {
    state.limit += 50;
    renderCatalog();
  });

  showAllBtn?.addEventListener("click", () => {
    state.limit = total;
    renderCatalog();
  });

  // Top nav search shortcut & "/" keyboard focus
  function focusCatalogSearch() {
    document.getElementById("danh-muc")?.scrollIntoView({ behavior: "smooth", block: "start" });
    setTimeout(() => searchInput?.focus(), 220);
  }

  document.getElementById("nav-search-btn")?.addEventListener("click", focusCatalogSearch);

  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && document.activeElement !== searchInput && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) {
      e.preventDefault();
      focusCatalogSearch();
    } else if (e.key === "Escape" && document.activeElement === searchInput) {
      if (state.query) {
        state.query = "";
        searchInput.value = "";
        renderCatalog();
      } else {
        searchInput.blur();
      }
    }
  });

  // Mobile menu toggle
  const menuToggle = document.getElementById("menu-toggle");
  const mobileMenu = document.getElementById("mobile-menu");
  menuToggle?.addEventListener("click", () => {
    const open = mobileMenu.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(open));
  });
  mobileMenu?.addEventListener("click", (e) => {
    if (e.target.closest("a")) {
      mobileMenu.classList.remove("open");
      menuToggle?.setAttribute("aria-expanded", "false");
    }
  });

  // Initial render
  renderPreviewTabs();
  renderPreviewList();
  renderBarChart();
  renderPillars();
  renderSidebar();
  renderCatalog();
})();
