(() => {
  const DATA = window.LAM_DONG_DATA || {};
  const STORAGE_KEY = "lam_dong_vcyt_2026_state_v1";

  const SVG = {
    check: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
    chevronDown: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>',
    chevronUp: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><polyline points="18 15 12 9 6 15"/></svg>',
    sun: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>',
    moon: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
    arrowRight: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>'
  };

  const DEFAULT_STATE = {
    theme: "light",
    learned: {},
    masteredCards: {},
    masteredEssays: {},
    openCards: {},
    quizMode: "practice", // practice | exam
    quizGroup: "all",     // all | Kiến thức chung | Tiếng Anh A2
    quizAnswers: {},
    quizSubmitted: false,
    quizFilterWrong: false,
    cardIndex: 0,
    cardFlipped: false,
    dirGroup: "all",
    dirQuery: "",
    eiSubTab: "essay",    // essay | interview
    origSubTab: "split",  // split | matrix
    origDocId: "orig-luat-129",
    origQuery: "",
    origMobilePane: "original" // summary | original
  };

  let state = loadState();
  let timerInterval = null;
  let secondsLeft = 0;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_STATE };
      const parsed = JSON.parse(raw);
      return { ...DEFAULT_STATE, ...parsed };
    } catch {
      return { ...DEFAULT_STATE };
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }

  function escHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function stripHtml(html) {
    const tmp = document.createElement("div");
    tmp.innerHTML = html || "";
    return tmp.textContent || tmp.innerText || "";
  }

  function getAllStudyModules() {
    return [
      ...(DATA.vong1Modules || []),
      ...(DATA.vong2LawModules || []),
      ...(DATA.vong2LabModules || [])
    ];
  }

  // --- Theme ---
  function applyTheme(theme) {
    state.theme = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", state.theme);
    const label = document.getElementById("themeLabel");
    const iconSvg = document.getElementById("themeIconSvg");
    const mobileBtn = document.getElementById("themeToggleMobile");
    if (label) {
      label.textContent = state.theme === "dark" ? "Giao diện sáng" : "Giao diện tối";
    }
    if (iconSvg) {
      iconSvg.innerHTML = state.theme === "dark"
        ? '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>'
        : '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
    }
    if (mobileBtn) {
      mobileBtn.innerHTML = state.theme === "dark" ? SVG.sun : SVG.moon;
    }
    saveState();
  }

  // --- Progress ---
  function updateProgressUI() {
    const studyModules = getAllStudyModules();
    const essays = DATA.essayQuestions || [];
    const cards = DATA.interviewCards || [];
    const total = studyModules.length + essays.length + cards.length;

    const doneModules = studyModules.filter((m) => state.learned[m.id]).length;
    const doneEssays = essays.filter((e) => state.masteredEssays[e.id]).length;
    const doneCards = cards.filter((c) => state.masteredCards[c.id]).length;
    const doneTotal = doneModules + doneEssays + doneCards;

    const pct = total ? Math.round((doneTotal / total) * 100) : 0;
    const pctEl = document.getElementById("progressPercent");
    const barEl = document.getElementById("progressBar");
    const wrapEl = document.getElementById("progressBarWrap");
    const countEl = document.getElementById("progressCount");

    if (pctEl) pctEl.textContent = `${pct}%`;
    if (barEl) barEl.style.width = `${pct}%`;
    if (wrapEl) wrapEl.setAttribute("aria-valuenow", String(pct));
    if (countEl) countEl.textContent = `${doneTotal} / ${total} mục`;
  }

  // --- Tabs & Routing ---
  const VALID_TABS = new Set([
    "overview",
    "vong1",
    "vong2-law",
    "vong2-lab",
    "practice",
    "essay-interview",
    "directory",
    "originals"
  ]);

  let activeTab = "overview";

  function switchTab(tabId, updateHash = true) {
    if (!VALID_TABS.has(tabId)) tabId = "overview";
    activeTab = tabId;

    // Clear active search overlay when navigating
    const searchInput = document.getElementById("globalSearch");
    const searchSec = document.getElementById("searchResultsSection");
    if (searchSec && !searchSec.classList.contains("hidden")) {
      searchSec.classList.add("hidden");
      if (searchInput) searchInput.value = "";
      document.getElementById("clearSearchBtn")?.classList.add("hidden");
    }

    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabId);
    });

    VALID_TABS.forEach((id) => {
      const sec = document.getElementById(`tab-${id}`);
      if (sec) sec.classList.toggle("hidden", id !== tabId);
    });

    if (updateHash) {
      history.replaceState(null, "", `#${tabId}`);
    }

    closeMobileDrawer();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function closeMobileDrawer() {
    document.getElementById("sidebar")?.classList.remove("open");
    document.getElementById("sidebarBackdrop")?.classList.remove("open");
    document.getElementById("menuToggle")?.setAttribute("aria-expanded", "false");
  }

  // --- Render: Overview ---
  function renderOverview() {
    const el = document.getElementById("tab-overview");
    if (!el) return;
    const meta = DATA.examMeta;

    const v1Done = (DATA.vong1Modules || []).filter((m) => state.learned[m.id]).length;
    const v2LawDone = (DATA.vong2LawModules || []).filter((m) => state.learned[m.id]).length;
    const v2LabDone = (DATA.vong2LabModules || []).filter((m) => state.learned[m.id]).length;
    const essayDone = (DATA.essayQuestions || []).filter((e) => state.masteredEssays[e.id]).length;
    const cardDone = (DATA.interviewCards || []).filter((c) => state.masteredCards[c.id]).length;

    el.innerHTML = `
      <div class="page-hero">
        <div class="hero-top">
          <div>
            <h2 class="page-title">Ôn thi Viên chức Y tế tỉnh Lâm Đồng 2026</h2>
            <p class="page-lead">
              Tổng hợp chuẩn hóa theo Thông báo của Hội đồng thi tuyển viên chức Sở Y tế tỉnh Lâm Đồng (Kế hoạch <b>${escHtml(meta.planNumber)}</b> ngày ${escHtml(meta.planDate)}). Chuyên sâu cho vị trí <b>${escHtml(meta.targetPosition)}</b> cùng bảng tra cứu đủ <b>22 vị trí</b> toàn ngành.
            </p>
          </div>
          <a class="primary-btn" href="docs/TB_Danh_muc_tai_lieu_thi_tuyen_vien_chuc_Lam_Dong_2026.pdf" target="_blank" rel="noopener">
            Mở PDF thông báo gốc
          </a>
        </div>
        <div class="meta-strip">
          <span class="meta-tag">Vòng 1: Trắc nghiệm máy tính (đạt &ge; 50% mỗi phần)</span>
          <span class="meta-tag">Vòng 2: Viết 70% + Phỏng vấn 30%</span>
          <span class="meta-tag">50 câu trắc nghiệm • 12 đề tự luận • 20 thẻ vấn đáp</span>
        </div>
      </div>

      <div class="overview-grid">
        <div class="surface-card">
          <div class="card-title-row">
            <h3 class="card-title">Cấu trúc kỳ thi theo Thông báo Sở Y tế Lâm Đồng</h3>
          </div>
          <div class="round-list">
            <div class="round-row">
              <div class="round-row-head">
                <strong>Vòng 1 – Kiểm tra Kiến thức chung</strong>
                <span class="mono-code">60 câu / 60 phút</span>
              </div>
              <p>Luật Viên chức 129/2025/QH15 (Chương II, III, IV theo phạm vi), Nghị định 259/2026/NĐ-CP (Điều 24–27, 47–50, 55–60), Nghị quyết 72-NQ/TW (Phần II – Mục tiêu). Cần đúng <b>&ge; 30/60 câu</b>.</p>
            </div>
            <div class="round-row">
              <div class="round-row-head">
                <strong>Vòng 1 – Kiểm tra Tiếng Anh Bậc 2 (A2)</strong>
                <span class="mono-code">30 câu / 30 phút</span>
              </div>
              <p>Theo Khung năng lực ngoại ngữ Việt Nam (TT 33/2026/TT-BGDĐT). Cần đúng <b>&ge; 15/30 câu</b>, trừ trường hợp được miễn theo KH 1487/KH-SYT &amp; NĐ 259/2026/NĐ-CP.</p>
            </div>
            <div class="round-row">
              <div class="round-row-head">
                <strong>Vòng 2 – Thi viết Nghiệp vụ chuyên ngành</strong>
                <span class="mono-code">04 câu / 180 phút (70%)</span>
              </div>
              <p>Thang điểm 100. Phạm vi Kỹ thuật y hạng III (V.08.07.18): TT 02/2025/TT-BYT, TT 07/2014/TT-BYT, Luật KBCB 15/2023/QH15, QĐ 3336/QĐ-BYT (Chương IV) và TT 49/2018/TT-BYT.</p>
            </div>
            <div class="round-row">
              <div class="round-row-head">
                <strong>Vòng 2 – Phỏng vấn trực tiếp</strong>
                <span class="mono-code">02 câu / 30 phút (30%)</span>
              </div>
              <p>Tối đa 15 phút chuẩn bị, 30 phút phỏng vấn theo TT 24/2026/TT-BNV. Đánh giá tư duy, giao tiếp, xử lý tình huống, thái độ và năng lực nghề nghiệp.</p>
            </div>
          </div>
        </div>

        <div class="surface-card">
          <div class="card-title-row">
            <h3 class="card-title">Tính điểm Vòng 2 dự kiến</h3>
            <span class="mono-code">0.7W + 0.3I</span>
          </div>
          <p style="margin:0;font-size:13.5px;color:var(--text-secondary);">
            Áp dụng công thức tại khoản 2 Mục V Kế hoạch 1487/KH-SYT: làm tròn đến 02 chữ số thập phân.
          </p>
          <div class="calc-grid">
            <div class="field-group">
              <label for="calcWritten">Điểm thi viết (0–100)</label>
              <input type="number" id="calcWritten" min="0" max="100" step="0.5" value="75" />
            </div>
            <div class="field-group">
              <label for="calcInterview">Điểm phỏng vấn (0–100)</label>
              <input type="number" id="calcInterview" min="0" max="100" step="0.5" value="80" />
            </div>
          </div>
          <div class="calc-result">
            <div>
              <div style="font-size:13px;font-weight:600;">Tổng điểm Vòng 2</div>
              <div id="calcStatus" style="font-size:12.5px;color:var(--status-pass);font-weight:600;">Đủ ngưỡng tham chiếu (&ge; 50 điểm mỗi bài)</div>
            </div>
            <div id="calcTotal" class="calc-score mono-num">76.50</div>
          </div>
          <p class="calc-note">
            Lưu ý: Theo quy chế tuyển dụng viên chức, thí sinh cần đạt từ 50 điểm trở lên ở mỗi phần thi Vòng 2 để đủ điều kiện xét trúng tuyển từ cao xuống thấp.
          </p>
        </div>
      </div>

      <h3 class="section-heading">Lộ trình ôn tập nhanh theo học phần</h3>
      <div class="module-table">
        <div class="module-row" data-jump="vong1">
          <div class="module-row-info">
            <div class="module-row-title">1. Vòng 1 – Kiến thức chung &amp; Tiếng Anh Bậc 2 (A2)</div>
            <div class="module-row-sub">Luật 129/2025/QH15, Nghị định 259/2026/NĐ-CP, Nghị quyết 72-NQ/TW &amp; trọng tâm ngữ pháp A2</div>
          </div>
          <span class="tag-pill accent mono-num">${v1Done}/${(DATA.vong1Modules || []).length} đã học</span>
          ${SVG.arrowRight}
        </div>
        <div class="module-row" data-jump="vong2-law">
          <div class="module-row-info">
            <div class="module-row-title">2. Vòng 2 – Pháp luật Y tế, Chức danh &amp; Quy tắc ứng xử</div>
            <div class="module-row-sub">Thông tư 02/2025/TT-BYT (Điều 13), Thông tư 07/2014/TT-BYT, Luật KBCB 15/2023/QH15</div>
          </div>
          <span class="tag-pill accent mono-num">${v2LawDone}/${(DATA.vong2LawModules || []).length} đã học</span>
          ${SVG.arrowRight}
        </div>
        <div class="module-row" data-jump="vong2-lab">
          <div class="module-row-info">
            <div class="module-row-title">3. Vòng 2 – Chuyên môn Xét nghiệm (QĐ 3336 Chương IV &amp; TT 49/2018)</div>
            <div class="module-row-sub">Huyết thanh học nhóm máu (ABO/A1, H, Mia, hòa hợp 22°C–37°C–AHG) &amp; quản lý hoạt động xét nghiệm</div>
          </div>
          <span class="tag-pill accent mono-num">${v2LabDone}/${(DATA.vong2LabModules || []).length} đã học</span>
          ${SVG.arrowRight}
        </div>
        <div class="module-row" data-jump="practice">
          <div class="module-row-info">
            <div class="module-row-title">4. Phòng luyện Trắc nghiệm Vòng 1 (50 câu có chấm đạt 50%)</div>
            <div class="module-row-sub">30 câu Kiến thức chung + 20 câu Tiếng Anh A2 • Chế độ Luyện tập và Thi thử bấm giờ</div>
          </div>
          <span class="tag-pill mono-num">50 câu</span>
          ${SVG.arrowRight}
        </div>
        <div class="module-row" data-jump="essay-interview">
          <div class="module-row-info">
            <div class="module-row-title">5. Đề Tự luận 180 phút &amp; Thẻ Phỏng vấn tình huống Vòng 2</div>
            <div class="module-row-sub">Dàn ý 12 đề tự luận trọng tâm (${essayDone}/12) và 20 thẻ lật phỏng vấn (${cardDone}/20)</div>
          </div>
          <span class="tag-pill accent mono-num">${essayDone + cardDone}/32</span>
          ${SVG.arrowRight}
        </div>
        <div class="module-row" data-jump="directory">
          <div class="module-row-info">
            <div class="module-row-title">6. Bảng tra cứu Danh mục tài liệu toàn bộ 22 vị trí Sở Y tế Lâm Đồng</div>
            <div class="module-row-sub">Bác sĩ, Điều dưỡng, Hộ sinh, Kỹ thuật y (Xét nghiệm/Hình ảnh/PHCN), Dược, Dinh dưỡng, CTXH, Chuyên viên, Kế toán, CNTT</div>
          </div>
          <span class="tag-pill mono-num">22 vị trí</span>
          ${SVG.arrowRight}
        </div>
        <div class="module-row" data-jump="originals">
          <div class="module-row-info">
            <div class="module-row-title">7. Thư viện Luật gốc, tải file Markdown &amp; So sánh song song</div>
            <div class="module-row-sub">Đọc đối chiếu 2 cột (Tóm tắt ôn thi &harr; Nguyên văn luật gốc), tải 8 tệp .md và xem 5 bảng so sánh điểm dễ nhầm</div>
          </div>
          <span class="tag-pill accent mono-num">8 văn bản</span>
          ${SVG.arrowRight}
        </div>
      </div>
    `;

    // Bind calculator
    const wIn = document.getElementById("calcWritten");
    const iIn = document.getElementById("calcInterview");
    const updateCalc = () => {
      const w = Math.max(0, Math.min(100, parseFloat(wIn.value) || 0));
      const i = Math.max(0, Math.min(100, parseFloat(iIn.value) || 0));
      const total = w * 0.7 + i * 0.3;
      const totalEl = document.getElementById("calcTotal");
      const statusEl = document.getElementById("calcStatus");
      if (totalEl) totalEl.textContent = total.toFixed(2);
      if (statusEl) {
        if (w < 50 || i < 50) {
          statusEl.textContent = "Cảnh báo: Có phần thi dưới 50 điểm (nguy cơ không đạt điều kiện xét tuyển)";
          statusEl.style.color = "var(--status-fail)";
        } else {
          statusEl.textContent = "Đủ ngưỡng tham chiếu (>= 50 điểm mỗi bài thi)";
          statusEl.style.color = "var(--status-pass)";
        }
      }
    };
    wIn?.addEventListener("input", updateCalc);
    iIn?.addEventListener("input", updateCalc);

    el.querySelectorAll("[data-jump]").forEach((row) => {
      row.addEventListener("click", () => switchTab(row.dataset.jump));
    });
  }

  // --- Render: Study Section (reused for vong1, vong2-law, vong2-lab) ---
  function renderStudySection(containerId, title, lead, modules) {
    const el = document.getElementById(containerId);
    if (!el) return;

    const doneCount = modules.filter((m) => state.learned[m.id]).length;

    el.innerHTML = `
      <div class="page-hero">
        <div class="hero-top">
          <div>
            <h2 class="page-title">${escHtml(title)}</h2>
            <p class="page-lead">${escHtml(lead)}</p>
          </div>
          <span class="tag-pill accent mono-num">${doneCount} / ${modules.length} văn bản đã học</span>
        </div>
        <div class="doc-toolbar" style="margin-bottom:0">
          <div class="filter-row">
            <button class="outline-btn" type="button" data-expand-all="${containerId}">Mở toàn bộ</button>
            <button class="outline-btn" type="button" data-collapse-all="${containerId}">Thu gọn</button>
          </div>
        </div>
      </div>

      <div class="study-list">
        ${modules.map((m, idx) => {
          const isLearned = !!state.learned[m.id];
          const isOpen = state.openCards[m.id] !== undefined ? state.openCards[m.id] : idx === 0;
          return `
            <article class="study-card ${isLearned ? "learned" : ""}" id="mod-${m.id}">
              <div class="study-card-head" data-toggle-card="${m.id}" role="button" tabindex="0" aria-expanded="${isOpen}">
                <div>
                  <div class="study-card-meta">
                    <span class="mono-code">${escHtml(m.code)}</span>
                    <span class="tag-pill">${escHtml(m.category)}</span>
                  </div>
                  <h3 class="study-card-title">${escHtml(m.title)}</h3>
                  <p class="study-card-scope"><b>Phạm vi ôn tập:</b> ${escHtml(m.scope)}</p>
                </div>
                <div class="study-card-actions">
                  ${(DATA.originalDocs || []).some((d) => d.linkedModuleId === m.id) ? `
                    <button class="orig-link-btn" type="button" data-open-original="${m.id}">
                      So sánh luật gốc
                    </button>
                  ` : ""}
                  <button
                    class="done-toggle ${isLearned ? "is-done" : ""}"
                    type="button"
                    data-mark-learned="${m.id}"
                    aria-pressed="${isLearned}"
                  >
                    ${SVG.check}
                    <span>${isLearned ? "Đã học" : "Đánh dấu đã học"}</span>
                  </button>
                  <span class="icon-btn" aria-hidden="true">${isOpen ? SVG.chevronUp : SVG.chevronDown}</span>
                </div>
              </div>
              <div class="study-card-body ${isOpen ? "" : "hidden"}">
                <div class="prose-wrap">
                  <p style="color:var(--text-secondary);font-style:italic;">${escHtml(m.summary)}</p>
                  ${m.html}
                </div>
              </div>
            </article>
          `;
        }).join("")}
      </div>
    `;

    el.querySelectorAll("[data-toggle-card]").forEach((head) => {
      const handler = (e) => {
        if (e.target.closest("[data-mark-learned]") || e.target.closest("[data-open-original]")) return;
        const id = head.dataset.toggleCard;
        const curr = state.openCards[id] !== undefined ? state.openCards[id] : (modules[0]?.id === id);
        state.openCards[id] = !curr;
        saveState();
        renderStudySection(containerId, title, lead, modules);
      };
      head.addEventListener("click", handler);
      head.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handler(e);
        }
      });
    });

    el.querySelectorAll("[data-mark-learned]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = btn.dataset.markLearned;
        state.learned[id] = !state.learned[id];
        saveState();
        updateProgressUI();
        renderStudySection(containerId, title, lead, modules);
        renderOverview();
      });
    });

    el.querySelectorAll("[data-open-original]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const modId = btn.dataset.openOriginal;
        const match = (DATA.originalDocs || []).find((d) => d.linkedModuleId === modId);
        if (match) {
          state.origDocId = match.id;
          state.origSubTab = "split";
          saveState();
        }
        switchTab("originals");
        renderOriginals();
      });
    });

    el.querySelector(`[data-expand-all="${containerId}"]`)?.addEventListener("click", () => {
      modules.forEach((m) => { state.openCards[m.id] = true; });
      saveState();
      renderStudySection(containerId, title, lead, modules);
    });

    el.querySelector(`[data-collapse-all="${containerId}"]`)?.addEventListener("click", () => {
      modules.forEach((m) => { state.openCards[m.id] = false; });
      saveState();
      renderStudySection(containerId, title, lead, modules);
    });
  }

  // --- Render: Quiz (Vòng 1) ---
  function getFilteredQuiz() {
    const all = DATA.round1Quiz || [];
    if (state.quizGroup === "all") return all;
    return all.filter((q) => q.group === state.quizGroup);
  }

  function stopTimer() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function startTimer(questionsCount) {
    stopTimer();
    // 1 minute per question (matching 60q/60m and 30q/30m ratio)
    secondsLeft = questionsCount * 60;
    timerInterval = setInterval(() => {
      secondsLeft = Math.max(0, secondsLeft - 1);
      const timerEl = document.getElementById("quizTimer");
      if (timerEl) {
        const m = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
        const s = String(secondsLeft % 60).padStart(2, "0");
        timerEl.textContent = `${m}:${s}`;
        timerEl.classList.toggle("danger", secondsLeft <= 120);
      }
      if (secondsLeft === 0) {
        stopTimer();
        state.quizSubmitted = true;
        saveState();
        renderPractice();
      }
    }, 1000);
  }

  function renderPractice() {
    const el = document.getElementById("tab-practice");
    if (!el) return;
    const questions = getFilteredQuiz();
    const answeredCount = questions.filter((q) => state.quizAnswers[q.id] !== undefined).length;
    const correctCount = questions.filter((q) => state.quizAnswers[q.id] === q.answer).length;
    const pct = questions.length ? Math.round((correctCount / questions.length) * 100) : 0;

    const showResults = state.quizMode === "practice" ? false : state.quizSubmitted;
    const visibleQuestions = (state.quizFilterWrong && showResults)
      ? questions.filter((q) => state.quizAnswers[q.id] !== q.answer)
      : questions;

    const timerText = `${String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:${String(secondsLeft % 60).padStart(2, "0")}`;

    el.innerHTML = `
      <div class="page-hero">
        <h2 class="page-title">Luyện tập Trắc nghiệm Vòng 1</h2>
        <p class="page-lead">
          Ngân hàng <b>50 câu hỏi</b> bám sát phạm vi Vòng 1 Lâm Đồng 2026 (30 câu Kiến thức chung + 20 câu Tiếng Anh Bậc 2 / A2). Ngưỡng đạt Vòng 1 là đúng <b>&ge; 50%</b> mỗi phần thi.
        </p>
      </div>

      <div class="quiz-controls">
        <div class="filter-row" role="group" aria-label="Chọn phần thi">
          <button class="chip-btn ${state.quizGroup === "all" ? "active" : ""}" data-qgroup="all" type="button">Tất cả (50 câu)</button>
          <button class="chip-btn ${state.quizGroup === "Kiến thức chung" ? "active" : ""}" data-qgroup="Kiến thức chung" type="button">Kiến thức chung (30)</button>
          <button class="chip-btn ${state.quizGroup === "Tiếng Anh A2" ? "active" : ""}" data-qgroup="Tiếng Anh A2" type="button">Tiếng Anh A2 (20)</button>
        </div>
        <div class="filter-row" role="group" aria-label="Chọn chế độ">
          <button class="chip-btn ${state.quizMode === "practice" ? "active" : ""}" data-qmode="practice" type="button">Luyện tập (hiện đáp án ngay)</button>
          <button class="chip-btn ${state.quizMode === "exam" ? "active" : ""}" data-qmode="exam" type="button">Thi thử bấm giờ</button>
          <button class="outline-btn" id="resetQuizBtn" type="button">Làm lại</button>
        </div>
      </div>

      <div class="quiz-status-bar">
        <span class="mono-num">Đã chọn: <b>${answeredCount}/${questions.length}</b></span>
        ${state.quizMode === "exam" ? `
          <span id="quizTimer" class="timer-pill ${secondsLeft <= 120 ? "danger" : ""}">${timerText}</span>
          ${!state.quizSubmitted
            ? `<button class="primary-btn" id="submitExamBtn" type="button">Nộp bài &amp; Chấm điểm</button>`
            : `<button class="chip-btn ${state.quizFilterWrong ? "active" : ""}" id="toggleWrongBtn" type="button">Chỉ xem câu sai (${questions.length - correctCount})</button>`}
        ` : `
          <span class="mono-num">Đúng hiện tại: <b>${correctCount}/${answeredCount || 0}</b></span>
        `}
      </div>

      ${showResults ? `
        <div class="result-banner ${pct >= 50 ? "pass" : "fail"}">
          <div>
            <strong style="font-size:17px;">${pct >= 50 ? "ĐẠT NGƯỠNG VÒNG 1" : "CHƯA ĐẠT NGƯỠNG (CẦN >= 50%)"}</strong>
            <div style="font-size:14px;color:var(--text-secondary);">
              Bạn trả lời đúng <b class="mono-num">${correctCount}/${questions.length}</b> câu (<span class="mono-num">${pct}%</span>).
            </div>
          </div>
          <button class="primary-btn" id="retakeExamBtn" type="button">Thi lại lượt mới</button>
        </div>
      ` : ""}

      <div class="quiz-list">
        ${visibleQuestions.length === 0 ? `
          <div class="surface-card">Tuyệt vời — không có câu nào sai trong phần này.</div>
        ` : visibleQuestions.map((q, i) => {
          const picked = state.quizAnswers[q.id];
          const reveal = state.quizMode === "practice" ? picked !== undefined : state.quizSubmitted;
          return `
            <article class="quiz-card">
              <div class="quiz-q-head">
                <span class="mono-code">Câu ${i + 1}</span>
                <span class="tag-pill">${escHtml(q.group)} • ${escHtml(q.tag)}</span>
              </div>
              <p class="quiz-q-text">${escHtml(q.question)}</p>
              <div class="quiz-options">
                ${q.options.map((opt, idx) => {
                  const letter = ["A", "B", "C", "D"][idx];
                  let cls = "quiz-opt";
                  if (reveal) {
                    if (idx === q.answer) cls += " correct";
                    else if (picked === idx) cls += " wrong";
                  } else if (picked === idx) {
                    cls += " selected";
                  }
                  return `
                    <button
                      type="button"
                      class="${cls}"
                      data-pick-q="${q.id}"
                      data-pick-idx="${idx}"
                      ${reveal && state.quizMode === "practice" ? "disabled" : ""}
                      ${state.quizSubmitted ? "disabled" : ""}
                    >
                      <span class="opt-letter">${letter}.</span>
                      <span>${escHtml(opt)}</span>
                    </button>
                  `;
                }).join("")}
              </div>
              ${reveal ? `
                <div class="quiz-explain">
                  <strong>Giải thích:</strong> ${escHtml(q.explain)}
                </div>
              ` : ""}
            </article>
          `;
        }).join("")}
      </div>
    `;

    el.querySelectorAll("[data-qgroup]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.quizGroup = btn.dataset.qgroup;
        state.quizSubmitted = false;
        state.quizFilterWrong = false;
        if (state.quizMode === "exam") {
          startTimer(getFilteredQuiz().length);
        }
        saveState();
        renderPractice();
      });
    });

    el.querySelectorAll("[data-qmode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.quizMode = btn.dataset.qmode;
        state.quizSubmitted = false;
        state.quizFilterWrong = false;
        state.quizAnswers = {};
        if (state.quizMode === "exam") {
          startTimer(getFilteredQuiz().length);
        } else {
          stopTimer();
        }
        saveState();
        renderPractice();
      });
    });

    const resetAction = () => {
      state.quizAnswers = {};
      state.quizSubmitted = false;
      state.quizFilterWrong = false;
      if (state.quizMode === "exam") {
        startTimer(getFilteredQuiz().length);
      }
      saveState();
      renderPractice();
    };
    document.getElementById("resetQuizBtn")?.addEventListener("click", resetAction);
    document.getElementById("retakeExamBtn")?.addEventListener("click", resetAction);

    document.getElementById("submitExamBtn")?.addEventListener("click", () => {
      stopTimer();
      state.quizSubmitted = true;
      saveState();
      renderPractice();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    document.getElementById("toggleWrongBtn")?.addEventListener("click", () => {
      state.quizFilterWrong = !state.quizFilterWrong;
      saveState();
      renderPractice();
    });

    el.querySelectorAll("[data-pick-q]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const qid = btn.dataset.pickQ;
        const idx = Number(btn.dataset.pickIdx);
        state.quizAnswers[qid] = idx;
        saveState();
        renderPractice();
      });
    });
  }

  // --- Render: Essay & Interview (Vòng 2) ---
  function renderEssayAndInterview() {
    const el = document.getElementById("tab-essay-interview");
    if (!el) return;
    const essays = DATA.essayQuestions || [];
    const cards = DATA.interviewCards || [];
    const cardIdx = Math.max(0, Math.min(cards.length - 1, state.cardIndex || 0));
    const currentCard = cards[cardIdx];

    el.innerHTML = `
      <div class="page-hero">
        <div class="hero-top">
          <div>
            <h2 class="page-title">Ôn Tự luận &amp; Phỏng vấn Vòng 2</h2>
            <p class="page-lead">
              Thi viết gồm <b>04 câu hỏi (180 phút – chiếm 70%)</b> và Phỏng vấn gồm <b>02 câu hỏi chính (tối đa 15 phút chuẩn bị, 30 phút trả lời – chiếm 30%)</b>.
            </p>
          </div>
          <div class="filter-row">
            <button class="chip-btn ${state.eiSubTab === "essay" ? "active" : ""}" data-eisub="essay" type="button">12 Đề Tự luận (70%)</button>
            <button class="chip-btn ${state.eiSubTab === "interview" ? "active" : ""}" data-eisub="interview" type="button">20 Thẻ Phỏng vấn (30%)</button>
          </div>
        </div>
      </div>

      ${state.eiSubTab === "essay" ? `
        <div class="study-list">
          ${essays.map((item, i) => {
            const done = !!state.masteredEssays[item.id];
            const isOpen = !!state.openCards[`essay_${item.id}`];
            return `
              <article class="study-card ${done ? "learned" : ""}">
                <div class="study-card-head" data-toggle-essay="${item.id}" role="button" tabindex="0" aria-expanded="${isOpen}">
                  <div>
                    <div class="study-card-meta">
                      <span class="mono-code">Đề ${i + 1}</span>
                      <span class="tag-pill">${escHtml(item.source)}</span>
                    </div>
                    <h3 class="study-card-title">${escHtml(item.question)}</h3>
                  </div>
                  <div class="study-card-actions">
                    <button class="done-toggle ${done ? "is-done" : ""}" type="button" data-done-essay="${item.id}">
                      ${SVG.check}
                      <span>${done ? "Đã thuộc dàn ý" : "Đánh dấu thuộc"}</span>
                    </button>
                    <span class="icon-btn" aria-hidden="true">${isOpen ? SVG.chevronUp : SVG.chevronDown}</span>
                  </div>
                </div>
                <div class="study-card-body ${isOpen ? "" : "hidden"}">
                  <div class="prose-wrap">
                    <h4>Dàn ý đạt điểm tối đa</h4>
                    <ol>
                      ${item.outline.map((line) => `<li>${escHtml(line)}</li>`).join("")}
                    </ol>
                    <div class="callout-box warn">
                      <strong>Điểm dễ mất điểm cần tránh</strong>
                      ${escHtml(item.trap)}
                    </div>
                  </div>
                </div>
              </article>
            `;
          }).join("")}
        </div>
      ` : `
        <div class="flashcard-stage">
          <div class="card-title-row">
            <span class="tag-pill accent">${escHtml(currentCard.topic)}</span>
            <span class="mono-num">Thẻ ${cardIdx + 1} / ${cards.length} • Đã nắm: ${cards.filter((c) => state.masteredCards[c.id]).length}/${cards.length}</span>
          </div>

          <div class="flashcard-box" id="flashcardBox" role="button" tabindex="0" aria-label="Nhấn để xem hoặc ẩn gợi ý trả lời">
            <div class="flashcard-q">${escHtml(currentCard.question)}</div>
            ${state.cardFlipped ? `
              <div class="flashcard-a">
                <strong style="display:block;margin-bottom:6px;color:var(--accent-primary);">Gợi ý trả lời chuẩn hội đồng:</strong>
                <div style="white-space:pre-line;">${escHtml(currentCard.answer)}</div>
              </div>
            ` : `
              <div style="font-size:13.5px;color:var(--text-muted);">
                Nhấn vào thẻ hoặc bấm phím <b>Space</b> để lật xem gợi ý trả lời...
              </div>
            `}
          </div>

          <div class="flashcard-nav">
            <div class="filter-row">
              <button class="outline-btn" id="prevCardBtn" type="button">← Thẻ trước</button>
              <button class="primary-btn" id="flipCardBtn" type="button">${state.cardFlipped ? "Ẩn đáp án" : "Xem gợi ý trả lời"}</button>
              <button class="outline-btn" id="nextCardBtn" type="button">Thẻ tiếp →</button>
            </div>
            <button class="done-toggle ${state.masteredCards[currentCard.id] ? "is-done" : ""}" id="masterCardBtn" type="button">
              ${SVG.check}
              <span>${state.masteredCards[currentCard.id] ? "Đã nắm vững" : "Đánh dấu đã nắm"}</span>
            </button>
          </div>
        </div>
      `}
    `;

    el.querySelectorAll("[data-eisub]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.eiSubTab = btn.dataset.eisub;
        saveState();
        renderEssayAndInterview();
      });
    });

    el.querySelectorAll("[data-toggle-essay]").forEach((head) => {
      const toggle = (e) => {
        if (e.target.closest("[data-done-essay]")) return;
        const key = `essay_${head.dataset.toggleEssay}`;
        state.openCards[key] = !state.openCards[key];
        saveState();
        renderEssayAndInterview();
      };
      head.addEventListener("click", toggle);
      head.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggle(e);
        }
      });
    });

    el.querySelectorAll("[data-done-essay]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = btn.dataset.doneEssay;
        state.masteredEssays[id] = !state.masteredEssays[id];
        saveState();
        updateProgressUI();
        renderEssayAndInterview();
        renderOverview();
      });
    });

    const toggleFlip = () => {
      state.cardFlipped = !state.cardFlipped;
      saveState();
      renderEssayAndInterview();
    };
    document.getElementById("flashcardBox")?.addEventListener("click", toggleFlip);
    document.getElementById("flipCardBtn")?.addEventListener("click", toggleFlip);
    document.getElementById("prevCardBtn")?.addEventListener("click", () => {
      state.cardIndex = (cardIdx - 1 + cards.length) % cards.length;
      state.cardFlipped = false;
      saveState();
      renderEssayAndInterview();
    });
    document.getElementById("nextCardBtn")?.addEventListener("click", () => {
      state.cardIndex = (cardIdx + 1) % cards.length;
      state.cardFlipped = false;
      saveState();
      renderEssayAndInterview();
    });
    document.getElementById("masterCardBtn")?.addEventListener("click", () => {
      state.masteredCards[currentCard.id] = !state.masteredCards[currentCard.id];
      saveState();
      updateProgressUI();
      renderEssayAndInterview();
      renderOverview();
    });
  }

  // --- Render: 22 Positions Directory ---
  function renderDirectory() {
    const el = document.getElementById("tab-directory");
    if (!el) return;
    const all = DATA.positionsDirectory || [];
    const groups = ["all", ...Array.from(new Set(all.map((p) => p.group)))];
    const q = (state.dirQuery || "").trim().toLowerCase();

    const filtered = all.filter((p) => {
      const matchGroup = state.dirGroup === "all" || p.group === state.dirGroup;
      if (!matchGroup) return false;
      if (!q) return true;
      const hay = `${p.title} ${p.code} ${p.group} ${p.docs.map((d) => `${d.name} ${d.scope}`).join(" ")}`.toLowerCase();
      return hay.includes(q);
    });

    el.innerHTML = `
      <div class="page-hero">
        <div class="hero-top">
          <div>
            <h2 class="page-title">Bảng tra cứu Danh mục tài liệu 22 vị trí việc làm</h2>
            <p class="page-lead">
              Tổng hợp trọn vẹn từ Thông báo danh mục tài liệu ôn tập của Sở Y tế tỉnh Lâm Đồng. Vị trí <b>Kỹ thuật y hạng III – Cử nhân Kỹ thuật xét nghiệm y học (V.08.07.18)</b> được đánh dấu nổi bật.
            </p>
          </div>
          <span class="tag-pill accent mono-num">Hiển thị ${filtered.length} / ${all.length} vị trí</span>
        </div>
      </div>

      <div class="dir-filters">
        <input
          type="search"
          id="dirSearchInput"
          class="dir-search"
          placeholder="Lọc theo tên chức danh, mã số (vd: V.08.07.18), thông tư, nghị định..."
          value="${escHtml(state.dirQuery)}"
          aria-label="Lọc danh sách 22 vị trí"
        />
      </div>

      <div class="filter-row" style="margin-bottom:18px;">
        ${groups.map((g) => `
          <button class="chip-btn ${state.dirGroup === g ? "active" : ""}" type="button" data-dir-group="${escHtml(g)}">
            ${g === "all" ? "Tất cả (22)" : escHtml(g)}
          </button>
        `).join("")}
      </div>

      <div class="dir-list">
        ${filtered.length === 0 ? `
          <div class="surface-card">Không tìm thấy vị trí phù hợp với từ khóa "<b>${escHtml(state.dirQuery)}</b>".</div>
        ` : filtered.map((p) => `
          <article class="dir-card ${p.highlight ? "highlighted" : ""}">
            <div class="dir-card-head">
              <div>
                <h3 class="dir-title">${escHtml(p.title)}</h3>
                <span style="font-size:12.5px;color:var(--text-secondary);">Nhóm: ${escHtml(p.group)}</span>
              </div>
              <span class="mono-code">${escHtml(p.code)}</span>
            </div>
            <div class="table-scroll" style="margin:0;">
              <table class="data-table">
                <thead>
                  <tr>
                    <th style="width:52%;">Tài liệu và nội dung ôn tập</th>
                    <th>Phạm vi ôn tập</th>
                  </tr>
                </thead>
                <tbody>
                  ${p.docs.map((d) => `
                    <tr>
                      <td>${escHtml(d.name)}</td>
                      <td>${escHtml(d.scope)}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          </article>
        `).join("")}
      </div>
    `;

    const inputEl = document.getElementById("dirSearchInput");
    inputEl?.addEventListener("input", (e) => {
      state.dirQuery = e.target.value;
      saveState();
      renderDirectory();
      const refocused = document.getElementById("dirSearchInput");
      if (refocused) {
        refocused.focus();
        refocused.setSelectionRange(refocused.value.length, refocused.value.length);
      }
    });

    el.querySelectorAll("[data-dir-group]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.dirGroup = btn.dataset.dirGroup;
        saveState();
        renderDirectory();
      });
    });
  }

  // --- Global Search ---
  function highlightMatch(text, query) {
    const safe = escHtml(text);
    if (!query) return safe;
    const escapedQ = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return safe.replace(new RegExp(`(${escapedQ})`, "gi"), "<mark>$1</mark>");
  }

  function runGlobalSearch(rawQuery) {
    const q = rawQuery.trim();
    const searchSec = document.getElementById("searchResultsSection");
    const clearBtn = document.getElementById("clearSearchBtn");

    if (!q) {
      searchSec?.classList.add("hidden");
      clearBtn?.classList.add("hidden");
      VALID_TABS.forEach((id) => {
        document.getElementById(`tab-${id}`)?.classList.toggle("hidden", id !== activeTab);
      });
      return;
    }

    clearBtn?.classList.remove("hidden");
    VALID_TABS.forEach((id) => document.getElementById(`tab-${id}`)?.classList.add("hidden"));
    searchSec?.classList.remove("hidden");

    const ql = q.toLowerCase();
    const hits = [];

    const addModuleHits = (list, tabId, sectionName) => {
      (list || []).forEach((m) => {
        const plain = `${m.code} ${m.title} ${m.scope} ${m.summary} ${stripHtml(m.html)}`;
        const idx = plain.toLowerCase().indexOf(ql);
        if (idx !== -1) {
          const start = Math.max(0, idx - 60);
          const snippet = (start > 0 ? "..." : "") + plain.slice(start, idx + 140) + "...";
          hits.push({ tab: tabId, badge: `${sectionName} • ${m.code}`, title: m.title, snippet, modId: m.id });
        }
      });
    };

    addModuleHits(DATA.vong1Modules, "vong1", "Vòng 1");
    addModuleHits(DATA.vong2LawModules, "vong2-law", "Vòng 2 Pháp luật");
    addModuleHits(DATA.vong2LabModules, "vong2-lab", "Vòng 2 Chuyên môn");

    (DATA.round1Quiz || []).forEach((item) => {
      const hay = `${item.question} ${item.options.join(" ")} ${item.explain} ${item.tag}`;
      if (hay.toLowerCase().includes(ql)) {
        hits.push({ tab: "practice", badge: `Trắc nghiệm • ${item.group}`, title: item.question, snippet: item.explain });
      }
    });

    (DATA.essayQuestions || []).forEach((item) => {
      const hay = `${item.question} ${item.outline.join(" ")} ${item.source}`;
      if (hay.toLowerCase().includes(ql)) {
        hits.push({ tab: "essay-interview", badge: `Tự luận • ${item.source}`, title: item.question, snippet: item.outline[0] || "" });
      }
    });

    (DATA.interviewCards || []).forEach((item) => {
      const hay = `${item.question} ${item.answer} ${item.topic}`;
      if (hay.toLowerCase().includes(ql)) {
        hits.push({ tab: "essay-interview", badge: `Phỏng vấn • ${item.topic}`, title: item.question, snippet: item.answer.slice(0, 160) });
      }
    });

    (DATA.positionsDirectory || []).forEach((p) => {
      const hay = `${p.title} ${p.code} ${p.docs.map((d) => `${d.name} ${d.scope}`).join(" ")}`;
      if (hay.toLowerCase().includes(ql)) {
        hits.push({ tab: "directory", badge: `Vị trí • ${p.code}`, title: p.title, snippet: p.docs.map((d) => d.name).join(" • ") });
      }
    });

    (DATA.originalDocs || []).forEach((doc) => {
      const plain = `${doc.code} ${doc.title} ${doc.scope} ${stripHtml(doc.fullTextHtml)}`;
      const idx = plain.toLowerCase().indexOf(ql);
      if (idx !== -1) {
        const start = Math.max(0, idx - 60);
        const snippet = (start > 0 ? "..." : "") + plain.slice(start, idx + 140) + "...";
        hits.push({ tab: "originals", badge: `Luật gốc • ${doc.code}`, title: doc.title, snippet, origId: doc.id });
      }
    });

    searchSec.innerHTML = `
      <div class="page-hero">
        <div class="hero-top" style="margin-bottom:0">
          <div>
            <h2 class="page-title">Kết quả tìm kiếm cho "${escHtml(q)}"</h2>
            <p class="page-lead">Tìm thấy <b class="mono-num">${hits.length}</b> mục khớp trên toàn bộ đề cương, ngân hàng câu hỏi và 22 vị trí.</p>
          </div>
          <button class="outline-btn" id="closeSearchBtn" type="button">Đóng tìm kiếm</button>
        </div>
      </div>
      ${hits.length === 0 ? `
        <div class="surface-card">Không có nội dung phù hợp. Hãy thử từ khóa ngắn hơn như <i>129/2025</i>, <i>AHG</i>, <i>Mia</i>, <i>07/2014</i> hoặc mã vị trí <i>V.08.07.18</i>.</div>
      ` : hits.slice(0, 40).map((h) => `
        <article class="search-hit" data-hit-tab="${h.tab}" data-hit-mod="${h.modId || ""}" data-hit-orig="${h.origId || ""}">
          <div class="study-card-meta">
            <span class="tag-pill accent">${escHtml(h.badge)}</span>
          </div>
          <div style="font-weight:700;margin-bottom:4px;">${highlightMatch(h.title, q)}</div>
          <div style="font-size:13.5px;color:var(--text-secondary);">${highlightMatch(h.snippet, q)}</div>
        </article>
      `).join("")}
    `;

    document.getElementById("closeSearchBtn")?.addEventListener("click", () => {
      const inp = document.getElementById("globalSearch");
      if (inp) inp.value = "";
      runGlobalSearch("");
    });

    searchSec.querySelectorAll("[data-hit-tab]").forEach((card) => {
      card.addEventListener("click", () => {
        const targetTab = card.dataset.hitTab;
        const modId = card.dataset.hitMod;
        const origId = card.dataset.hitOrig;
        if (modId) {
          state.openCards[modId] = true;
          saveState();
        }
        if (origId) {
          state.origDocId = origId;
          state.origSubTab = "split";
          saveState();
        }
        switchTab(targetTab);
        renderAllViews();
        if (modId) {
          setTimeout(() => {
            document.getElementById(`mod-${modId}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
          }, 80);
        }
      });
    });
  }

  function highlightHtmlText(html, query) {
    const q = (query || "").trim();
    if (!q) return html;
    const tmp = document.createElement("div");
    tmp.innerHTML = html || "";
    const regex = new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi");
    const walk = (node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const val = node.nodeValue;
        if (regex.test(val)) {
          regex.lastIndex = 0;
          const span = document.createElement("span");
          span.innerHTML = escHtml(val).replace(regex, "<mark>$1</mark>");
          node.parentNode.replaceChild(span, node);
        }
      } else if (node.nodeType === Node.ELEMENT_NODE && node.tagName !== "MARK") {
        Array.from(node.childNodes).forEach(walk);
      }
    };
    walk(tmp);
    return tmp.innerHTML;
  }

  // --- Render: Originals & Side-by-Side Comparison ---
  function renderOriginals() {
    const el = document.getElementById("tab-originals");
    if (!el) return;

    const docs = DATA.originalDocs || [];
    const matrices = DATA.compareMatrix || [];
    const selected = docs.find((d) => d.id === state.origDocId) || docs[0];
    const linkedMod = getAllStudyModules().find((m) => m.id === selected?.linkedModuleId);
    const q = state.origQuery || "";

    el.innerHTML = `
      <div class="page-hero">
        <div class="hero-top">
          <div>
            <h2 class="page-title">Thư viện Luật gốc, Tải file &amp; So sánh song song</h2>
            <p class="page-lead">
              Đọc nguyên văn / trích lục chuẩn phạm vi ôn thi của <b>8 văn bản</b>, đối chiếu 2 cột giữa <i>Tóm tắt ôn thi</i> và <i>Luật gốc</i>, tải tệp Markdown về lưu trữ hoặc xem <b>5 bảng so sánh điểm dễ nhầm</b>.
            </p>
          </div>
          <div class="filter-row">
            <button class="chip-btn ${state.origSubTab === "split" ? "active" : ""}" type="button" data-origsub="split">Đọc &amp; So sánh song song (8 VB)</button>
            <button class="chip-btn ${state.origSubTab === "matrix" ? "active" : ""}" type="button" data-origsub="matrix">5 Bảng đối chiếu dễ nhầm</button>
          </div>
        </div>
      </div>

      ${state.origSubTab === "split" && selected ? `
        <div class="doc-selector-strip" role="tablist" aria-label="Chọn văn bản luật gốc">
          ${docs.map((d) => `
            <button
              type="button"
              class="chip-btn ${d.id === selected.id ? "active" : ""}"
              data-select-orig="${d.id}"
            >
              <span class="mono-num">${escHtml(d.code)}</span> • ${escHtml(d.round)}
            </button>
          `).join("")}
        </div>

        <div class="compare-toolbar">
          <input
            type="search"
            id="origSearchInput"
            class="compare-search"
            placeholder="Tìm điều khoản, từ khóa trong văn bản đang chọn (vd: Điều 14, Khoản 9, AHG, tập sự)..."
            value="${escHtml(q)}"
            aria-label="Tìm trong văn bản gốc đang chọn"
          />
          <div class="filter-row">
            <a class="outline-btn" href="${escHtml(selected.filePath)}" target="_blank" rel="noopener">Mở file .md</a>
            <a class="primary-btn" href="${escHtml(selected.filePath)}" download>Tải về .md</a>
            <a class="outline-btn" href="${escHtml(selected.officialUrl)}" target="_blank" rel="noopener">Cổng VBPL</a>
          </div>
        </div>

        <div class="mobile-pane-switch">
          <button type="button" class="chip-btn ${state.origMobilePane === "summary" ? "active" : ""}" data-mpane="summary">Tóm tắt ôn thi</button>
          <button type="button" class="chip-btn ${state.origMobilePane === "original" ? "active" : ""}" data-mpane="original">Văn bản luật gốc</button>
        </div>

        <div class="compare-split">
          <section class="compare-pane ${state.origMobilePane === "original" ? "mobile-hidden" : ""}">
            <div class="compare-pane-head">
              <h3>Cột 1: Tóm tắt trọng tâm &amp; Bẫy thi</h3>
              <span class="tag-pill">${escHtml(selected.round)}</span>
            </div>
            <div class="compare-pane-body">
              ${linkedMod
                ? `<p style="color:var(--text-secondary);font-style:italic;margin-top:0;">${escHtml(linkedMod.summary)}</p>${highlightHtmlText(linkedMod.html, q)}`
                : `<p>Chưa có bản tóm tắt liên kết.</p>`}
            </div>
          </section>

          <section class="compare-pane ${state.origMobilePane === "summary" ? "mobile-hidden" : ""}">
            <div class="compare-pane-head">
              <h3>Cột 2: Luật gốc / Trích lục chuẩn</h3>
              <span class="mono-code">${escHtml(selected.code)}</span>
            </div>
            <div class="compare-pane-body">
              <div style="font-size:13px;color:var(--text-secondary);margin-bottom:10px;">
                <b>Phạm vi Lâm Đồng:</b> ${escHtml(selected.scope)}
              </div>
              ${highlightHtmlText(selected.fullTextHtml, q)}
            </div>
          </section>
        </div>
      ` : `
        <div class="study-list">
          ${matrices.map((m) => `
            <article class="surface-card">
              <h3 class="card-title" style="margin-bottom:12px;">${escHtml(m.title)}</h3>
              <div class="table-scroll" style="margin:0;">
                <table class="data-table">
                  <thead>
                    <tr>
                      ${m.headers.map((h) => `<th>${escHtml(h)}</th>`).join("")}
                    </tr>
                  </thead>
                  <tbody>
                    ${m.rows.map((r) => `
                      <tr>
                        ${r.map((cell, cIdx) => `<td>${cIdx === 0 ? `<b>${cell}</b>` : cell}</td>`).join("")}
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>
            </article>
          `).join("")}
        </div>
      `}
    `;

    el.querySelectorAll("[data-origsub]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.origSubTab = btn.dataset.origsub;
        saveState();
        renderOriginals();
      });
    });

    el.querySelectorAll("[data-select-orig]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.origDocId = btn.dataset.selectOrig;
        saveState();
        renderOriginals();
      });
    });

    el.querySelectorAll("[data-mpane]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.origMobilePane = btn.dataset.mpane;
        saveState();
        renderOriginals();
      });
    });

    const origInput = document.getElementById("origSearchInput");
    origInput?.addEventListener("input", (e) => {
      state.origQuery = e.target.value;
      saveState();
      renderOriginals();
      const refocused = document.getElementById("origSearchInput");
      if (refocused) {
        refocused.focus();
        refocused.setSelectionRange(refocused.value.length, refocused.value.length);
      }
    });
  }

  function renderAllViews() {
    renderOverview();
    renderStudySection(
      "tab-vong1",
      "Vòng 1 – Kiến thức chung & Tiếng Anh Bậc 2 (A2)",
      "Thi trắc nghiệm trên máy tính: 60 câu Kiến thức chung (60 phút) + 30 câu Tiếng Anh A2 (30 phút). Cần đúng ít nhất 50% ở mỗi phần thi bắt buộc.",
      DATA.vong1Modules || []
    );
    renderStudySection(
      "tab-vong2-law",
      "Vòng 2 – Pháp luật, Tiêu chuẩn chức danh & Quy tắc ứng xử",
      "Nhóm văn bản pháp quy áp dụng cho vị trí Kỹ thuật y hạng III – Cử nhân Kỹ thuật xét nghiệm y học (mã số V.08.07.18).",
      DATA.vong2LawModules || []
    );
    renderStudySection(
      "tab-vong2-lab",
      "Vòng 2 – Chuyên môn Kỹ thuật Xét nghiệm",
      "Trọng tâm Chương IV Quyết định 3336/QĐ-BYT (Huyết thanh học nhóm máu) và Chương II–III Thông tư 49/2018/TT-BYT (Hoạt động xét nghiệm).",
      DATA.vong2LabModules || []
    );
    renderPractice();
    renderEssayAndInterview();
    renderDirectory();
    renderOriginals();
    updateProgressUI();
  }

  function init() {
    applyTheme(state.theme);
    renderAllViews();

    // Navigation clicks
    document.querySelectorAll(".nav-item[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    // Hash routing
    const initialHash = window.location.hash.replace("#", "");
    switchTab(VALID_TABS.has(initialHash) ? initialHash : "overview", false);

    // Mobile drawer
    const menuBtn = document.getElementById("menuToggle");
    const sidebar = document.getElementById("sidebar");
    const backdrop = document.getElementById("sidebarBackdrop");
    menuBtn?.addEventListener("click", () => {
      const opening = !sidebar?.classList.contains("open");
      sidebar?.classList.toggle("open", opening);
      backdrop?.classList.toggle("open", opening);
      menuBtn.setAttribute("aria-expanded", String(opening));
    });
    backdrop?.addEventListener("click", closeMobileDrawer);

    // Theme toggles
    const toggleTheme = () => applyTheme(state.theme === "dark" ? "light" : "dark");
    document.getElementById("themeToggle")?.addEventListener("click", toggleTheme);
    document.getElementById("themeToggleMobile")?.addEventListener("click", toggleTheme);

    // Reset progress
    document.getElementById("resetProgressBtn")?.addEventListener("click", () => {
      state.learned = {};
      state.masteredCards = {};
      state.masteredEssays = {};
      saveState();
      renderAllViews();
    });

    // Print
    document.getElementById("printBtn")?.addEventListener("click", () => window.print());

    // Global Search
    const searchInput = document.getElementById("globalSearch");
    searchInput?.addEventListener("input", (e) => runGlobalSearch(e.target.value));
    document.getElementById("clearSearchBtn")?.addEventListener("click", () => {
      if (searchInput) searchInput.value = "";
      runGlobalSearch("");
    });

    // Keyboard shortcuts
    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInput?.focus();
      } else if (e.key === "Escape") {
        closeMobileDrawer();
        if (searchInput && searchInput.value) {
          searchInput.value = "";
          runGlobalSearch("");
        }
      } else if (activeTab === "essay-interview" && state.eiSubTab === "interview" && !e.target.closest("input,textarea")) {
        if (e.code === "Space") {
          e.preventDefault();
          state.cardFlipped = !state.cardFlipped;
          saveState();
          renderEssayAndInterview();
        } else if (e.key === "ArrowRight") {
          document.getElementById("nextCardBtn")?.click();
        } else if (e.key === "ArrowLeft") {
          document.getElementById("prevCardBtn")?.click();
        }
      }
    });

    // Scroll top
    const scrollBtn = document.getElementById("scrollTopBtn");
    window.addEventListener("scroll", () => {
      scrollBtn?.classList.toggle("hidden", window.scrollY < 320);
    }, { passive: true });
    scrollBtn?.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  }

  document.addEventListener("DOMContentLoaded", init);
})();
