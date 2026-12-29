(() => {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const punto = (color) => `<span class="punto" style="--c:${color}"></span>`;

  /* ---------- Personas ---------- */
  const iniciales = (n) => n.split(" ").slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const persona = (p) => `<li class="persona">${p.foto
    ? `<img src="assets/equipo/${p.foto}.jpg" alt="${p.nombre}" width="320" height="320" loading="lazy">`
    : `<span class="persona__ini" aria-hidden="true">${iniciales(p.nombre)}</span>`}
    <span class="persona__txt"><strong>${p.nombre}</strong><span>${p.rol}</span></span></li>`;

  $("#liderazgo").innerHTML = EQUIPO.micelio.map(persona).join("");

  /* ---------- Documentos y noticias ---------- */
  // El filtro elegido queda en la dirección (#noticias/gestionar), así se puede compartir
  const filtros = (vista, cont, alElegir) => {
    const botones = $$("button", cont);
    const elegir = (v) => {
      const b = botones.find((o) => o.dataset.v === v) || botones[0];
      botones.forEach((o) => o.setAttribute("aria-pressed", o === b));
      alElegir(b.dataset.v);
    };
    botones.forEach((b, i) => b.addEventListener("click", () => {
      elegir(b.dataset.v);
      history.replaceState(history.state, "", `#${vista}${i ? "/" + b.dataset.v : ""}`);
    }));
    return elegir;
  };
  // Cada documento va en la lista y su portada, en la pila de al lado (ver antecedentes.js)
  const portada = (d) => `<img src="assets/portadas/${d.portada}.webp" alt="" loading="lazy">`;
  const elegirDocs = filtros("antecedentes", $("#docs-filtros"), (v) => {
    $("#docs").innerHTML = DOCUMENTOS[v].map((d) => {
      const fila = `${portada(d)}<span>${d.titulo}</span><span class="doc__meta">${d.meta}</span>`;
      return `<li>${d.url ? `<a href="${d.url}" target="_blank" rel="noopener">${fila}</a>` : `<div>${fila}</div>`}</li>`;
    }).join("");
    $("#docs-mesa").innerHTML = DOCUMENTOS[v].map((d, i) => `<span${i ? "" : ` class="arriba"`} style="--n:${i}">${portada(d)}</span>`).join("");
  });
  const elegirNoticias = filtros("noticias", $("#noticias-filtros"), (v) => {
    const lista = NOTICIAS.filter((n) => v === "todas" || n.categoria.toLowerCase() === v);
    $("#noticias-lista").innerHTML = lista.map((n) => `
      <article class="noticia" style="--c:${COLOR_NOTICIA[n.categoria]}">
        ${n.imagen ? `<img class="noticia__img" src="${n.imagen}" alt="">` : `<div class="noticia__img">[Imagen]</div>`}
        <div class="noticia__meta"><span>${punto(COLOR_NOTICIA[n.categoria])}${n.categoria}</span><span>${n.fecha}</span></div>
        <h2>${n.titulo}</h2><p>${n.resumen}</p>
        ${n.url ? `<a class="link" href="${n.url}">Leer más →</a>` : `<span class="link link--inactivo">Leer más →</span>`}
      </article>`).join("") || "<p>Todavía no hay noticias en esta categoría.</p>";
  });

  /* ---------- Navegación entre espacios (por hash) ---------- */
  const TITULOS = { inicio: "", proyectos: "Proyectos", cgic: "Conocé CGIC", antecedentes: "Antecedentes", "quienes-somos": "Quiénes somos", noticias: "Noticias", sumate: "Sumate" };
  // Oculta, #noticias lleva a Inicio
  if (MOSTRAR_NOTICIAS) $$('a[href="#noticias"]').forEach((a) => { a.hidden = false; });
  else delete TITULOS.noticias;
  const menu = $("#menu"), botonMenu = $("#menu-boton");
  const abrirMenu = (si) => {
    menu.classList.toggle("abierto", si);
    botonMenu.setAttribute("aria-expanded", si);
    botonMenu.textContent = si ? "Cerrar" : "Menú";
  };
  botonMenu.addEventListener("click", () => abrirMenu(!menu.classList.contains("abierto")));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu.classList.contains("abierto")) { abrirMenu(false); botonMenu.focus(); }
  });

  // Posición de lectura por entrada del historial: "atrás" vuelve al mismo lugar
  history.scrollRestoration = "manual";
  const posiciones = new Map();
  let clave;
  window.addEventListener("scroll", () => posiciones.set(clave, window.scrollY), { passive: true });

  const mostrar = (inicial) => {
    const ruta = location.hash.slice(1);
    const visitada = history.state?.clave;
    clave = visitada || String(Date.now() + Math.random());
    if (!visitada) history.replaceState({ clave }, "");
    const previa = posiciones.get(clave) || 0;
    let [vista, slug] = ruta.split("/"), titulo;
    const ancla = vista === "que-es" || vista === "contacto" ? vista : null;
    if (!(vista in TITULOS)) { vista = "inicio"; slug = undefined; }
    titulo = TITULOS[vista];
    // Con #proyectos/slug, red.js abre la ficha de ese proyecto
    if (vista === "proyectos" && slug) titulo = PROYECTOS.find((q) => q.slug === slug)?.nombre || titulo;
    $$("[data-vista]").forEach((v) => { v.hidden = v.dataset.vista !== vista; });
    const activa = vista === "cgic" ? "proyectos" : vista;
    $$("#menu a").forEach((a) => a.getAttribute("href") === "#" + activa ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
    document.title = (titulo ? titulo + " · " : "") + "CGIC — Centro de Gestión Integral de Crisis";
    abrirMenu(false);
    if (vista === "antecedentes") elegirDocs(slug);
    if (vista === "noticias") elegirNoticias(slug);
    if (ancla) { document.getElementById(ancla).scrollIntoView(); return; }
    window.scrollTo(0, previa);
    if (!inicial) $(`[data-vista="${vista}"] h1`)?.focus({ preventScroll: true });
  };
  window.addEventListener("hashchange", () => mostrar(false));
  // Anclas dentro de la vista actual: bajan sin cambiar de espacio
  document.addEventListener("click", (ev) => {
    const a = ev.target.closest("a[data-ancla]");
    if (!a) return;
    ev.preventDefault();
    const destino = $(a.getAttribute("href"));
    if (destino.tabIndex === -1) destino.focus({ preventScroll: true });
    destino.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  });
  mostrar(true);
})();
