// Boho Chic — mejoras progresivas. Todo el contenido funciona sin este archivo.
(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const fmt = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => (k in v ? v[k] : `{${k}}`));
  const norm = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

  // 1. Día / noche: "hora mágica". Botón de la cabecera y el sol del hero.
  const root = document.documentElement;
  const themeBtn = $(".theme-btn");
  const setTheme = (night, persist) => {
    root.setAttribute("data-theme", night ? "night" : "day");
    themeBtn?.setAttribute("aria-pressed", String(night));
    if (persist) try { localStorage.setItem("boho-theme", night ? "night" : "day"); } catch {}
  };
  setTheme(root.getAttribute("data-theme") === "night", false);
  const toggleTheme = () => setTheme(root.getAttribute("data-theme") !== "night", true);
  themeBtn?.addEventListener("click", toggleTheme);
  $("[data-sun]")?.addEventListener("click", toggleTheme);
  $(".moon")?.addEventListener("click", toggleTheme);

  // 2. Menú móvil y selector de idioma.
  const menuBtn = $(".menu-btn");
  const nav = $("#site-nav");
  if (menuBtn && nav) {
    menuBtn.addEventListener("click", () => {
      const open = menuBtn.getAttribute("aria-expanded") !== "true";
      menuBtn.setAttribute("aria-expanded", String(open));
      nav.classList.toggle("is-open", open);
    });
  }
  const langSwitch = $(".lang-switch");
  document.addEventListener("click", (e) => {
    if (langSwitch?.open && !langSwitch.contains(e.target)) langSwitch.open = false;
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (langSwitch?.open) { langSwitch.open = false; langSwitch.querySelector("summary").focus(); }
    if (nav?.classList.contains("is-open")) { menuBtn.click(); menuBtn.focus(); }
  });

  // 3. El atrapasueños de la cabecera se balancea con la velocidad del scroll.
  const swing = $(".brand-hang .m-sway");
  if (swing && !reduceMotion) {
    let lastY = window.scrollY;
    let settle;
    window.addEventListener("scroll", () => {
      const dy = window.scrollY - lastY;
      lastY = window.scrollY;
      swing.style.setProperty("--swing", `${Math.max(-14, Math.min(14, -dy * 0.6)).toFixed(1)}deg`);
      clearTimeout(settle);
      settle = setTimeout(() => swing.style.setProperty("--swing", "0deg"), 120);
    }, { passive: true });
  }

  // 4. Paralaje del hero con el ratón y relieve de las ilustraciones.
  const hero = $("[data-hero]");
  if (hero && finePointer && !reduceMotion) {
    let raf;
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        hero.style.setProperty("--px", x.toFixed(3));
        hero.style.setProperty("--py", y.toFixed(3));
      });
    });
    hero.addEventListener("pointerleave", () => { hero.style.setProperty("--px", 0); hero.style.setProperty("--py", 0); });
  }
  if (finePointer && !reduceMotion) {
    for (const el of $$("[data-tilt]")) {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--rx", `${(((e.clientY - r.top) / r.height - 0.5) * -8).toFixed(2)}deg`);
        el.style.setProperty("--ry", `${(((e.clientX - r.left) / r.width - 0.5) * 8).toFixed(2)}deg`);
      });
      el.addEventListener("pointerleave", () => { el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); });
    }
  }

  // 5. Aparición suave de tarjetas al entrar en pantalla.
  if (!reduceMotion && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
    }, { rootMargin: "0px 0px -8% 0px" });
    $$(".card, .swatches li, .terms > div, .tool-card").forEach((el, i) => {
      if (el.getBoundingClientRect().top < window.innerHeight) return;
      el.classList.add("reveal");
      el.style.transitionDelay = `${(i % 3) * 80}ms`;
      io.observe(el);
    });
  }

  // 6. Artículo: índice activo y pluma de progreso de lectura.
  const tocLinks = $$(".toc a[href^='#']");
  if (tocLinks.length && "IntersectionObserver" in window) {
    const map = new Map(tocLinks.map((a) => [decodeURIComponent(a.hash.slice(1)), a]));
    const spy = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        tocLinks.forEach((a) => a.classList.remove("is-active"));
        map.get(e.target.id)?.classList.add("is-active");
      }
    }, { rootMargin: "0px 0px -70% 0px" });
    map.forEach((_, id) => { const el = document.getElementById(id); if (el) spy.observe(el); });
  }
  const progress = $(".read-progress");
  const article = $(".article .prose");
  if (progress && article) {
    let ticking = false;
    const update = () => {
      const r = article.getBoundingClientRect();
      const total = r.height - window.innerHeight * 0.6;
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, total)));
      progress.style.setProperty("--p", p.toFixed(4));
      ticking = false;
    };
    window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }

  // 7. Glosario: filtro en vivo.
  const gl = $("[data-glossary-filter]");
  if (gl) {
    gl.hidden = false;
    const input = $("input", gl);
    const empty = $(".gl-empty", gl);
    const terms = $$(".gl-term").map((el) => ({ el, text: norm(el.textContent) }));
    const groups = $$(".gl-group");
    input.addEventListener("input", () => {
      const q = norm(input.value.trim());
      let shown = 0;
      for (const t of terms) { const ok = !q || t.text.includes(q); t.el.hidden = !ok; if (ok) shown++; }
      for (const g of groups) g.hidden = $$(".gl-term", g).every((el) => el.hidden);
      empty.hidden = shown > 0;
    });
  }

  // 8. Buscador por idioma.
  const form = $("form[data-search]");
  if (form) {
    const input = $("input", form);
    const status = $(".search-status");
    const list = $(".search-results");
    let index;
    const run = async (q) => {
      const terms = norm(q).split(/\s+/).filter((t) => t.length > 1);
      list.innerHTML = "";
      if (!terms.length) { status.textContent = form.dataset.msgShort; return; }
      index ??= await fetch(form.dataset.index).then((r) => r.json());
      const results = index
        .map((item) => {
          const title = norm(item.title);
          const hay = norm(`${item.title} ${item.description} ${item.keyword} ${item.tags} ${item.section}`);
          let score = 0;
          for (const t of terms) { if (!hay.includes(t)) return null; score += title.includes(t) ? 3 : 1; }
          return { item, score };
        })
        .filter(Boolean)
        .sort((a, b) => b.score - a.score);
      const msg = results.length === 0 ? form.dataset.msgNone : results.length === 1 ? form.dataset.msgOne : form.dataset.msgMany;
      status.textContent = fmt(msg, { n: results.length, q });
      list.innerHTML = results
        .map(({ item }) => `<li><a href="${esc(item.url)}">${esc(item.title)}</a><p>${esc(item.section)} · ${esc(item.description)}</p></li>`)
        .join("");
    };
    const q = new URLSearchParams(location.search).get("q");
    if (q) { input.value = q; run(q); }
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const value = input.value.trim();
      history.replaceState(null, "", value ? `?q=${encodeURIComponent(value)}` : location.pathname);
      run(value);
    });
  }

  // 9. Test "¿Qué estilo boho eres?"
  const quiz = $("[data-quiz]");
  if (quiz) {
    quiz.hidden = false;
    const data = JSON.parse($("[data-quiz-data]", quiz).textContent);
    const qs = $$(".quiz-q", quiz);
    const results = $$(".quiz-result", quiz);
    const start = $(".quiz-start", quiz);
    const bar = $(".quiz-progress span", quiz);
    let answers = [];
    const show = (el) => {
      [start, ...qs, ...results].forEach((x) => (x.hidden = x !== el));
      el.classList.remove("is-shown");
      void el.offsetWidth;
      el.classList.add("is-shown");
      const focusable = el.matches(".quiz-result") ? el : $("button", el);
      focusable?.focus({ preventScroll: true });
    };
    const step = (i) => { bar.style.width = `${(i / qs.length) * 100}%`; show(qs[i]); };
    const finish = () => {
      const score = new Array(results.length).fill(0);
      answers.forEach((a, i) => (score[a] += 1 + (qs.length - i) * 0.01)); // empate: pesan más las primeras respuestas
      const order = score.map((s, i) => [s, i]).sort((a, b) => b[0] - a[0]);
      const best = order[0][1];
      const second = order[1][0] > 0 ? data.results[order[1][1]] : null;
      const el = results[best];
      const also = $("[data-also]", el);
      also.innerHTML = second ? `${esc(data.also)}${root.lang === "fr" ? "\u00a0:" : ":"} <a href="${esc(second.url)}">${esc(second.title)}</a>` : "";
      bar.style.width = "100%";
      show(el);
    };
    $("[data-quiz-start]", quiz).addEventListener("click", () => { answers = []; step(0); });
    qs.forEach((q, i) => {
      $$(".quiz-a", q).forEach((btn) => btn.addEventListener("click", () => {
        answers[i] = Number(btn.dataset.style);
        answers.length = i + 1;
        if (i + 1 < qs.length) step(i + 1); else finish();
      }));
      $("[data-quiz-back]", q)?.addEventListener("click", () => step(i - 1));
    });
    $$("[data-quiz-restart]", quiz).forEach((b) => b.addEventListener("click", () => { answers = []; step(0); }));
  }

  // 10. Generador de paletas.
  const pg = $("[data-palette]");
  if (pg) {
    pg.hidden = false;
    $(".pg-static")?.setAttribute("hidden", "");
    const data = JSON.parse($("[data-palette-data]", pg).textContent);
    const list = $(".pg-swatches", pg);
    const room = $(".pg-room", pg);
    const roomVars = ["--wall", "--textile", "--wood", "--accent", "--plant"];
    let mood = data.moods[0];
    let colors = mood.colors.map((c) => ({ ...c }));
    let locked = new Set();
    const copy = async (text, btn) => {
      try { await navigator.clipboard.writeText(text); } catch { return; }
      const old = btn.textContent;
      btn.textContent = pg.dataset.copied;
      setTimeout(() => (btn.textContent = old), 1400);
    };
    const contrast = (hex) => {
      const n = parseInt(hex.slice(1), 16);
      const l = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
      return l > 0.6 ? "#2B1E3F" : "#F6E9E1";
    };
    const render = () => {
      list.innerHTML = colors
        .map((c, i) => `<li style="--sw:${c.hex};--on:${contrast(c.hex)}">
          <span class="pg-role">${esc(data.roles[i])}</span>
          <strong>${esc(c.name)}</strong>
          <button type="button" class="pg-hex" data-i="${i}">${c.hex}</button>
          <button type="button" class="pg-lock" data-lock="${i}" aria-pressed="${locked.has(i)}" aria-label="${esc(data.lock)}: ${esc(c.name)}">${locked.has(i) ? "🔒" : "🔓"}</button>
        </li>`)
        .join("");
      colors.forEach((c, i) => room.style.setProperty(roomVars[i], c.hex));
    };
    list.addEventListener("click", (e) => {
      const hexBtn = e.target.closest(".pg-hex");
      if (hexBtn) return copy(hexBtn.textContent, hexBtn);
      const lockBtn = e.target.closest(".pg-lock");
      if (lockBtn) {
        const i = Number(lockBtn.dataset.lock);
        locked.has(i) ? locked.delete(i) : locked.add(i);
        render();
        $(`[data-lock="${i}"]`, list).focus();
      }
    });
    $$("[data-mood]", pg).forEach((btn) => btn.addEventListener("click", () => {
      $$("[data-mood]", pg).forEach((b) => b.setAttribute("aria-checked", String(b === btn)));
      mood = data.moods.find((m) => m.id === btn.dataset.mood);
      colors = mood.colors.map((c) => ({ ...c }));
      locked = new Set();
      render();
    }));
    $("[data-shuffle]", pg).addEventListener("click", () => {
      // Baraja las posiciones libres con colores de todas las paletas.
      const pool = data.moods.flatMap((m) => m.colors).filter((c) => !colors.some((x) => x.hex === c.hex));
      colors = colors.map((c, i) => (locked.has(i) ? c : pool.splice(Math.floor(Math.random() * pool.length), 1)[0] || c));
      render();
    });
    $("[data-copy-all]", pg).addEventListener("click", (e) => copy(colors.map((c) => `${c.name}: ${c.hex}`).join("\n"), e.currentTarget));
    render();
  }
})();
