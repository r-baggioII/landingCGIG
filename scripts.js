(() => {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const porId = Object.fromEntries(PROYECTOS.map((p) => [p.id, p]));
  const punto = (color) => `<span class="punto" style="--c:${color}"></span>`;
  const conexionesDe = (id) => CONEXIONES.filter((c) => c[0] === id || c[1] === id)
    .map((c) => ({ otro: porId[c[0] === id ? c[1] : c[0]], texto: c[3] }));

  /* ---------- Personas ---------- */
  const iniciales = (n) => n.split(" ").slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const persona = (p) => `<li class="persona">${p.foto
    ? `<img src="assets/equipo/${p.foto}.jpg" alt="${p.nombre}" width="320" height="320" loading="lazy">`
    : `<span class="persona__ini" aria-hidden="true">${iniciales(p.nombre)}</span>`}
    <span class="persona__txt"><strong>${p.nombre}</strong><span>${p.rol}</span></span></li>`;

  $("#equipo-tarjetas").innerHTML = TARJETAS_EQUIPO.map((t) => `
    <section class="equipo-card">
      <header>${punto(porId[t.id].color)}<h2>${t.titulo}</h2><a class="link" href="#proyectos/${porId[t.id].slug}" aria-label="Ver proyecto ${t.titulo}">Ver proyecto →</a></header>
      <ul>${EQUIPO[t.id].map(persona).join("")}</ul>
    </section>`).join("") + `
    <section class="equipo-card equipo-card--direccion">
      <header>${punto("#FFFF66")}<h2>Dirección</h2></header>
      <ul>${EQUIPO.micelio.map(persona).join("")}</ul>
    </section>`;
  $("#liderazgo").innerHTML = EQUIPO.micelio.map(persona).join("");

  /* ---------- Red de proyectos ---------- */
  const HUB = { x: 560, y: 320 }, R = 48, ANCHO = 1080, ALTO = 700;
  const red = $("#red"), svg = $("#red-lineas"), capa = $("#red-etiquetas");

  // Curva cúbica entre dos puntos, como una hifa de micelio
  const hifa = (a, b, k) => {
    const dx = b.x - a.x, dy = b.y - a.y;
    return [a, { x: a.x + dx * 0.33 - dy * k, y: a.y + dy * 0.33 + dx * k },
      { x: a.x + dx * 0.68 + dy * k * 0.7, y: a.y + dy * 0.68 - dx * k * 0.7 }, b];
  };
  const trazo = ([a, b, c, d]) => `M${a.x} ${a.y} C${b.x} ${b.y} ${c.x} ${c.y} ${d.x} ${d.y}`;
  const enCurva = (p, t) => {
    const u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
    return { x: p.reduce((s, q, i) => s + q.x * w[i], 0), y: p.reduce((s, q, i) => s + q.y * w[i], 0) };
  };

  const aristas = CONEXIONES.map((c, i) => {
    const k = (i % 2 ? 1 : -1) * (0.09 + (i % 3) * 0.025);
    return { a: c[0], b: c[1], etiqueta: c[2], curva: hifa(porId[c[0]], porId[c[1]], k), fina: hifa(porId[c[0]], porId[c[1]], -k * 0.75) };
  });
  svg.innerHTML = PROYECTOS.map((p, i) => `<path class="radio" data-a="${p.id}" d="${trazo(hifa(HUB, p, (i % 2 ? 1 : -1) * 0.07))}"/>`).join("") +
    aristas.map((e) => `<g class="arista" data-a="${e.a}" data-b="${e.b}"><path class="fina" d="${trazo(e.fina)}"/><path class="gruesa" d="${trazo(e.curva)}"/><path class="flujo" d="${trazo(e.curva)}"/></g>`).join("");

  $("#red-nodos").innerHTML = PROYECTOS.map((p) => `
    <a class="nodo" data-id="${p.id}" href="#proyectos/${p.slug}" aria-label="Abrir proyecto ${p.nombre}" style="left:${p.x - 75}px;top:${p.y - R}px;--c:${p.color}">
      <span class="nodo__emblema"><img src="assets/emblemas/${p.id}.png" alt="" width="96" height="96"></span>
      <span class="nodo__nombre">${punto(p.color)}${p.nombre}</span>
    </a>`).join("");

  const pisan = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
  const cajasNodos = [...PROYECTOS, HUB].map((p) => ({ l: p.x - 62, r: p.x + 62, t: p.y - 60, b: p.y + 82 }));

  // Flecha apoyada sobre la curva, apuntando al nodo del extremo final
  const flecha = (curva) => {
    const fin = curva[3], porDebajo = curva[2].y - fin.y > Math.abs(curva[2].x - fin.x) * 0.6;
    const d = R + (porDebajo ? 40 : 16); // si llega desde abajo, deja libre el nombre del proyecto
    let t = 1, q = fin;
    while (t > 0.5 && Math.hypot(fin.x - q.x, fin.y - q.y) < d) q = enCurva(curva, t -= 0.005);
    const s = enCurva(curva, t + 0.01), ang = Math.atan2(s.y - q.y, s.x - q.x);
    return `<span class="flecha" style="left:${q.x}px;top:${q.y}px;transform:translate(-50%,-50%) rotate(${ang}rad)"></span>`;
  };

  const resaltar = (id) => {
    red.classList.toggle("activa", !!id);
    const vecinos = new Set([id]);
    $$(".arista, .radio", svg).forEach((el) => {
      const act = !!id && (el.dataset.a === id || el.dataset.b === id);
      el.classList.toggle("on", act);
      if (act && el.dataset.b) vecinos.add(el.dataset.a).add(el.dataset.b);
    });
    $$(".nodo", red).forEach((n) => {
      n.classList.toggle("sel", n.dataset.id === id);
      n.classList.toggle("on", vecinos.has(n.dataset.id));
    });
    if (!id) { capa.innerHTML = ""; return; }
    const act = aristas.filter((e) => e.a === id || e.b === id);
    capa.innerHTML = act.map((e) => flecha(e.curva) + flecha([...e.curva].reverse())).join("") +
      act.map((e) => `<span class="pildora">${e.etiqueta}</span>`).join("");
    // Cada etiqueta queda sobre su línea, en el punto que menos se superpone con el resto
    const puestas = [];
    $$(".pildora", capa).forEach((el, i) => {
      const w = el.offsetWidth / 2 + 3, h = el.offsetHeight / 2 + 3;
      let mejor = null;
      for (const t of [0.5, 0.45, 0.55, 0.4, 0.6, 0.35, 0.65, 0.3, 0.7, 0.25, 0.75, 0.2, 0.8]) {
        const p = enCurva(act[i].curva, t);
        p.x = Math.min(ANCHO - w, Math.max(w, p.x));
        const c = { l: p.x - w, r: p.x + w, t: p.y - h, b: p.y + h };
        const costo = puestas.reduce((s, q) => s + 3 * pisan(c, q), 0) + cajasNodos.reduce((s, q) => s + pisan(c, q), 0);
        if (!mejor || costo < mejor.costo) mejor = { costo, p, c };
        if (!costo) break;
      }
      puestas.push(mejor.c);
      el.style.left = mejor.p.x + "px";
      el.style.top = mejor.p.y + "px";
    });
  };
  $$(".nodo", red).forEach((n) => {
    n.addEventListener("mouseenter", () => resaltar(n.dataset.id));
    n.addEventListener("mouseleave", () => resaltar(null));
    n.addEventListener("focus", () => resaltar(n.dataset.id));
    n.addEventListener("blur", () => resaltar(null));
  });

  /* ---------- Ficha de proyecto ---------- */
  const pintarFicha = (p) => {
    const equipo = EQUIPO[p.id];
    $("#ficha").innerHTML = `
      <div class="wrap volver"><a class="link" href="#proyectos">← Volver a la red de proyectos</a></div>
      <section class="wrap ficha__cab">
        <div class="ficha__logos"><img class="ficha__cgic" src="assets/logos/cgic-negro.svg" alt="CGIC"><span class="regla"></span><img class="ficha__logo" src="assets/logos/${p.id}.png" alt="Logo de ${p.nombre}" translate="no"></div>
        ${p.programaMicelio ? `<div class="ficha__programa">Parte del programa <img src="assets/logos/micelio-sticker.png" alt="Micelio"></div>` : ""}
        <div class="ficha__etapa">${punto(p.color)}${p.etapa}</div>
        <h1 tabindex="-1">${p.nombre}</h1>
        <p class="ficha__que">${p.que}</p>
      </section>
      <div class="fondo-piedra"><div class="wrap ficha__cols">
        <section><h2>Alcance</h2><p>${p.alcance}</p></section>
        <section><h2>Organizaciones con las que se articula</h2><ul class="guiones">${p.orgs.map((o) => `<li>${o}</li>`).join("")}</ul></section>
        <section><h2>Equipo</h2>${equipo ? `<ul class="personas-fila">${equipo.map(persona).join("")}</ul>` : "<p>[A completar]</p>"}</section>
      </div></div>
      <section class="wrap seccion">
        <p class="etiqueta">Entramado</p>
        <h2 class="t2">Se conecta con</h2>
        <div class="grilla">${conexionesDe(p.id).map((k) => `
          <a class="card" href="#proyectos/${k.otro.slug}"><span class="card__nombre">${punto(k.otro.color)}${k.otro.nombre}</span><span>${k.texto}</span><span class="card__cta">Ir a este proyecto →</span></a>`).join("")}
        </div>
        <a class="btn btn--borde" href="#proyectos">Ver toda la red</a>
      </section>`;
  };

  /* ---------- Línea del tiempo ---------- */
  $("#hitos").innerHTML = HITOS.map((h, i) => `
    <li class="hito${h.reciente ? " hito--reciente" : ""}">
      <span class="hito__fecha">${h.fecha}</span>
      <div class="hito__cuerpo">
        ${h.fotos
          ? `<button type="button" aria-expanded="false" aria-controls="fotos-${i}"><strong>${h.titulo}</strong><span>${h.texto}</span><span class="hito__cta">Ver fotos +</span></button>
        <div class="hito__fotos" id="fotos-${i}" hidden>${h.fotos.map(([f, alt]) => `<img src="assets/fotos/${f}.jpg" alt="${alt}" width="900" height="675" loading="lazy">`).join("")}</div>`
          : `<div class="hito__texto"><strong>${h.titulo}</strong><span>${h.texto}</span></div>`}
      </div>
    </li>`).join("");
  $$("#hitos button").forEach((b) => b.addEventListener("click", () => {
    const abrir = b.getAttribute("aria-expanded") !== "true";
    $$("#hitos button").forEach((o) => {
      const a = o === b && abrir;
      o.setAttribute("aria-expanded", a);
      $(".hito__cta", o).textContent = a ? "Ocultar fotos −" : "Ver fotos +";
      o.nextElementSibling.hidden = !a;
    });
  }));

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
  const elegirDocs = filtros("antecedentes", $("#docs-filtros"), (v) => {
    $("#docs").innerHTML = DOCUMENTOS[v].map((d) => {
      const fila = `<span>${d.titulo}</span><span class="doc__meta">${d.meta}</span>`;
      return `<li>${d.url ? `<a href="${d.url}" target="_blank" rel="noopener">${fila}</a>` : `<div>${fila}</div>`}</li>`;
    }).join("");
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
    let pantalla = vista;
    if (vista === "proyectos" && slug) {
      const p = PROYECTOS.find((q) => q.slug === slug);
      if (p) { pintarFicha(p); pantalla = "ficha"; titulo = p.nombre; }
    }
    resaltar(null);
    $$("[data-vista]").forEach((v) => { v.hidden = v.dataset.vista !== pantalla; });
    const activa = vista === "cgic" ? "proyectos" : vista;
    $$("#menu a").forEach((a) => a.getAttribute("href") === "#" + activa ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
    document.title = (titulo ? titulo + " · " : "") + "CGIC — Centro de Gestión Integral de Crisis";
    abrirMenu(false);
    if (vista === "antecedentes") elegirDocs(slug);
    if (vista === "noticias") elegirNoticias(slug);
    if (pantalla === "proyectos") { const c = $("#red-scroll"); c.scrollLeft = HUB.x - c.clientWidth / 2; }
    if (ancla) { document.getElementById(ancla).scrollIntoView(); return; }
    window.scrollTo(0, previa);
    if (!inicial) $(`[data-vista="${pantalla}"] h1`)?.focus({ preventScroll: true });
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
