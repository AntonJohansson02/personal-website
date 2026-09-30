/* Anton Johansson — index-sheet portfolio interactions */
(() => {
  "use strict";

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&/<>*+=";

  /* ---------- text scramble ---------- */

  const scramble = (el, duration = 520) => {
    if (reduced || !el) return;
    const text = el.dataset.text || (el.dataset.text = el.textContent);
    if (el._raf) cancelAnimationFrame(el._raf);
    const start = performance.now();

    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      let out = "";
      for (let i = 0; i < text.length; i += 1) {
        const ch = text[i];
        if (ch === " " || ch === "." || ch === "@" || ch === "-") {
          out += ch;
          continue;
        }
        // characters lock in left to right
        const lock = 0.15 + (i / Math.max(text.length - 1, 1)) * 0.75;
        out += p >= lock ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      el.textContent = out;
      if (p < 1) {
        el._raf = requestAnimationFrame(tick);
      } else {
        el.textContent = text;
        el._raf = null;
      }
    };

    el._raf = requestAnimationFrame(tick);
  };

  /* ---------- page load: frame + hero ---------- */

  document.documentElement.classList.add("ready");

  document.querySelectorAll("[data-scramble]").forEach((el, i) => {
    setTimeout(() => scramble(el, 950), 200 + i * 220);
  });

  /* ---------- hover scrambles ---------- */

  document.querySelectorAll("[data-scramble-hover]").forEach((el) => {
    el.addEventListener("mouseenter", () => scramble(el, 420));
  });

  document.querySelectorAll(".entry-head").forEach((head) => {
    const title = head.querySelector(".title");
    if (title) {
      head.addEventListener("mouseenter", () => scramble(title, 420));
      head.addEventListener("focus", () => {
        if (head.matches(":focus-visible")) scramble(title, 420);
      });
    }
  });

  /* ---------- scroll reveal ---------- */

  const revealEls = document.querySelectorAll("[data-reveal]");
  if (reduced || !("IntersectionObserver" in window)) {
    revealEls.forEach((el) => el.classList.add("in"));
  } else {
    let batch = 0;
    let batchReset = null;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.style.transitionDelay = `${Math.min(batch * 70, 420)}ms`;
          entry.target.classList.add("in");
          io.unobserve(entry.target);
          batch += 1;
        });
        clearTimeout(batchReset);
        batchReset = setTimeout(() => { batch = 0; }, 400);
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.05 }
    );
    revealEls.forEach((el) => io.observe(el));
  }

  /* ---------- expandable rows ---------- */

  document.querySelectorAll("button.entry-head[aria-expanded]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const open = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", String(!open));
      btn.closest(".entry").classList.toggle("open", !open);
    });
  });

  /* ---------- profile map ---------- */

  const CATEGORY_COLORS = Object.freeze({
    experience: "var(--experience)",
    leadership: "var(--leadership)",
    education: "var(--education)",
    research: "var(--research)",
  });

  const MAP_POINTS = [
    { row: "row-az", category: "experience", name: "AstraZeneca", short: "AstraZeneca", detail: "Associate AI Engineer Intern · 2025–26", x: 88, y: 34 },
    { row: "row-sas", category: "experience", name: "SAS Institute", short: "SAS", detail: "Technical Consultant Intern · 2025", x: 68, y: 56 },
    { row: "row-volvo", category: "experience", name: "Volvo Cars", short: "Volvo", detail: "Supply Chain Coordinator · 2022–24", x: 36, y: 62 },
    { row: "row-chalmers", category: "education", name: "Chalmers", short: "Chalmers", detail: "M.Sc. Data Science & AI · 2021–27", x: 62, y: 46 },
    { row: "row-tsinghua", category: "education", name: "Tsinghua", short: "Tsinghua", detail: "Exchange, Computer Science · 2024–25", x: 84, y: 22, labelSide: "left" },
    { row: "row-case", category: "leadership", name: "Chalmers Case Group", short: "Case Group", detail: "President · 2023–24", x: 18, y: 88 },
    { row: "row-times", category: "leadership", name: "TIMES Case Competition", short: "TIMES", detail: "3rd of 350 teams · 2024", x: 30, y: 84 },
    { row: "row-research", category: "research", name: "LLM Fine-Tuning Research", short: "Research", detail: "Publication, Tsinghua · 2025", x: 94, y: 18 },
    { row: "row-thesis", category: "research", name: "Cross-Border M&As", short: "M&A Thesis", detail: "Bachelor thesis · 2024", x: 26, y: 72 },
  ];

  const mapPoints = document.querySelector(".js-map-points");
  if (mapPoints) {
    const NS = "http://www.w3.org/2000/svg";
    const X = (v) => 40 + v * 6.2;   // 0..100 -> 40..660
    const Y = (v) => 412 - v * 3.7;  // 0..100 -> 412..42
    const xhair = document.querySelector(".js-xhair");
    const xhX = xhair.querySelector(".xh-x");
    const xhY = xhair.querySelector(".xh-y");
    const readout = document.querySelector(".js-map-readout");
    const swatch = document.querySelector(".js-map-swatch");
    const cap = readout.closest(".map-cap");
    const HINT = readout.textContent;

    const activate = (p) => {
      const color = CATEGORY_COLORS[p.category];
      xhX.setAttribute("x1", 32);
      xhX.setAttribute("y1", Y(p.y));
      xhX.setAttribute("x2", X(p.x));
      xhX.setAttribute("y2", Y(p.y));
      xhY.setAttribute("x1", X(p.x));
      xhY.setAttribute("y1", 412);
      xhY.setAttribute("x2", X(p.x));
      xhY.setAttribute("y2", Y(p.y));
      xhX.style.stroke = color;
      xhY.style.stroke = color;
      xhair.style.opacity = "1";
      swatch.style.setProperty("--sw", color);
      readout.textContent = `${p.name} · ${p.detail}`;
      cap.classList.add("live");
    };

    const deactivate = () => {
      xhair.style.opacity = "0";
      swatch.style.setProperty("--sw", "transparent");
      readout.textContent = HINT;
      cap.classList.remove("live");
    };

    const jump = (p) => {
      const row = document.getElementById(p.row);
      if (!row) return;
      row.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
      const btn = row.querySelector("button.entry-head[aria-expanded]");
      if (btn && btn.getAttribute("aria-expanded") !== "true") {
        btn.setAttribute("aria-expanded", "true");
        row.classList.add("open");
      }
      row.classList.remove("flash");
      void row.offsetWidth; // restart the flash animation
      row.classList.add("flash");
      setTimeout(() => row.classList.remove("flash"), 1600);
    };

    MAP_POINTS.forEach((p, i) => {
      const color = CATEGORY_COLORS[p.category];
      const g = document.createElementNS(NS, "g");
      g.setAttribute("class", "pt");
      g.setAttribute("tabindex", "0");
      g.setAttribute("role", "button");
      g.setAttribute("aria-label", `${p.name}, ${p.detail}. Activate to jump to that row.`);
      g.style.setProperty("--pc", color);
      g.style.setProperty("--i", i);

      const left = p.labelSide === "left";
      const lblW = p.short.length * 7 + 14; // approx label width at 11px mono

      const hit = document.createElementNS(NS, "rect");
      hit.setAttribute("class", "pt-hit");
      hit.setAttribute("x", left ? X(p.x) - 22 - lblW : X(p.x) - 22);
      hit.setAttribute("y", Y(p.y) - 22);
      hit.setAttribute("width", 44 + lblW);
      hit.setAttribute("height", 44);

      const sq = document.createElementNS(NS, "rect");
      sq.setAttribute("class", "pt-sq");
      sq.setAttribute("x", X(p.x) - 4.5);
      sq.setAttribute("y", Y(p.y) - 4.5);
      sq.setAttribute("width", 9);
      sq.setAttribute("height", 9);

      const lbl = document.createElementNS(NS, "text");
      lbl.setAttribute("class", `pt-label ${left ? "lbl-l" : "lbl-r"}`);
      lbl.setAttribute("x", left ? X(p.x) - 11 : X(p.x) + 11);
      lbl.setAttribute("y", Y(p.y) + 3.5);
      lbl.setAttribute("text-anchor", left ? "end" : "start");
      lbl.textContent = p.short.toUpperCase();

      g.append(hit, sq, lbl);
      g.addEventListener("pointerenter", () => activate(p));
      g.addEventListener("pointerleave", deactivate);
      g.addEventListener("focus", () => activate(p));
      g.addEventListener("blur", deactivate);
      g.addEventListener("click", () => jump(p));
      g.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          jump(p);
        }
      });
      mapPoints.appendChild(g);
    });
  }

  /* ---------- theme toggle ---------- */

  const root = document.documentElement;
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)");
  const themeBtn = document.querySelector(".js-theme");
  const themeLabel = document.querySelector(".js-theme-label");

  const isDark = () => (root.dataset.theme || (systemDark.matches ? "dark" : "light")) === "dark";

  const syncThemeBtn = () => {
    if (!themeBtn) return;
    const dark = isDark();
    themeBtn.setAttribute("aria-pressed", String(dark));
    themeLabel.dataset.text = dark ? "Light" : "Dark";
    themeLabel.textContent = themeLabel.dataset.text;
  };

  const toggleTheme = () => {
    const next = isDark() ? "light" : "dark";
    root.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch (e) { /* storage blocked */ }
    // browser chrome follows the chosen theme, not the system one
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
      m.content = next === "dark" ? "#131310" : "#f6f4ee";
    });
    syncThemeBtn();
    scramble(themeLabel, 420);
  };

  if (themeBtn) {
    syncThemeBtn();
    themeBtn.addEventListener("click", toggleTheme);
    themeBtn.addEventListener("mouseenter", () => scramble(themeLabel, 420));
    systemDark.addEventListener("change", syncThemeBtn);
  }

  /* ---------- keyboard shortcuts ---------- */

  const rows = [...document.querySelectorAll(".entry-head")];
  const topbar = document.querySelector(".topbar");
  const topbarH = () => (topbar ? topbar.offsetHeight : 0);

  // "[03]" in a section header -> key "3"
  const sectionByKey = {};
  document.querySelectorAll("section.index[id]").forEach((s) => {
    const num = s.querySelector(".s-num");
    if (num) sectionByKey[String(parseInt(num.textContent.replace(/\D/g, ""), 10))] = s;
  });

  const focusRow = (row) => {
    row.focus({ preventScroll: true });
    row.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
  };

  // from a focused row step by one; from a section heading (after a number
  // jump) continue in document order; otherwise start from what's on screen
  const stepRow = (dir) => {
    const active = document.activeElement;
    const cur = rows.indexOf(active);
    if (cur !== -1) {
      const next = rows[cur + dir];
      if (next) focusRow(next);
      return;
    }
    let target;
    if (active && active.matches(".index-head h2")) {
      const after = (r) => active.compareDocumentPosition(r) & Node.DOCUMENT_POSITION_FOLLOWING;
      target = dir > 0 ? rows.find(after) : [...rows].reverse().find((r) => !after(r));
    } else {
      const top = topbarH();
      target = dir > 0
        ? rows.find((r) => r.getBoundingClientRect().top >= top)
        : [...rows].reverse().find((r) => r.getBoundingClientRect().bottom <= window.innerHeight);
    }
    if (target) focusRow(target);
  };

  const jumpToSection = (section) => {
    section.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    // move focus with the view so Tab and J continue from here
    const heading = section.querySelector(".index-head h2");
    if (heading) {
      heading.setAttribute("tabindex", "-1");
      heading.focus({ preventScroll: true });
    }
  };

  /* shortcuts panel: a non-modal dialog that takes focus when opened and
     hands it back to whatever opened it */
  const keysPanel = document.getElementById("keys");
  const keysOpeners = document.querySelectorAll(".js-keys-open");
  const keysSwitch = document.querySelector(".js-keys-switch");
  let keysReturn = null;

  const setKeys = (open) => {
    if (!keysPanel || keysPanel.hidden === !open) return;
    if (open) keysReturn = document.activeElement;
    keysPanel.hidden = !open;
    keysOpeners.forEach((b) => b.setAttribute("aria-expanded", String(open)));
    if (open) {
      keysPanel.querySelector("button").focus();
    } else if (keysPanel.contains(document.activeElement) || document.activeElement === document.body) {
      const back = keysReturn && keysReturn.isConnected && keysReturn !== document.body ? keysReturn : null;
      if (back) back.focus({ preventScroll: true });
      else document.activeElement.blur();
    }
  };
  keysOpeners.forEach((b) => b.addEventListener("click", () => setKeys(keysPanel.hidden)));
  document.querySelectorAll(".js-keys-close").forEach((b) => {
    b.addEventListener("click", () => setKeys(false));
  });

  /* single-key shortcuts can be switched off (WCAG 2.1.4), e.g. for
     speech-input users; the choice is remembered */
  let shortcutsOn = true;
  try { shortcutsOn = localStorage.getItem("shortcuts") !== "off"; } catch (e) { /* storage blocked */ }

  const syncShortcuts = () => {
    if (keysSwitch) {
      keysSwitch.setAttribute("aria-pressed", String(shortcutsOn));
      keysSwitch.textContent = shortcutsOn ? "On" : "Off";
    }
    keysOpeners.forEach((b) => {
      b.textContent = shortcutsOn ? "Press ? for shortcuts" : "Shortcuts: off";
    });
  };
  if (keysSwitch) {
    keysSwitch.addEventListener("click", () => {
      shortcutsOn = !shortcutsOn;
      try { localStorage.setItem("shortcuts", shortcutsOn ? "on" : "off"); } catch (e) { /* storage blocked */ }
      syncShortcuts();
    });
  }
  syncShortcuts();

  document.addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;

    // Escape always closes the panel, even with shortcuts off
    if (e.key === "Escape" && keysPanel && !keysPanel.hidden) {
      setKeys(false);
      e.preventDefault();
      return;
    }

    if (!shortcutsOn) return;
    const t = e.target;
    if (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;

    const k = e.key;
    if (k === "j" || k === "J") {
      stepRow(1);
    } else if (k === "k" || k === "K") {
      stepRow(-1);
    } else if (sectionByKey[k]) {
      jumpToSection(sectionByKey[k]);
    } else if ((k === "t" || k === "T") && themeBtn) {
      toggleTheme();
    } else if (k === "?" && keysPanel) {
      setKeys(keysPanel.hidden);
    } else {
      return;
    }
    e.preventDefault();
  });

  /* ---------- live clock (Gothenburg) ---------- */

  const clocks = document.querySelectorAll(".js-clock");
  if (clocks.length) {
    const fmt = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Stockholm",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
    const tick = () => {
      const t = fmt.format(new Date());
      clocks.forEach((c) => { c.textContent = t; });
    };
    tick();
    setInterval(tick, 1000);
  }
})();
