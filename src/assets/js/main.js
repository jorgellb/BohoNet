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
  // Imágenes generadas en el navegador: descargar, compartir y fuentes listas para el canvas.
  const downloadBlob = (blob, name) => {
    if (!blob) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  const canShareFiles = () => { try { return !!(navigator.canShare && navigator.canShare({ files: [new File([""], "x.png", { type: "image/png" })] })); } catch { return false; } };
  const shareBlob = async (blob, name, title) => { if (!blob) return; try { await navigator.share({ files: [new File([blob], name, { type: "image/png" })], title }); } catch {} };
  const loadFonts = async (fonts) => { try { await Promise.all(fonts.map((f) => document.fonts.load(f))); } catch {} };
  // Aclara hacia crudo (t > 0) u oscurece hacia tinta (t < 0) un color #RRGGBB.
  const mixHex = (hex, t) => {
    const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255];
    const to = t > 0 ? [246, 233, 225] : [43, 30, 63];
    return "#" + c.map((v, k) => Math.round(v + (to[k] - v) * Math.abs(t)).toString(16).padStart(2, "0")).join("").toUpperCase();
  };
  // Parte un texto en líneas que caben en `maxW` con la fuente actual del canvas.
  const wrapLines = (ctx, text, maxW) => String(text).split(/\s+/).reduce((lines, w) => {
    const last = lines[lines.length - 1];
    if (last && ctx.measureText(`${last} ${w}`).width <= maxW) lines[lines.length - 1] = `${last} ${w}`; else lines.push(w);
    return lines;
  }, []);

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
    // 11b. Carta de color 1080×1620: los colores de la estación para llevar en el móvil.
    const ctData = JSON.parse($("[data-ct-data]")?.textContent || "null");
    const colorCard = async (res) => {
      const pal = ctData?.seasons[res.dataset.season];
      if (!pal) return null;
      await loadFonts(["88px Caprasimo", "60px Caveat", "28px 'Source Serif'"]);
      const W = 1080, H = 1620, cv = document.createElement("canvas");
      cv.width = W; cv.height = H;
      const x = cv.getContext("2d");
      x.fillStyle = "#F6E9E1"; x.fillRect(0, 0, W, H);
      x.setLineDash([3, 16]); x.lineCap = "round"; x.lineWidth = 5; x.strokeStyle = "#E3A23B";
      x.beginPath(); x.roundRect(40, 40, W - 80, H - 80, 36); x.stroke(); x.setLineDash([]);
      x.textAlign = "center";
      x.fillStyle = "#6B2D52"; x.font = "600 60px Caveat, cursive"; x.fillText(ctData.title, W / 2, 150, 900);
      x.fillStyle = "#2B1E3F"; x.font = "88px Caprasimo, serif"; x.fillText($("h2", res).textContent, W / 2, 252, 900);
      x.fillStyle = "#6B2D52"; x.font = "600 44px Caveat, cursive"; x.fillText(ctData.wear, W / 2, 330);
      pal.wear.forEach((h, i) => {
        const px = 120 + (i % 5) * 176, py = 360 + Math.floor(i / 5) * 230;
        x.fillStyle = h; x.beginPath(); x.roundRect(px, py, 136, 160, [68, 68, 18, 18]); x.fill();
        x.strokeStyle = "rgba(43,30,63,.15)"; x.lineWidth = 2; x.stroke();
        x.fillStyle = "#2B1E3F"; x.font = "24px 'Source Serif', Georgia, serif"; x.fillText(h, px + 68, py + 196);
      });
      x.fillStyle = "#6B2D52"; x.font = "600 44px Caveat, cursive"; x.fillText(ctData.avoid, W / 2, 880);
      pal.avoid.forEach((h, i) => {
        const cx = W / 2 + (i - 1) * 150, cy = 960;
        x.fillStyle = h; x.beginPath(); x.arc(cx, cy, 50, 0, Math.PI * 2); x.fill();
        x.strokeStyle = "#B5473A"; x.lineWidth = 6; x.beginPath(); x.moveTo(cx - 44, cy + 44); x.lineTo(cx + 44, cy - 44); x.stroke();
      });
      let y = 1090;
      $$(".ct-facts > div", res).forEach((f) => {
        x.fillStyle = "#6B2D52"; x.font = "600 42px Caveat, cursive"; x.fillText($("dt", f).textContent, W / 2, y);
        x.fillStyle = "#2B1E3F"; x.font = "28px 'Source Serif', Georgia, serif";
        wrapLines(x, $("dd", f).textContent, 900).slice(0, 3).forEach((l, i) => x.fillText(l, W / 2, y + 44 + i * 38));
        y += 44 + Math.min(3, wrapLines(x, $("dd", f).textContent, 900).length) * 38 + 34;
      });
      x.fillStyle = "#E3A23B"; x.font = "40px Caprasimo, serif"; x.fillText(ctData.site, W / 2, H - 84);
      return new Promise((ok) => cv.toBlob(ok, "image/png"));
    };
    $$("[data-ct-card]", ct).forEach((btn) => btn.addEventListener("click", async () => {
      const res = btn.closest(".ct-result");
      downloadBlob(await colorCard(res), `boho-color-${res.dataset.season}.png`);
    }));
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
      const wd = $("[data-pf-wardrobe]", pf), nW = (p.wardrobe || []).length;
      wd.hidden = !nW;
      $("span", wd).textContent = fmt(wd.dataset.tpl, { n: nW });
    };
    // Fondo de pantalla 1080×1920 con tu paleta (canvas → PNG).
    const wallpaper = async () => {
      const p = getProfile();
      const pal = D.palettes[p.season];
      if (!pal) return null;
      await loadFonts(["84px Caprasimo", "96px Caveat", "30px 'Source Serif'"]);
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
    $("[data-pf-download]", pf).addEventListener("click", async () => downloadBlob(await wallpaper(), fileName()));
    const shareBtn = $("[data-pf-share]", pf);
    shareBtn.hidden = !canShareFiles();
    shareBtn.addEventListener("click", async () => shareBlob(await wallpaper(), fileName(), D.wallTitle));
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
    const mix = mixHex;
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

  // 14. Conversor de tallas: pestañas, equivalencias y talla a partir de las medidas.
  //     Sin JS se ven las cuatro tablas seguidas.
  const szEl = $("[data-sizes]");
  if (szEl) {
    const D = JSON.parse($("[data-sz-data]").textContent);
    const lang = document.documentElement.lang.slice(0, 2);
    const num = (v) => (typeof v === "number" && !Number.isInteger(v) ? v.toLocaleString(D.intl) : String(v));
    // Sistema que se propone primero en cada idioma.
    const PREF = {
      women: { es: "ES", fr: "FR", it: "IT", de: "DE", en: "US", pt: "BR" },
      men: { en: "UK", pt: "BR" },
      shoes: { en: "USW", pt: "BR" },
      rings: { es: "ES", it: "ES", pt: "ES", fr: "FR", de: "FR", en: "US" },
    };
    // Rango creíble de cada medida y margen por debajo de la talla más pequeña.
    const RANGE = { bust: [50, 200, 8], waist: [40, 200, 8], hips: [50, 220, 8], chest: [60, 200, 8], foot: [15, 35, 1], diameter: [12, 25], circumference: [38, 80] };
    const tabs = $$("[role=tab]", szEl), panels = $$(".sz-panel", szEl);
    const select = (tab, focus) => {
      tabs.forEach((t) => { const on = t === tab; t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1; });
      panels.forEach((p) => (p.hidden = p.id !== tab.getAttribute("aria-controls")));
      if (focus) { tab.focus(); history.replaceState(null, "", `#${tab.getAttribute("aria-controls")}`); }
    };
    $(".sz-tabs", szEl).hidden = false;
    panels.forEach((p) => { p.setAttribute("role", "tabpanel"); p.setAttribute("aria-labelledby", `sz-tab-${p.dataset.sz}`); });
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => select(t, true));
      t.addEventListener("keydown", (e) => {
        const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        select(tabs[(to + tabs.length) % tabs.length], true);
      });
    });
    select(tabs.find((t) => `#${t.getAttribute("aria-controls")}` === location.hash) || tabs[0], false);

    panels.forEach((p) => {
      const k = p.dataset.sz, tb = D.tables[k], cols = D.cols[k], R = D.results[k];
      const def = PREF[k][lang] || tb.systems.find((s) => s !== "letter");
      const sys = $("[data-sz-system]", p), val = $("[data-sz-value]", p), out = $("[data-sz-out]", p), measure = $("[data-sz-measure]", p);
      const rows = $$("tbody tr", p);
      $("[data-sz-tools]", p).hidden = false;
      sys.value = def;
      const fillValues = () => {
        val.innerHTML = `<option value="">—</option>${tb.rows.map((r, i) => `<option value="${i}">${esc(num(r[sys.value]))}</option>`).join("")}`;
      };
      const clear = () => { out.innerHTML = ""; rows.forEach((r) => r.classList.remove("is-mine")); };
      const label = (i) => {
        const r = tb.rows[i];
        return r.letter ? `${r.letter} · ${num(r[def])} (${cols[def]})` : `${num(r[def])} (${cols[def]})`;
      };
      const show = (i, lines = [], tip = "") => {
        rows.forEach((r, j) => r.classList.toggle("is-mine", j === i));
        const r = tb.rows[i];
        const chips = [...tb.systems, ...tb.measures].map((s) => `<li><span>${esc(cols[s])}</span> <strong>${esc(num(r[s]))}</strong></li>`).join("");
        out.innerHTML = `${lines.map((l) => `<p class="sz-res">${esc(l)}</p>`).join("")}${tip ? `<p class="sz-tip">${esc(tip)}</p>` : ""}
          <p class="sz-eq">${esc(szEl.dataset.equiv)}</p><ul class="sz-chips">${chips}</ul><p class="sz-marked">${esc(szEl.dataset.marked)}</p>`;
      };
      const fail = (msg) => { clear(); out.innerHTML = `<p class="fs-error" role="alert">${esc(msg)}</p>`; };
      fillValues();
      sys.addEventListener("change", () => { fillValues(); clear(); });
      val.addEventListener("change", () => (val.value === "" ? clear() : show(Number(val.value))));
      $("[data-sz-find]", p).addEventListener("submit", (e) => e.preventDefault());
      // Fila de cada medida: la primera talla que la cubre (anillos: la más cercana); -1 si se sale.
      const rowFor = (m, v) => {
        if (k === "rings") {
          const best = tb.rows.reduce((b, r, i) => (Math.abs(r[m] - v) < Math.abs(tb.rows[b][m] - v) ? i : b), 0);
          return Math.abs(tb.rows[best][m] - v) > (m === "diameter" ? 0.6 : 2) ? -1 : best;
        }
        if (v < tb.rows[0][m] - RANGE[m][2]) return -1;
        return tb.rows.findIndex((r) => v <= r[m] + 0.05);
      };
      measure.addEventListener("submit", (e) => {
        e.preventDefault();
        const got = {};
        for (const m of tb.measures) {
          const raw = String(measure.elements[m].value).trim();
          if (!raw) continue;
          const v = parseFloat(raw.replace(",", "."));
          if (!(v >= RANGE[m][0] && v <= RANGE[m][1])) return fail(szEl.dataset.invalid);
          got[m] = v;
        }
        if (!Object.keys(got).length) return fail(szEl.dataset.invalid);
        const idx = Object.fromEntries(Object.entries(got).map(([m, v]) => [m, rowFor(m, v)]));
        if (Object.values(idx).includes(-1)) return fail(szEl.dataset.out);
        const max = (...ms) => Math.max(...ms.filter((m) => m in idx).map((m) => idx[m]));
        const lines = [];
        let mark;
        if (k === "women") {
          if ("bust" in idx) lines.push(fmt(R.top, { size: label(idx.bust) }));
          if ("waist" in idx || "hips" in idx) lines.push(fmt(R.bottom, { size: label(max("waist", "hips")) }));
          if ("bust" in idx && lines.length > 1) lines.push(fmt(R.dress, { size: label(max("bust", "waist", "hips")) }));
          mark = max("bust", "waist", "hips");
        } else if (k === "men") {
          if ("chest" in idx) lines.push(fmt(R.top, { size: label(idx.chest) }));
          if ("waist" in idx) lines.push(fmt(R.bottom, { size: label(idx.waist) }));
          mark = "chest" in idx ? idx.chest : idx.waist;
        } else if (k === "shoes") {
          mark = idx.foot;
          lines.push(fmt(R.shoe, { size: label(mark) }));
        } else {
          mark = "diameter" in idx ? idx.diameter : idx.circumference;
          lines.push(fmt(R.ring, { size: label(mark) }));
        }
        show(mark, lines, D.tips[k]);
      });
    });
  }

  // 15. Armario cápsula: cuenta los conjuntos, propone looks y la pieza que más sumaría.
  const cap = $("[data-capsule]");
  if (cap) {
    cap.hidden = false;
    const boxes = $$("input[type=checkbox]", cap);
    const byId = Object.fromEntries(boxes.map((b) => [b.value, {
      id: b.value, group: b.dataset.group, seasons: b.dataset.seasons.split(" "),
      name: $(".cap-name", b.parentNode).textContent, svg: $("svg", b.parentNode).outerHTML,
    }]));
    let season = "all";
    const inSeason = (p) => season === "all" || p.seasons.includes(season);
    // Un conjunto vale si todas sus piezas comparten al menos una temporada (de las elegidas).
    const fits = (set) => (season === "all" ? ["w", "c"] : [season]).some((s) => set.every((p) => p.seasons.includes(s)));
    const outfits = (ids) => {
      const its = ids.map((id) => byId[id]);
      const g = (name) => its.filter((p) => p.group === name);
      const bases = [...g("tops").flatMap((t) => g("bottoms").map((b) => [t, b])), ...g("dresses").map((d) => [d])];
      const res = [];
      for (const base of bases) for (const shoe of g("shoes")) for (const layer of [null, ...g("layers")]) {
        const set = layer ? [...base, layer, shoe] : [...base, shoe];
        if (fits(set)) res.push(set);
      }
      return res;
    };
    const selected = () => boxes.filter((b) => b.checked).map((b) => b.value);
    const shuffle = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const looks = $("[data-cap-looks]", cap), next = $("[data-cap-next]", cap);
    let all = [];
    const drawLooks = () => {
      looks.hidden = !all.length;
      $(".cap-grid", looks).innerHTML = shuffle(all).slice(0, 6).map((set) => `<li class="cap-look">
        <div class="cap-look-art">${set.map((p) => `<span class="cap-${p.group}">${p.svg}</span>`).join("")}</div>
        <p>${set.map((p) => esc(p.name)).join(" · ")}</p></li>`).join("");
      $("[data-cap-more]", looks).hidden = all.length <= 6;
    };
    const render = (save = true) => {
      const ids = selected();
      all = outfits(ids);
      const n = all.length;
      $("[data-cap-n]", cap).textContent = n;
      $("[data-cap-unit]", cap).textContent = n === 1 ? cap.dataset.one : cap.dataset.many;
      $("[data-cap-pieces]", cap).textContent = ids.length ? fmt(cap.dataset.pieces, { n: ids.length }) : "";
      const its = ids.map((id) => byId[id]).filter(inSeason);
      const has = (g) => its.some((p) => p.group === g);
      let hint = cap.dataset.empty;
      if (ids.length) {
        if (!(has("tops") && has("bottoms")) && !has("dresses")) hint = cap.dataset.needBase;
        else if (!has("shoes")) hint = cap.dataset.needShoes;
        else if (n) hint = fmt(cap.dataset.ratio, { avg: (all.reduce((s, set) => s + set.length, 0) / ids.length).toLocaleString(document.documentElement.lang, { maximumFractionDigits: 1 }) });
      }
      $("[data-cap-hint]", cap).textContent = hint;
      // La pieza que más conjuntos añadiría (las tres mejores).
      const best = boxes.filter((b) => !b.checked)
        .map((b) => ({ p: byId[b.value], gain: outfits([...ids, b.value]).length - n }))
        .filter((c) => c.gain > 0).sort((a, b) => b.gain - a.gain).slice(0, 3);
      next.hidden = !best.length || !ids.length;
      $("ul", next).innerHTML = best.map(({ p, gain }) => `<li><button type="button" data-add="${p.id}"><span class="cap-${p.group}">${p.svg}</span><span>${esc(p.name)}</span><strong>${esc(fmt(cap.dataset.next, { n: gain }))}</strong></button></li>`).join("");
      $$(".cap-item", cap).forEach((l) => l.classList.toggle("is-off", !inSeason(byId[$("input", l).value])));
      drawLooks();
      if (save) saveResult("wardrobe", ids);
    };
    $("[data-cap-form]", cap).addEventListener("change", () => render());
    next.addEventListener("click", (e) => {
      const b = e.target.closest("[data-add]");
      if (!b) return;
      const box = boxes.find((x) => x.value === b.dataset.add);
      box.checked = true;
      render();
      box.focus();
    });
    $$("[data-season]", cap).forEach((btn) => btn.addEventListener("click", () => {
      season = btn.dataset.season;
      $$("[data-season]", cap).forEach((b) => b.setAttribute("aria-checked", String(b === btn)));
      render(false);
    }));
    $("[data-cap-starter]", cap).addEventListener("click", () => {
      const starter = cap.dataset.starter.split(" ");
      boxes.forEach((b) => (b.checked = starter.includes(b.value)));
      render();
    });
    $("[data-cap-clear]", cap).addEventListener("click", () => { boxes.forEach((b) => (b.checked = false)); render(); });
    $("[data-cap-more]", cap).addEventListener("click", drawLooks);
    const saved = getProfile().wardrobe;
    if (Array.isArray(saved)) boxes.forEach((b) => (b.checked = saved.includes(b.value)));
    render(false);
  }

  // 16. Creador de moodboards: un tablero SVG de 1000×1500 que se descarga como PNG.
  //     La elección vive en el enlace (#r=…&p=…), así se puede compartir o retomar.
  const mbEl = $("[data-moodboard]");
  if (mbEl) {
    mbEl.hidden = false;
    const D = JSON.parse($("[data-mb-data]").textContent);
    const W = 1000, H = 1500, MAX = 4;
    const ids = (list) => list.map((x) => x.id);
    const st = { room: "salon", pal: D.palettes[0].id, mats: ["ratan", "lino", "terracota"], els: ["planta", "alfombra", "farol"], title: "" };
    const q = new URLSearchParams(location.hash.slice(1));
    if (ids(D.rooms).includes(q.get("r"))) st.room = q.get("r");
    if (ids(D.palettes).includes(q.get("p"))) st.pal = q.get("p");
    if (q.has("m")) st.mats = q.get("m").split(",").filter((m) => ids(D.materials).includes(m)).slice(0, MAX);
    if (q.has("e")) st.els = q.get("e").split(",").filter((m) => ids(D.elements).includes(m)).slice(0, MAX);
    if (q.has("t")) st.title = q.get("t").slice(0, 36);
    const titleIn = $("[data-mb-title]", mbEl);
    titleIn.value = st.title;
    const board = $("[data-mb-board]", mbEl);
    const pal = () => D.palettes.find((p) => p.id === st.pal);
    // Los 5 colores de la paleta se reparten entre los 8 tonos de las ilustraciones.
    const motifColors = (c) => ({ linen: mixHex(c[0], 0.55), rose: mixHex(c[1], 0.45), saffron: c[2], plum: c[3], ink: mixHex(c[3], -0.45), sage: c[4], turq: mixHex(c[4], -0.3), madder: c[1] });
    const motif = (name, id, mc) => Object.entries(D.sentinels).reduce((s, [k, hex]) => s.replaceAll(hex, mc[k]), D.motifs[name].replaceAll("__ID__", id));
    const build = () => {
      const p = pal(), c = p.colors.map((x) => x.hex), mc = motifColors(c);
      const room = D.rooms.find((r) => r.id === st.room);
      const ink = "#2B1E3F", deep = mixHex(c[3], -0.3);
      const texts = [];
      const T = (x, y, text, size, family, fill, opts = {}) => texts.push({ x, y, text, size, family, fill, weight: opts.weight || 400, anchor: opts.anchor || "middle", max: opts.max || 900 });
      const arch = "M70 980V470A265 265 0 0 1 600 470V980Z";
      let s = `<defs>${st.mats.map((m) => D.materials.find((x) => x.id === m).pattern).join("")}<clipPath id="mb-arch"><path d="${arch}"/></clipPath></defs>`;
      s += `<rect width="${W}" height="${H}" fill="${mixHex(c[0], 0.6)}"/>`;
      s += `<rect x="28" y="28" width="${W - 56}" height="${H - 56}" rx="26" fill="none" stroke="${c[3]}" stroke-opacity=".4" stroke-width="4" stroke-dasharray="2 16" stroke-linecap="round"/>`;
      s += `<path d="${arch}" fill="${c[0]}"/><g clip-path="url(#mb-arch)"><circle cx="335" cy="430" r="150" fill="${mixHex(c[1], 0.5)}"/><rect x="70" y="880" width="530" height="100" fill="${mixHex(c[2], -0.1)}" opacity=".35"/></g>`;
      s += `<path d="${arch}" fill="none" stroke="${c[3]}" stroke-width="4"/>`;
      s += `<svg x="105" y="430" width="460" height="460" viewBox="0 0 200 200">${motif(room.motif, "mb-hero", mc)}</svg>`;
      p.colors.forEach((col, i) => {
        const y = 210 + i * 156;
        s += `<rect x="640" y="${y}" width="118" height="138" rx="59" fill="${col.hex}" stroke="rgba(43,30,63,.18)" stroke-width="2"/>`;
        T(782, y + 64, col.name, col.name.length > 12 ? 24 : 30, "Source Serif", ink, { weight: 600, anchor: "start", max: 176 });
        T(782, y + 102, col.hex, 24, "Source Serif", "#4b3d57", { anchor: "start", max: 180 });
      });
      const row = (n, size, gap) => { const total = n * size + (n - 1) * gap; return (i) => (W - total) / 2 + i * (size + gap); };
      const mx = row(st.mats.length, 190, 26);
      st.mats.forEach((id, i) => {
        const x = mx(i), y = 1020, rot = [-2, 1.5, -1, 2][i];
        s += `<g transform="rotate(${rot} ${x + 95} ${y + 95})"><rect x="${x}" y="${y}" width="190" height="190" rx="22" fill="url(#mt-${id})" stroke="rgba(43,30,63,.2)" stroke-width="2"/>`;
        s += `<rect x="${x + 55}" y="${y - 14}" width="80" height="28" fill="${c[2]}" opacity=".6" transform="rotate(-5 ${x + 95} ${y})"/></g>`;
        T(x + 95, y + 236, D.materials.find((m) => m.id === id).name, 26, "Source Serif", ink, { max: 200 });
      });
      const ex = row(st.els.length, 150, 40);
      st.els.forEach((id, i) => {
        const x = ex(i), y = 1280;
        s += `<circle cx="${x + 75}" cy="${y + 75}" r="75" fill="${mixHex(c[1 + (i % 4)], 0.55)}"/>`;
        s += `<svg x="${x + 12}" y="${y + 12}" width="126" height="126" viewBox="0 0 200 200">${motif(id, `mb-e${i}`, mc)}</svg>`;
      });
      T(W / 2, 122, st.title || D.defaultTitle, 64, "Caprasimo", ink, { max: 880 });
      T(W / 2, 176, `${room.name} · ${p.name}`, 42, "Caveat", deep, { weight: 600, max: 880 });
      T(W / 2, 1470, D.site, 28, "Caprasimo", deep);
      return { shapes: s, texts };
    };
    const svgText = (t) => `<text x="${t.x}" y="${t.y}" font-family="${t.family}" font-size="${t.size}" font-weight="${t.weight}" fill="${t.fill}" text-anchor="${t.anchor}"${t.text.length * t.size * 0.55 > t.max ? ` textLength="${t.max}" lengthAdjust="spacingAndGlyphs"` : ""}>${esc(t.text)}</text>`;
    const draw = (remember = true) => {
      const { shapes, texts } = build();
      board.innerHTML = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${shapes}${texts.map(svgText).join("")}</svg>`;
      const room = D.rooms.find((r) => r.id === st.room);
      board.setAttribute("aria-label", fmt(mbEl.dataset.boardLabel, { room: room.name, palette: pal().name }));
      // Mandos: estado, límite de 4 y miniaturas con los colores de la paleta.
      $$("[data-room]", mbEl).forEach((b) => b.setAttribute("aria-checked", String(b.dataset.room === st.room)));
      $$("[data-pal]", mbEl).forEach((b) => b.setAttribute("aria-checked", String(b.dataset.pal === st.pal)));
      for (const [attr, list] of [["mat", st.mats], ["el", st.els]]) {
        $$(`[data-${attr}]`, mbEl).forEach((b) => {
          const on = list.includes(b.dataset[attr]);
          b.setAttribute("aria-pressed", String(on));
          b.disabled = !on && list.length >= MAX;
        });
      }
      const mc = motifColors(pal().colors.map((x) => x.hex));
      $$("[data-ico]", mbEl).forEach((sp, i) => (sp.innerHTML = `<svg viewBox="0 0 200 200" aria-hidden="true">${motif(sp.dataset.ico, `mb-i${i}`, mc)}</svg>`));
      if (remember) history.replaceState(null, "", `#${new URLSearchParams({ r: st.room, p: st.pal, m: st.mats.join(","), e: st.els.join(","), t: st.title })}`);
    };
    // Miniaturas de las texturas (una vez: no dependen de la paleta).
    $$("[data-sw]", mbEl).forEach((sp) => {
      const m = D.materials.find((x) => x.id === sp.dataset.sw);
      sp.innerHTML = `<svg viewBox="0 0 40 40" aria-hidden="true"><defs>${m.pattern.replaceAll(`mt-${m.id}`, `mt-${m.id}-ico`)}</defs><rect width="40" height="40" rx="20" fill="url(#mt-${m.id}-ico)"/></svg>`;
    });
    mbEl.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.room) st.room = b.dataset.room;
      else if (b.dataset.pal) st.pal = b.dataset.pal;
      else if (b.dataset.mat || b.dataset.el) {
        const list = b.dataset.mat ? st.mats : st.els, id = b.dataset.mat || b.dataset.el;
        const at = list.indexOf(id);
        if (at >= 0) list.splice(at, 1); else if (list.length < MAX) list.push(id);
      } else return;
      draw();
    });
    titleIn.addEventListener("input", () => { st.title = titleIn.value.trim(); draw(); });
    const pick = (list, n) => [...list].sort(() => Math.random() - 0.5).slice(0, n);
    $("[data-mb-random]", mbEl).addEventListener("click", () => {
      st.room = pick(ids(D.rooms), 1)[0];
      st.pal = pick(ids(D.palettes), 1)[0];
      st.mats = pick(ids(D.materials), 3 + Math.round(Math.random()));
      st.els = pick(ids(D.elements), 3 + Math.round(Math.random()));
      draw();
    });
    const toPng = async () => {
      const { shapes, texts } = build();
      await loadFonts(["64px Caprasimo", "600 42px Caveat", "600 30px 'Source Serif'"]);
      const url = URL.createObjectURL(new Blob([`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${shapes}</svg>`], { type: "image/svg+xml" }));
      try {
        const img = new Image();
        img.src = url;
        await img.decode();
        const cv = document.createElement("canvas");
        cv.width = W; cv.height = H;
        const x = cv.getContext("2d");
        x.drawImage(img, 0, 0);
        for (const t of texts) {
          x.font = `${t.weight} ${t.size}px "${t.family}", Georgia, serif`;
          x.fillStyle = t.fill;
          x.textAlign = t.anchor === "middle" ? "center" : "left";
          x.fillText(t.text, t.x, t.y, t.max);
        }
        return await new Promise((ok) => cv.toBlob(ok, "image/png"));
      } finally { URL.revokeObjectURL(url); }
    };
    const fileName = () => `moodboard-${norm(st.title || D.defaultTitle).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "boho"}.png`;
    $("[data-mb-download]", mbEl).addEventListener("click", async () => downloadBlob(await toPng(), fileName()));
    const shareBtn = $("[data-mb-share]", mbEl);
    shareBtn.hidden = !canShareFiles();
    shareBtn.addEventListener("click", async () => shareBlob(await toPng(), fileName(), st.title || D.defaultTitle));
    $("[data-mb-link]", mbEl).addEventListener("click", async (e) => {
      const btn = e.currentTarget, old = btn.textContent;
      draw();
      try { await navigator.clipboard.writeText(location.href); } catch { return; }
      btn.textContent = mbEl.dataset.copied;
      setTimeout(() => (btn.textContent = old), 1600);
    });
    draw(false);
  }
})();
