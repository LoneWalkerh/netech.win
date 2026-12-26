(() => {
  const html = document.documentElement;
  const themeToggle = document.getElementById("theme-toggle");
  const themeLabel = document.getElementById("theme-label");
  const mobileBtn = document.getElementById("mobile-menu-btn");
  const mobileNav = document.getElementById("mobile-nav");

  function setSiteTheme(theme) {
    html.setAttribute("data-theme", theme);
    themeLabel.textContent = theme === "dark" ? "Light" : "Dark";
    try {
      localStorage.setItem("ee_site_theme", theme);
    } catch (_) {}
  }

  const savedTheme = (() => {
    try {
      return localStorage.getItem("ee_site_theme");
    } catch (_) {
      return null;
    }
  })();

  if (savedTheme === "dark" || savedTheme === "light") {
    setSiteTheme(savedTheme);
  } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
    setSiteTheme("dark");
  }

  themeToggle.addEventListener("click", () => {
    const next = html.getAttribute("data-theme") === "dark" ? "light" : "dark";
    setSiteTheme(next);
  });

  mobileBtn.addEventListener("click", () => {
    const isOpen = !mobileNav.hidden;
    mobileNav.hidden = isOpen;
    mobileBtn.setAttribute("aria-expanded", String(!isOpen));
  });

  mobileNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      mobileNav.hidden = true;
      mobileBtn.setAttribute("aria-expanded", "false");
    });
  });

  const sampleEntries = [
    { name: "main.rs", path: "C:\\Projects\\Everything Else\\src", sizeKb: 1, sizeBytes: 184, date: "12/26/2026 9:15 PM", type: "doc" },
    { name: "mod.rs", path: "C:\\Projects\\Everything Else\\src\\index", sizeKb: 14, sizeBytes: 13840, date: "12/26/2026 9:41 PM", type: "doc" },
    { name: "scanner.rs", path: "C:\\Projects\\Everything Else\\src\\index", sizeKb: 9, sizeBytes: 9120, date: "12/26/2026 9:12 PM", type: "doc" },
    { name: "EverythingElse.exe", path: "C:\\Users\\Lone NE\\Documents\\Everything Else", sizeKb: 2022, sizeBytes: 2070528, date: "12/26/2026 9:42 PM", type: "app" },
    { name: "EverythingElse.iss", path: "C:\\Projects\\Everything Else\\installer", sizeKb: 2, sizeBytes: 1124, date: "12/26/2026 9:37 PM", type: "doc" },
    { name: "Cargo.toml", path: "C:\\Projects\\Everything Else", sizeKb: 2, sizeBytes: 1390, date: "12/26/2026 9:12 PM", type: "doc" },
    { name: "src", path: "C:\\Projects\\Everything Else", sizeKb: 0, sizeBytes: 0, date: "12/26/2026 9:05 PM", type: "folder" },
    { name: "installer", path: "C:\\Projects\\Everything Else", sizeKb: 0, sizeBytes: 0, date: "12/26/2026 9:37 PM", type: "folder" },
    { name: "ZTest.cs.meta", path: "C:\\Program Files\\Unity\\Hub\\Editor\\6000.6.0f1", sizeKb: 1, sizeBytes: 243, date: "8/29/2026 6:24 AM", type: "doc" },
    { name: "ziptestdata.zip", path: "C:\\Users\\Lone NE\\AppData\\Local\\Programs\\Python", sizeKb: 15, sizeBytes: 15360, date: "4/8/2025 12:56 PM", type: "doc" },
    { name: "preview_render.png", path: "C:\\Users\\Lone NE\\Pictures", sizeKb: 412, sizeBytes: 421888, date: "11/12/2026 4:10 PM", type: "media" },
    { name: "setup_notes.md", path: "C:\\Users\\Lone NE\\Documents", sizeKb: 3, sizeBytes: 2940, date: "12/26/2026 9:08 PM", type: "doc" }
  ];

  const demoWindow = document.getElementById("demo-window");
  const demoTitle = document.getElementById("demo-title");
  const demoSearch = document.getElementById("demo-search");
  const demoTbody = document.getElementById("demo-tbody");
  const demoStatus = document.getElementById("demo-status");
  const demoThemeBtn = document.getElementById("demo-theme-btn");
  const filterBtns = document.querySelectorAll(".app-pill[data-filter]");

  let activeFilter = "all";
  let selectedIndex = 0;
  let sortCol = "name";
  let sortAsc = true;
  let typeTimer = null;

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[c]));
  }

  function highlightName(name, terms) {
    if (!terms.length) return escapeHtml(name);
    const lower = name.toLowerCase();
    for (const term of terms) {
      const idx = lower.indexOf(term);
      if (idx !== -1) {
        const before = escapeHtml(name.slice(0, idx));
        const match = escapeHtml(name.slice(idx, idx + term.length));
        const after = escapeHtml(name.slice(idx + term.length));
        return `${before}<span class="match-hl">${match}</span>${after}`;
      }
    }
    return escapeHtml(name);
  }

  function matchesQuery(item, rawQuery) {
    if (activeFilter !== "all" && item.type !== activeFilter) return false;
    const q = rawQuery.trim().toLowerCase();
    if (!q) return true;
    const tokens = q.split(/\s+/);
    for (const tok of tokens) {
      const neg = tok.startsWith("!");
      const body = neg ? tok.slice(1) : tok;
      if (!body) continue;
      let hit = true;
      if (body === "folder:" || body === "dir:") {
        hit = item.type === "folder";
      } else if (body === "file:") {
        hit = item.type !== "folder";
      } else if (body.startsWith("ext:")) {
        const exts = body.slice(4).split(/[;,]/).filter(Boolean);
        const ext = item.name.includes(".") ? item.name.split(".").pop().toLowerCase() : "";
        hit = item.type !== "folder" && exts.includes(ext);
      } else if (body.startsWith("size:>")) {
        const spec = body.slice(6);
        const kb = parseInt(spec, 10) || 0;
        const mult = spec.endsWith("mb") ? 1024 : 1;
        hit = item.type !== "folder" && item.sizeKb > kb * mult;
      } else {
        hit = item.name.toLowerCase().includes(body);
      }
      if (neg ? hit : !hit) return false;
    }
    return true;
  }

  function renderDemo() {
    const raw = demoSearch.value;
    demoTitle.textContent = raw.trim() ? `${raw.trim()} - Everything Else` : "Everything Else";
    const plainTerms = raw
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t && !t.startsWith("!") && !t.includes(":"));

    const filtered = sampleEntries
      .filter((item) => matchesQuery(item, raw))
      .sort((a, b) => {
        let ord = 0;
        if (sortCol === "name") ord = a.name.toLowerCase().localeCompare(b.name.toLowerCase());
        else if (sortCol === "path") ord = a.path.toLowerCase().localeCompare(b.path.toLowerCase());
        else if (sortCol === "size") ord = a.sizeBytes - b.sizeBytes;
        else if (sortCol === "date") ord = a.date.localeCompare(b.date);
        return sortAsc ? ord : -ord;
      });
    if (selectedIndex >= filtered.length) selectedIndex = 0;

    demoTbody.innerHTML = "";
    filtered.forEach((item, i) => {
      const tr = document.createElement("tr");
      if (i === selectedIndex) tr.classList.add("selected");
      const sizeStr = item.type === "folder" ? "" : `${item.sizeKb.toLocaleString()} KB`;
      tr.innerHTML = `
        <td>${highlightName(item.name, plainTerms)}</td>
        <td>${escapeHtml(item.path)}</td>
        <td class="cell-size">${sizeStr}</td>
        <td>${item.date}</td>
      `;
      tr.addEventListener("click", () => {
        selectedIndex = i;
        renderDemo();
      });
      demoTbody.appendChild(tr);
    });

    if (filtered.length && selectedIndex >= 0) {
      const sel = filtered[selectedIndex];
      const sz = sel.type === "folder" ? "" : `Size: ${sel.sizeBytes.toLocaleString()} bytes, `;
      demoStatus.textContent = `${sz}Date Modified: ${sel.date}, Path: ${sel.path}\\${sel.name}`;
    } else {
      demoStatus.textContent = `NE Tech • ${filtered.length} results (1 ms)`;
    }
  }

  demoSearch.addEventListener("input", () => {
    if (typeTimer) {
      clearInterval(typeTimer);
      typeTimer = null;
    }
    selectedIndex = 0;
    renderDemo();
  });

  const sortHeaders = document.querySelectorAll(".app-table th.sortable");
  function updateSortHeaders() {
    const labels = { name: "Name", path: "Path", size: "Size", date: "Date Modified" };
    sortHeaders.forEach((th) => {
      const col = th.dataset.sort;
      const arrow = col === sortCol ? (sortAsc ? " ▲" : " ▼") : "";
      th.textContent = `${labels[col]}${arrow}`;
    });
  }
  sortHeaders.forEach((th) => {
    th.addEventListener("click", () => {
      const col = th.dataset.sort;
      if (sortCol === col) sortAsc = !sortAsc;
      else {
        sortCol = col;
        sortAsc = true;
      }
      updateSortHeaders();
      renderDemo();
    });
  });

  document.querySelectorAll(".preset-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      if (typeTimer) clearInterval(typeTimer);
      const target = chip.dataset.query || "";
      demoSearch.value = "";
      selectedIndex = 0;
      if (!target) {
        renderDemo();
        demoSearch.focus();
        return;
      }
      let i = 0;
      typeTimer = setInterval(() => {
        i += 1;
        demoSearch.value = target.slice(0, i);
        renderDemo();
        if (i >= target.length) {
          clearInterval(typeTimer);
          typeTimer = null;
        }
      }, 26);
    });
  });

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeFilter = btn.dataset.filter;
      filterBtns.forEach((b) => b.classList.toggle("active", b === btn));
      selectedIndex = 0;
      renderDemo();
    });
  });

  demoThemeBtn.addEventListener("click", () => {
    const cur = demoWindow.getAttribute("data-app-theme");
    const next = cur === "dark" ? "light" : "dark";
    demoWindow.setAttribute("data-app-theme", next);
    demoThemeBtn.textContent = next === "dark" ? "Light" : "Dark";
  });

  renderDemo();

  const prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!prefersReduced) {
    demoWindow.addEventListener("mousemove", (e) => {
      const rect = demoWindow.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      demoWindow.style.transform = `perspective(1400px) rotateX(${(-ny * 1.8).toFixed(2)}deg) rotateY(${(nx * 2.0).toFixed(2)}deg)`;
    });
    demoWindow.addEventListener("mouseleave", () => {
      demoWindow.style.transform = "";
    });
  }

  const byteDetail = document.getElementById("byte-detail");
  const byteSegs = document.querySelectorAll(".byte-seg");
  byteSegs.forEach((seg) => {
    const activate = () => {
      byteSegs.forEach((s) => s.classList.remove("active"));
      seg.classList.add("active");
      if (byteDetail) byteDetail.textContent = seg.dataset.seg || "";
    };
    seg.addEventListener("mouseenter", activate);
    seg.addEventListener("click", activate);
  });

  document.querySelectorAll(".syntax-table td:nth-child(2) code").forEach((codeEl) => {
    codeEl.title = "Click to copy query";
    codeEl.addEventListener("click", async () => {
      const text = codeEl.textContent;
      try {
        await navigator.clipboard.writeText(text);
        codeEl.textContent = "Copied!";
        setTimeout(() => {
          codeEl.textContent = text;
        }, 900);
      } catch (_) {}
    });
  });

  const scrollBar = document.getElementById("scroll-progress");
  function updateScrollBar() {
    if (!scrollBar) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    scrollBar.style.transform = `scaleX(${ratio})`;
  }
  window.addEventListener("scroll", updateScrollBar, { passive: true });
  updateScrollBar();

  function animateCount(el) {
    const target = parseFloat(el.dataset.count);
    const dec = parseInt(el.dataset.decimals || "0", 10);
    const prefix = el.dataset.prefix || "";
    const suffix = el.dataset.suffix || "";
    const dur = 700;
    const start = performance.now();
    function tick(now) {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = `${prefix}${(target * eased).toFixed(dec)}${suffix}`;
      if (t < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  if (!prefersReduced && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            entry.target.querySelectorAll("[data-count]").forEach(animateCount);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14 }
    );
    document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
  } else {
    document.querySelectorAll(".reveal").forEach((el) => el.classList.add("is-visible"));
  }

  const copyBtn = document.getElementById("copy-build-cmd");
  const copyFeedback = document.getElementById("copy-feedback");
  copyBtn.addEventListener("click", async () => {
    const cmd = 'cargo build --release';
    try {
      await navigator.clipboard.writeText(cmd);
      copyFeedback.textContent = "Copied `cargo build --release` to clipboard.";
    } catch (_) {
      copyFeedback.textContent = `Run: ${cmd}`;
    }
  });

  const copyPsBtn = document.getElementById("copy-ps-install");
  const psCmdEl = document.getElementById("ps-install-cmd");
  const psFeedback = document.getElementById("ps-copy-feedback");
  const termCmds = {
    ps: '$f="$env:TEMP\\EverythingElseSetup.exe"; iwr "https://github.com/LoneWalkerh/Everything-Else/releases/download/v1.0.0/EverythingElseSetup-1.0.0.exe" -OutFile $f; Start-Process $f',
    winget: "winget install NETech.EverythingElse",
    choco: "choco install everything-else"
  };
  document.querySelectorAll(".term-tab:not(.modal-tab)").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".term-tab:not(.modal-tab)").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      if (psCmdEl) psCmdEl.textContent = termCmds[tab.dataset.term] || termCmds.ps;
      if (psFeedback) psFeedback.textContent = "";
    });
  });

  // Prefer Terminal modal popup
  const modal = document.getElementById("terminal-modal");
  const openModalBtn = document.getElementById("open-terminal-modal");
  const closeModalBtn = document.getElementById("close-terminal-modal");
  const modalCmdEl = document.getElementById("modal-install-cmd");
  const modalCopyBtn = document.getElementById("modal-copy-btn");
  const modalFeedback = document.getElementById("modal-copy-feedback");

  function closeModal() {
    if (modal) modal.hidden = true;
  }

  if (openModalBtn && modal) {
    openModalBtn.addEventListener("click", () => {
      modal.hidden = false;
      if (modalFeedback) modalFeedback.textContent = "";
    });
  }
  if (closeModalBtn) {
    closeModalBtn.addEventListener("click", closeModal);
  }
  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal && !modal.hidden) closeModal();
  });

  document.querySelectorAll(".modal-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".modal-tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      if (modalCmdEl) modalCmdEl.textContent = termCmds[tab.dataset.term] || termCmds.winget;
      if (modalFeedback) modalFeedback.textContent = "";
    });
  });

  if (modalCopyBtn && modalCmdEl) {
    modalCopyBtn.addEventListener("click", async () => {
      const cmd = modalCmdEl.textContent.trim();
      try {
        await navigator.clipboard.writeText(cmd);
        modalFeedback.textContent = "Copied to clipboard.";
      } catch (_) {
        modalFeedback.textContent = "Select and copy the command above.";
      }
    });
  }
  if (copyPsBtn && psCmdEl) {
    copyPsBtn.addEventListener("click", async () => {
      const cmd = psCmdEl.textContent.trim();
      try {
        await navigator.clipboard.writeText(cmd);
        psFeedback.textContent = "Copied install command to clipboard.";
      } catch (_) {
        psFeedback.textContent = "Select and copy the command above.";
      }
    });
  }
})();
