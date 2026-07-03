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

  /* ---------- click-to-copy email ---------- */

  const EMAIL = "anton.c.johansson@gmail.com";
  const copyBtn = document.querySelector(".js-copy");
  if (copyBtn) {
    const hint = copyBtn.querySelector(".js-copy-hint");
    let revert = null;
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(EMAIL);
        hint.dataset.text = "Copied — ok";
        hint.textContent = "Copied — ok";
        scramble(hint, 300);
        clearTimeout(revert);
        revert = setTimeout(() => {
          hint.dataset.text = "Click to copy";
          hint.textContent = "Click to copy";
          scramble(hint, 300);
        }, 1800);
      } catch (err) {
        window.location.href = `mailto:${EMAIL}`;
      }
    });
  }
})();
