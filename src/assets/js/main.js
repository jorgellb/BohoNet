// Boho Chic — mejoras progresivas. Todo el contenido funciona sin este archivo.
(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const fmt = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => (k in v ? v[k] : `{${k}}`));
  const norm = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

  // 0. Consentimiento y perfil de estilo. Todo se guarda solo en este navegador.
  //    «Necesarias» (la elección y el modo día/noche) no piden permiso; el perfil y las
  //    guías leídas («Personalización») solo se leen o escriben con permiso.
  const store = (key) => ({
    get() { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } },
    set(v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch {} },
    clear() { try { localStorage.removeItem(key); } catch {} },
  });
  const CONSENT_V = 1; // súbelo si cambian las categorías: se vuelve a preguntar
  const CONSENT_TTL = 365 * 864e5; // la elección caduca a los 12 meses
  const consentStore = store("boho-consent");
  const profileStore = store("boho-profile");
  const readStore = store("boho-read");
  let consent = (() => {
    const c = consentStore.get();
    return c && c.v === CONSENT_V && Date.now() - c.t < CONSENT_TTL ? c : null;
  })();
  const personalOK = () => consent?.personal === true;
  const consentHooks = [];
  const setConsent = (personal) => {
    consent = { v: CONSENT_V, t: Date.now(), personal: !!personal };
    consentStore.set(consent);
    if (!consent.personal) { profileStore.clear(); readStore.clear(); }
    consentHooks.forEach((fn) => fn(consent));
  };
  const getProfile = () => (personalOK() && profileStore.get()) || {};
  // Sin permiso, el resultado se queda en espera y se ofrece guardarlo (pulsar es dar permiso).
  let pending = null;
  const saveResult = (field, value) => {
    if (!personalOK()) {
      pending = { ...pending, [field]: value };
      $$("[data-saved-ask]").forEach((n) => (n.hidden = false));
      return;
    }
    profileStore.set({ ...getProfile(), [field]: value });
    $$("[data-saved-ask]").forEach((n) => (n.hidden = true));
    $$("[data-saved-note]").forEach((n) => (n.hidden = false));
  };
  $$("[data-save-consent]").forEach((btn) => btn.addEventListener("click", () => {
    setConsent(true);
    const p = pending;
    pending = null;
    if (p) Object.entries(p).forEach(([k, v]) => saveResult(k, v));
  }));

  // 0b. Cajita de cookies: Rechazar y Aceptar con el mismo peso; Configurar abre el detalle.
  const ckBox = $("[data-consent-box]");
  const ckDialog = $("[data-consent-dialog]");
  const ckPersonal = $("[data-consent-personal]");
  const mainEl = $("#contenido");
  if (ckBox && !consent) ckBox.hidden = false;
  consentHooks.push(() => {
    if (!ckBox || ckBox.hidden) return;
    const hadFocus = ckBox.contains(document.activeElement);
    ckBox.hidden = true;
    if (hadFocus) mainEl?.focus({ preventScroll: true });
  });
  const openSettings = () => {
    if (!ckDialog || typeof ckDialog.showModal !== "function") return;
    ckPersonal.checked = personalOK();
    ckDialog.showModal();
  };
  $$("[data-consent-open]").forEach((btn) => { btn.hidden = false; btn.addEventListener("click", openSettings); });
  $$("[data-consent-set]").forEach((btn) => btn.addEventListener("click", () => {
    const a = btn.dataset.consentSet;
    const fromDialog = !!ckDialog?.open;
    setConsent(a === "accept" ? true : a === "reject" ? false : !!ckPersonal?.checked);
    if (!fromDialog) return;
    ckDialog.close();
    // El botón que abrió la ventana puede estar ya oculto (la cajita): el foco va al contenido.
    if (!document.activeElement || document.activeElement === document.body || document.activeElement.closest("[hidden]")) mainEl?.focus({ preventScroll: true });
  }));
  $("[data-consent-close]")?.addEventListener("click", () => ckDialog.close());
  ckDialog?.addEventListener("click", (e) => { if (e.target === ckDialog) ckDialog.close(); });
  // Muestra el resultado elegido de una lista de resultados y lo lleva a la vista.
  const revealResult = (results, match) => {
    results.forEach((r) => (r.hidden = !match(r)));
    const el = results.find((r) => !r.hidden);
    if (!el) return;
    el.classList.remove("is-shown"); void el.offsetWidth; el.classList.add("is-shown");
    el.focus({ preventScroll: true });
    el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
  };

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

  // 5b. Diagramas de la guía: sus animaciones esperan a que la lámina entre en pantalla.
  if (!reduceMotion && "IntersectionObserver" in window) {
    const dio = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.style.removeProperty("--dg-play"); dio.unobserve(e.target); }
    }, { rootMargin: "0px 0px -15% 0px" });
    $$(".dg").forEach((el) => {
      if (el.getBoundingClientRect().top < window.innerHeight * 0.85) return;
      el.style.setProperty("--dg-play", "paused");
      dio.observe(el);
    });
  }

  // 5c. Láminas interactivas de la guía: sin JS se ven estáticas; aquí se activan sus mandos.
  $$(".dg-x").forEach((fig) => {
    const ctrl = $(".dg-ctrl", fig);
    if (ctrl) ctrl.hidden = false;
    const status = $(".dg-status", fig);
    const json = (k) => { try { return JSON.parse(fig.dataset[k] || "{}"); } catch { return {}; } };
    const press = (btns, on) => btns.forEach((b) => b.setAttribute("aria-pressed", String(b === on)));
    const toggle = (b) => { const on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", String(on)); return on; };
    const kind = fig.dataset.dg;

    if (kind === "seasons-wheel") {
      const pal = json("palettes"), chips = $$(".dg-chip", fig), strip = $(".dg-strip", fig), quads = $$(".dg-q", fig);
      const pick = (k) => {
        const sel = fig.dataset.sel === k ? "" : k;
        fig.dataset.sel = sel;
        chips.forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.q === sel)));
        quads.forEach((q) => q.classList.toggle("is-dim", !!sel && q.dataset.q !== sel));
        strip.replaceChildren(...(sel ? pal[sel] : []).map((c, i) => {
          const sp = document.createElement("span");
          sp.style.background = c;
          sp.style.animationDelay = `${i * 40}ms`;
          return sp;
        }));
      };
      chips.forEach((c) => c.addEventListener("click", () => pick(c.dataset.q)));
      quads.forEach((q) => q.addEventListener("click", () => pick(q.dataset.q)));
    }

    if (kind === "necklace-lengths") {
      $$(".dg-chip", fig).forEach((c) => c.addEventListener("click", () => {
        $(`.dg-chain[data-i="${c.dataset.i}"]`, fig)?.classList.toggle("is-off", !toggle(c));
      }));
    }

    if (kind === "proportions") {
      const L = json("labels"), x = Number(fig.dataset.x) || 330, g = $('[data-fig="2"]', fig), input = $("input", fig);
      const top = 50, bottom = 250;
      const near = (r, v, tol) => Math.abs(r - v) < tol;
      const frac = (r) => (near(r, 1 / 3, 0.03) ? L.third : near(r, 2 / 3, 0.03) ? L.twoThirds : near(r, 0.5, 0.03) ? L.half : `${Math.round(r * 100)}%`);
      input.addEventListener("input", () => {
        const r = input.value / 100, y = top + (bottom - top) * r;
        $(".dg-pt", g).setAttribute("d", `M${x - 22} ${top} h44 l4 ${y - top} h-52z`);
        $(".dg-pb", g).setAttribute("d", `M${x - 26} ${y} h52 l14 ${bottom - y - 14} h-80z`);
        $(".dg-pk", g).setAttribute("d", `M${x + 52} ${top} h12 M${x + 52} ${y} h12 M${x + 52} ${bottom} h12`);
        const tt = $(".dg-ptt", g), tb = $(".dg-ptb", g), v = $(".dg-pv", g);
        tt.setAttribute("y", (top + y) / 2 + 4);
        tt.textContent = frac(r);
        tb.setAttribute("y", (y + bottom) / 2 + 4);
        tb.textContent = frac(1 - r);
        const ok = near(r, 1 / 3, 0.06) || near(r, 2 / 3, 0.06);
        v.textContent = ok ? L.balanced : near(r, 0.5, 0.06) ? L.flat : L.near;
        v.classList.toggle("dg-accent-t", ok);
        v.classList.toggle("dg-muted", !ok);
      });
    }

    if (kind === "capsule-grid") {
      const steppers = $$(".dg-stepper", fig), out = $(".dg-count", fig);
      const counts = steppers.map((st) => Number(st.dataset.max));
      const sync = () => {
        steppers.forEach((st, ri) => {
          $("output", st).textContent = counts[ri];
          $('[data-d="-1"]', st).disabled = counts[ri] <= Number(st.dataset.min);
          $('[data-d="1"]', st).disabled = counts[ri] >= Number(st.dataset.max);
        });
        $$(".dg-gm", fig).forEach((gm) => gm.classList.toggle("is-off", Number(gm.dataset.i) >= counts[Number(gm.dataset.row)]));
        const [tops, bottoms, layers, shoes] = counts;
        out.textContent = tops * bottoms * shoes * (layers + 1);
      };
      steppers.forEach((st, ri) => st.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b || b.disabled) return;
        counts[ri] += Number(b.dataset.d);
        sync();
      }));
      sync();
    }

    if (kind === "drape-test") {
      const tx = json("text"), verdict = $(".dg-verdict", fig), drape = $(".dg-drape", fig), bounce = $(".dg-bounce", fig), sw = $$(".dg-swatch", fig);
      sw.forEach((b) => b.addEventListener("click", () => {
        press(sw, b);
        drape.style.fill = b.dataset.c;
        bounce.style.fill = b.dataset.c;
        const dull = b.dataset.temp === "cool";
        fig.classList.toggle("is-dull", dull);
        verdict.textContent = dull ? tx.dullShort : tx.glowShort;
        status.textContent = dull ? tx.dull : tx.glow;
      }));
    }

    if (kind === "hemlines") {
      const tips = json("tips"), chips = $$(".dg-chip", fig);
      chips.forEach((c) => c.addEventListener("click", () => {
        press(chips, c);
        $$(".dg-skirt, .dg-len", fig).forEach((g) => g.classList.toggle("is-on", g.dataset.len === c.dataset.len));
        status.textContent = tips[c.dataset.len] || "";
      }));
    }

    if (kind === "look-builder") {
      const steps = $$(".dg-step", fig), replay = $(".dg-replay", fig);
      steps.forEach((b) => {
        b.disabled = false;
        b.addEventListener("click", () => $(`.dg-layer[data-layer="${b.dataset.layer}"]`, fig).classList.toggle("is-off", !toggle(b)));
      });
      $(".dg-hint", fig).hidden = false;
      replay.hidden = false;
      replay.addEventListener("click", () => {
        steps.forEach((b) => b.setAttribute("aria-pressed", "true"));
        $$(".dg-layer", fig).forEach((l) => l.classList.remove("is-off"));
        $$(".dg-layer-in", fig).forEach((g) => { g.style.animation = "none"; void g.getBoundingClientRect(); g.style.animation = ""; });
      });
    }
  });

  // 5d. «Tú»: en las láminas se resalta lo que coincide con tu perfil de estilo.
  const mine = getProfile();
  const mineLabel = document.body.dataset.mineLabel || "★";
  if (Object.keys(mine).length) {
    $$("[data-mine]").forEach((el) => {
      const [k, v] = el.dataset.mine.split(":");
      if (mine[k] !== v) return;
      el.classList.add("is-mine");
      if (!(el instanceof SVGElement)) { el.dataset.mineLabel = mineLabel; return; }
      const x = Number(el.dataset.mineX), y = Number(el.dataset.mineY);
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
      g.setAttribute("class", "dg-mine-badge");
      g.setAttribute("transform", `translate(${x} ${y})`);
      g.innerHTML = '<rect x="-22" y="-11" width="44" height="22" rx="11"/><text y="4.5" text-anchor="middle" font-size="12" font-weight="700"></text>';
      g.querySelector("text").textContent = mineLabel;
      el.appendChild(g);
    });
    // La rueda de estaciones se abre en la tuya.
    if (mine.season) $$('[data-dg="seasons-wheel"]').forEach((fig) => {
      const chip = $(`.dg-chip[data-q="${mine.season}"]`, fig);
      if (!chip) return;
      chip.classList.add("is-mine");
      chip.dataset.mineLabel = mineLabel;
      chip.click();
    });
  }
  // Franja «Mi perfil de estilo» en los artículos de la guía.
  const strip = $("[data-profile-strip]");
  consentHooks.push((c) => {
    if (c.personal) return;
    $$(".is-mine").forEach((el) => el.classList.remove("is-mine"));
    $$(".dg-mine-badge").forEach((g) => g.remove());
    if (strip) strip.hidden = true;
  });
  if (strip) {
    try {
      const names = JSON.parse(strip.dataset.names);
      const vals = ["season", "face", "body", "contrast"].map((k) => {
        const n = mine[k] && names[k]?.[mine[k]];
        return n && (k === "contrast" ? `${names.labels.contrast}: ${n}` : n);
      }).filter(Boolean);
      if (vals.length) { $(".mp-values", strip).textContent = vals.join(" · "); strip.hidden = false; }
    } catch {}
  }

  // 5e. Recorrido por la guía: la guía cuenta como leída al llegar a su final.
  const read = new Set((personalOK() && readStore.get()) || []);
  const markRead = () => {
    $$("[data-read-key]").forEach((el) => el.classList.toggle("is-read", read.has(el.dataset.readKey)));
    $$("[data-step-keys]").forEach((el) => el.classList.toggle("is-done", el.dataset.stepKeys.split(" ").every((k) => read.has(k))));
    const rp = $("[data-route-progress]");
    if (rp) {
      const keys = [...new Set($$("[data-read-key]").map((el) => el.dataset.readKey))];
      const n = keys.filter((k) => read.has(k)).length;
      rp.textContent = fmt(rp.dataset.tpl, { n, total: keys.length });
      rp.hidden = n === 0;
    }
  };
  const routeBar = $("[data-route-key]");
  const routeEnd = $(".route-next") || $(".faq");
  if (routeBar && routeEnd && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      if (!personalOK() || !entries.some((e) => e.isIntersecting)) return;
      read.add(routeBar.dataset.routeKey);
      readStore.set([...read]);
      markRead();
      io.disconnect();
    });
    io.observe(routeEnd);
  }
  consentHooks.push((c) => { if (!c.personal) { read.clear(); markRead(); } });
  markRead();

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

  // 11. Test de colorimetría: puntúa temperatura, claridad y contraste y elige estación.
  const ct = $("[data-colortest]");
  if (ct) {
    ct.hidden = false;
    // Por pregunta y respuesta: [cálido, frío, claro, profundo, contraste]
    const W = [
      [[0, 2, 0, 0, 0], [2, 0, 0, 0, 0], [0, 0, 0, 0, 0]],
      [[0, 2, 0, 0, 0], [2, 0, 0, 0, 0], [0, 0, 0, 0, 0]],
      [[0, 1, 1, 0, 0], [0, 0, 0, 0, 0], [1, 0, 0, 1, 0], [0, 0, 0, 2, 0]],
      [[0, 1, 2, 0, 0], [1, 0, 2, 0, 0], [0, 0, 0, 0, 0], [2, 0, 0, 1, 0], [0, 0, 0, 2, 1], [0, 1, 1, 0, 0]],
      [[0, 1, 1, 0, 0], [1, 0, 0, 0, 0], [1, 0, 0, 0, 0], [0, 0, 0, 2, 0]],
      [[0, 1, 0, 0, 1], [1, 0, 0, 0, 0], [0, 0, 0, 0, 0]],
      [[0, 0, 0, 0, -2], [0, 0, 0, 0, 0], [0, 0, 0, 0, 2]],
    ];
    const qs = $$(".quiz-q", ct);
    const results = $$(".ct-result", ct);
    const start = $(".quiz-start", ct);
    const bar = $(".quiz-progress span", ct);
    let answers = [];
    const show = (el) => {
      [start, ...qs, ...results].forEach((x) => (x.hidden = x !== el));
      el.classList.remove("is-shown"); void el.offsetWidth; el.classList.add("is-shown");
      (el.matches(".ct-result") ? el : $("button", el))?.focus({ preventScroll: true });
    };
    const step = (i) => { bar.style.width = `${(i / qs.length) * 100}%`; show(qs[i]); };
    const finish = () => {
      const s = [0, 0, 0, 0, 0];
      answers.forEach((a, i) => W[i][a]?.forEach((v, k) => (s[k] += v)));
      const [warm, cool, light, deep, contrast] = s;
      const temp = warm - cool, L = light - deep;
      let season;
      if (temp > 0) season = L + contrast > 0 ? "spring" : "autumn";
      else if (temp < 0) season = contrast - L > 0 ? "winter" : "summer";
      else season = L > 0 ? (contrast > 0 ? "spring" : "summer") : (contrast > 0 ? "winter" : "autumn");
      bar.style.width = "100%";
      show(results.find((r) => r.dataset.season === season));
      saveResult("season", season);
    };
    $("[data-ct-start]", ct).addEventListener("click", () => { answers = []; step(0); });
    qs.forEach((q, i) => {
      $$(".quiz-a", q).forEach((btn) => btn.addEventListener("click", () => {
        answers[i] = Number(btn.dataset.a);
        answers.length = i + 1;
        if (i + 1 < qs.length) step(i + 1); else finish();
      }));
      $("[data-ct-back]", q)?.addEventListener("click", () => step(i - 1));
    });
    $$("[data-ct-restart]", ct).forEach((b) => b.addEventListener("click", () => { answers = []; step(0); }));
  }

  // 12. Calculadora de forma de cara: proporciones respecto a los pómulos.
  const fs = $("[data-faceshape]");
  if (fs) {
    fs.hidden = false;
    const form = $("form", fs);
    const err = $(".fs-error", fs);
    const results = $$(".fs-result", fs);
    const classify = ({ forehead: f, cheekbones: c, jaw: j, length: len }, sharp) => {
      const fr = f / c, jr = j / c, R = len / Math.max(f, c, j);
      if (jr > fr + 0.05 && jr >= 0.9) return "triangle";
      if (fr < 0.82 && jr < 0.8) return "diamond";
      if (fr >= 0.9 && fr - jr >= 0.18) return "heart";
      if (R >= 1.5) return "oblong";
      if (sharp && jr >= 0.88) return R >= 1.4 ? "oblong" : "square";
      if (!sharp && R < 1.3) return "round";
      return "oval";
    };
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const v = {};
      for (const k of ["forehead", "cheekbones", "jaw", "length"]) v[k] = parseFloat(String(form.elements[`fs-${k}`].value).replace(",", "."));
      if (Object.values(v).some((n) => !(n >= 5 && n <= 40))) { err.textContent = fs.dataset.invalid; err.hidden = false; return; }
      err.hidden = true;
      const shape = classify(v, form.elements["jaw-type"].value === "sharp");
      revealResult(results, (r) => r.dataset.shape === shape);
      saveResult("face", shape);
    });
  }

  // 12b. Calculadora de silueta: pecho, cintura y cadera respecto a su media.
  const bsEl = $("[data-bodyshape]");
  if (bsEl) {
    bsEl.hidden = false;
    const form = $("form", bsEl);
    const err = $(".fs-error", bsEl);
    const results = $$(".fs-result", bsEl);
    const classify = (bust, waist, hips) => {
      const avg = (bust + hips) / 2, diff = (hips - bust) / avg, wr = waist / avg;
      if (wr >= 0.92) return "O";
      if (diff > 0.05) return "A";
      if (diff < -0.05) return "V";
      if (wr <= 0.75) return "X";
      return "H";
    };
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const v = ["bust", "waist", "hips"].map((k) => parseFloat(String(form.elements[`bs-${k}`].value).replace(",", ".")));
      if (v.some((n) => !(n >= 50 && n <= 200))) { err.textContent = bsEl.dataset.invalid; err.hidden = false; return; }
      err.hidden = true;
      const shape = classify(...v);
      revealResult(results, (r) => r.dataset.shape === shape);
      saveResult("body", shape);
    });
  }

  // 12c. Calculadora de contraste: diferencia de claridad entre piel, pelo y ojos.
  const cxEl = $("[data-contrast]");
  if (cxEl) {
    cxEl.hidden = false;
    const form = $("form", cxEl);
    const err = $(".fs-error", cxEl);
    const results = $$(".cx-result", cxEl);
    const svg = $(".cx-preview svg", cxEl);
    const paint = () => {
      const pick = (g) => $(`input[name="cx-${g}"]:checked`, form);
      const [s, h, e] = ["skin", "hair", "eyes"].map(pick);
      if (s) $(".cx-skin", svg).setAttribute("fill", s.dataset.hex);
      if (h) { $(".cx-hair", svg).setAttribute("fill", h.dataset.hex); $(".cx-brows", svg).setAttribute("stroke", h.dataset.hex); }
      if (e) $(".cx-eyes", svg).setAttribute("fill", e.dataset.hex);
      return [s, h, e];
    };
    form.addEventListener("change", paint);
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const [s, h, e] = paint();
      if (!s || !h || !e) { err.textContent = cxEl.dataset.pick; err.hidden = false; return; }
      err.hidden = true;
      const skin = Number(s.value);
      const score = 0.7 * Math.abs(skin - Number(h.value)) + 0.3 * Math.abs(skin - Number(e.value));
      const level = score < 25 ? "low" : score < 50 ? "medium" : "high";
      results.forEach((r) => r.style.setProperty("--pos", `${Math.min(100, (score / 80) * 100).toFixed(0)}%`));
      revealResult(results, (r) => r.dataset.level === level);
      saveResult("contrast", level);
    });
  }

  // 12d. Mi perfil de estilo: ficha con los resultados, paleta descargable y lecturas.
  const pf = $("[data-profile]");
  if (pf) {
    pf.hidden = false;
    const D = JSON.parse($("[data-pf-data]").textContent);
    const names = JSON.parse(pf.dataset.names);
    const FIELDS = ["season", "face", "body", "contrast"];
    const nameOf = (p, k) => p[k] && names[k]?.[p[k]];
    const render = () => {
      const p = getProfile();
      const done = FIELDS.filter((k) => nameOf(p, k));
      $(".pf-progress", pf).textContent = fmt(pf.dataset.progress, { n: done.length });
      $$("[data-dot]", pf).forEach((d) => d.classList.toggle("is-done", done.includes(d.dataset.dot)));
      $(".pf-empty", pf).hidden = done.length > 0;
      $$(".pf-card", pf).forEach((card) => {
        const v = nameOf(p, card.dataset.field);
        $(".pf-value", card).textContent = v || pf.dataset.pending;
        card.classList.toggle("is-done", !!v);
        const a = $(".pf-cta", card);
        a.textContent = v ? a.dataset.redo : a.dataset.cta;
      });
      const pal = D.palettes[p.season];
      $(".pf-palette", pf).hidden = !pal;
      $(".pf-swatches", pf).innerHTML = (pal || []).map((h, i) => `<li style="--sw:${h};--i:${i}"><span class="sw"></span><code>${h}</code></li>`).join("");
      const reads = [...new Map(done.flatMap((k) => D.reads[k] || []).map((r) => [r.url, r])).values()];
      $(".pf-reads", pf).hidden = !reads.length;
      $(".pf-read-list", pf).innerHTML = reads.map((r) => `<li><a href="${esc(r.url)}">${esc(r.title)}</a></li>`).join("");
    };
    // Fondo de pantalla 1080×1920 con tu paleta (canvas → PNG).
    const wallpaper = async () => {
      const p = getProfile();
      const pal = D.palettes[p.season];
      if (!pal) return null;
      try { await Promise.all(["84px Caprasimo", "96px Caveat", "30px 'Source Serif'"].map((f) => document.fonts.load(f))); } catch {}
      const W = 1080, H = 1920, c = document.createElement("canvas");
      c.width = W; c.height = H;
      const x = c.getContext("2d");
      const bg = x.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, "#2B1E3F"); bg.addColorStop(1, "#4a2350");
      x.fillStyle = bg; x.fillRect(0, 0, W, H);
      x.fillStyle = "rgba(246,233,225,.5)";
      [[120, 140, 3], [930, 220, 2.4], [80, 1700, 2.6], [1000, 1560, 3], [860, 90, 2]].forEach(([a, b, r]) => { x.beginPath(); x.arc(a, b, r, 0, Math.PI * 2); x.fill(); });
      const arch = (inset) => { x.beginPath(); x.moveTo(120 - inset, 1680); x.lineTo(120 - inset, 720); x.arc(540, 720, 420 + inset, Math.PI, 0); x.lineTo(960 + inset, 1680); };
      arch(0); x.fillStyle = "#F6E9E1"; x.fill();
      arch(26); x.setLineDash([3, 18]); x.lineCap = "round"; x.lineWidth = 5; x.strokeStyle = "#E3A23B"; x.stroke(); x.setLineDash([]);
      x.textAlign = "center"; x.fillStyle = "#2B1E3F";
      x.font = "84px Caprasimo, serif"; x.fillText(D.wallTitle, 540, 560, 760);
      x.fillStyle = "#6B2D52"; x.font = "600 96px Caveat, cursive"; x.fillText(names.season[p.season] || "", 540, 680, 760);
      pal.forEach((h, i) => {
        const col = i % 5, row = Math.floor(i / 5), px = 186 + col * 148, py = 760 + row * 330;
        x.fillStyle = h; x.beginPath(); x.roundRect(px, py, 116, 290, 58); x.fill();
        x.strokeStyle = "rgba(43,30,63,.15)"; x.lineWidth = 2; x.stroke();
        x.fillStyle = "#2B1E3F"; x.font = "24px 'Source Serif', Georgia, serif"; x.fillText(h, px + 58, py + 318);
      });
      const lines = ["face", "body", "contrast"].map((k) => nameOf(p, k) && `${D.labels[k]}: ${nameOf(p, k)}`).filter(Boolean);
      x.font = "34px 'Source Serif', Georgia, serif"; x.fillStyle = "#2B1E3F";
      lines.forEach((l, i) => x.fillText(l, 540, 1500 + i * 50, 780));
      x.fillStyle = "#E3A23B"; x.font = "46px Caprasimo, serif"; x.fillText(D.site, 540, 1800);
      return new Promise((res) => c.toBlob(res, "image/png"));
    };
    const fileName = () => `boho-${getProfile().season || "palette"}.png`;
    $("[data-pf-download]", pf).addEventListener("click", async () => {
      const blob = await wallpaper();
      if (!blob) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = fileName();
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    });
    const shareBtn = $("[data-pf-share]", pf);
    try { shareBtn.hidden = !(navigator.canShare && navigator.canShare({ files: [new File([""], "x.png", { type: "image/png" })] })); } catch { shareBtn.hidden = true; }
    shareBtn.addEventListener("click", async () => {
      const blob = await wallpaper();
      if (!blob) return;
      try { await navigator.share({ files: [new File([blob], fileName(), { type: "image/png" })], title: D.wallTitle }); } catch {}
    });
    $("[data-pf-clear]", pf).addEventListener("click", (e) => {
      profileStore.clear();
      render();
      e.currentTarget.textContent = e.currentTarget.dataset.done;
    });
    const pfOff = $("[data-pf-off]");
    const showOff = () => { if (pfOff) pfOff.hidden = personalOK(); };
    consentHooks.push(() => { showOff(); render(); });
    showOff();
    render();
  }

  // 13. Combinador de colores: círculo cromático, armonías y vista previa de un look.
  const cw = $("[data-colorwheel]");
  if (cw) {
    cw.hidden = false;
    const data = JSON.parse($("[data-cw-data]", cw).textContent);
    const segs = $$(".cw-seg", cw), hueBtns = $$("[data-hue]", cw), hBtns = $$("[data-harmony]", cw);
    const R = 120, r = 62, rad = (d) => (d * Math.PI) / 180, pt = (rr, a) => `${(rr * Math.cos(a)).toFixed(1)} ${(rr * Math.sin(a)).toFixed(1)}`;
    segs.forEach((p, i) => {
      const a0 = rad(i * 30 - 105), a1 = rad((i + 1) * 30 - 105);
      p.setAttribute("d", `M${pt(r, a0)} L${pt(R, a0)} A${R} ${R} 0 0 1 ${pt(R, a1)} L${pt(r, a1)} A${r} ${r} 0 0 0 ${pt(r, a0)}Z`);
      p.addEventListener("click", () => { base = i; render(); });
    });
    const mix = (hex, t) => { // t>0 aclara hacia crudo, t<0 oscurece
      const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255];
      const to = t > 0 ? [246, 233, 225] : [43, 30, 63];
      return "#" + c.map((v, k) => Math.round(v + (to[k] - v) * Math.abs(t)).toString(16).padStart(2, "0")).join("").toUpperCase();
    };
    let base = 0, harmony = "complementary";
    const colors = () => {
      if (harmony === "monochrome") { const h = data.wheel[base]; return [mix(h, 0.55), h, mix(h, -0.45)]; }
      return data.harmonies[harmony].map((k) => data.wheel[(k + base) % 12]);
    };
    const render = () => {
      const idx = harmony === "monochrome" ? [base] : data.harmonies[harmony].map((k) => (k + base) % 12);
      segs.forEach((p, i) => p.classList.toggle("is-on", idx.includes(i)));
      const mid = (i) => { const a = rad(i * 30 - 90); return [(R - 29) * Math.cos(a), (R - 29) * Math.sin(a)]; };
      const pts = idx.map(mid);
      $(".cw-shape", cw).setAttribute("d", pts.length > 1 ? `M${pts.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join(" L")}${pts.length > 2 ? "Z" : ""}` : `M0 0 L${pts[0].map((v) => v.toFixed(1)).join(" ")}`);
      $(".cw-dots", cw).innerHTML = pts.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7"/>`).join("");
      const [c0, c1, c2 = c1] = colors();
      const look = $(".cw-look", cw);
      // 60 % base, 30 % secundario, 10 % acento (en complementaria el acento es el opuesto).
      look.style.setProperty("--c0", c0); look.style.setProperty("--c1", harmony === "complementary" ? mix(c0, 0.5) : c1); look.style.setProperty("--c2", harmony === "complementary" ? c1 : c2);
      hueBtns.forEach((b) => b.setAttribute("aria-checked", String(Number(b.dataset.hue) === base)));
      hBtns.forEach((b) => b.setAttribute("aria-checked", String(b.dataset.harmony === harmony)));
      $(".cw-tip", cw).textContent = data.tips[harmony].tip;
      const shown = [c0, harmony === "complementary" ? mix(c0, 0.5) : c1, harmony === "complementary" ? c1 : c2];
      $(".cw-chips", cw).innerHTML = shown.map((h) => `<li style="--sw:${h}"><span class="sw"></span><code>${h}</code><button type="button" class="pg-copy" data-hex="${h}">${esc(cw.dataset.copy)}</button></li>`).join("");
    };
    cw.addEventListener("click", async (e) => {
      const b = e.target.closest("[data-hex]");
      if (!b) return;
      try { await navigator.clipboard.writeText(b.dataset.hex); b.textContent = cw.dataset.copied; setTimeout(() => (b.textContent = cw.dataset.copy), 1400); } catch {}
    });
    hueBtns.forEach((b) => b.addEventListener("click", () => { base = Number(b.dataset.hue); render(); }));
    hBtns.forEach((b) => b.addEventListener("click", () => { harmony = b.dataset.harmony; render(); }));
    render();
  }
})();
