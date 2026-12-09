// Boho Chic — mejoras progresivas. La web funciona completa sin este archivo.
(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 1. El atrapasueños de la cabecera se balancea con la velocidad del scroll.
  const swing = document.querySelector(".brand-hang .m-sway");
  if (swing && !reduceMotion) {
    let lastY = window.scrollY;
    let settle;
    window.addEventListener(
      "scroll",
      () => {
        const dy = window.scrollY - lastY;
        lastY = window.scrollY;
        const angle = Math.max(-14, Math.min(14, -dy * 0.6));
        swing.style.setProperty("--swing", `${angle.toFixed(1)}deg`);
        clearTimeout(settle);
        settle = setTimeout(() => swing.style.setProperty("--swing", "0deg"), 120);
      },
      { passive: true },
    );
  }

  // 2. Aparición suave de tarjetas al entrar en pantalla.
  if (!reduceMotion && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    document.querySelectorAll(".card, .swatches li, .terms > div").forEach((el, i) => {
      if (el.getBoundingClientRect().top < window.innerHeight) return; // lo visible no se oculta
      el.classList.add("reveal");
      el.style.transitionDelay = `${(i % 3) * 80}ms`;
      io.observe(el);
    });
  }

  // 3. Índice del artículo: resalta la sección que se está leyendo.
  const tocLinks = [...document.querySelectorAll(".toc a[href^='#']")];
  if (tocLinks.length && "IntersectionObserver" in window) {
    const map = new Map(tocLinks.map((a) => [decodeURIComponent(a.hash.slice(1)), a]));
    const spy = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          tocLinks.forEach((a) => a.classList.remove("is-active"));
          map.get(e.target.id)?.classList.add("is-active");
        }
      },
      { rootMargin: "0px 0px -70% 0px" },
    );
    map.forEach((_, id) => {
      const el = document.getElementById(id);
      if (el) spy.observe(el);
    });
  }

  // 4. Buscador (solo en /buscar/).
  const form = document.querySelector("form.search");
  if (form) {
    const input = form.querySelector("input");
    const status = document.getElementById("search-status");
    const list = document.getElementById("search-results");
    const norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
    let index;

    const run = async (q) => {
      const terms = norm(q).split(/\s+/).filter((t) => t.length > 1);
      list.innerHTML = "";
      if (!terms.length) {
        status.textContent = "Escribe al menos una palabra de dos letras.";
        return;
      }
      index ??= await fetch("/search-index.json").then((r) => r.json());
      const results = index
        .map((item) => {
          const title = norm(item.t);
          const hay = norm(`${item.t} ${item.d} ${item.k} ${item.c}`);
          let score = 0;
          for (const t of terms) {
            if (!hay.includes(t)) return null;
            score += title.includes(t) ? 3 : 1;
          }
          return { item, score };
        })
        .filter(Boolean)
        .sort((a, b) => b.score - a.score);
      status.textContent = results.length
        ? `${results.length} ${results.length === 1 ? "resultado" : "resultados"} para «${q}».`
        : `No hay resultados para «${q}». Prueba con otra palabra o revisa el índice de temas.`;
      list.innerHTML = results
        .map(({ item }) => `<li><a href="${esc(item.u)}">${esc(item.t)}</a><p>${esc(item.c)} · ${esc(item.d)}</p></li>`)
        .join("");
    };

    const q = new URLSearchParams(location.search).get("q");
    if (q) {
      input.value = q;
      run(q);
    }
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const value = input.value.trim();
      history.replaceState(null, "", value ? `?q=${encodeURIComponent(value)}` : location.pathname);
      run(value);
    });
  }
})();
