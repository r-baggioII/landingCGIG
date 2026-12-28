/* Antecedentes, línea del tiempo: una sola línea que avanza con el scroll, hacia adelante y hacia atrás.
   Rodea cada antecedente, abre su foto y sigue; en el último se convierte en el isotipo de CGIC.
   El recorrido se calcula midiendo la página: si cambian los textos o se suman antecedentes en data.js, se acomoda solo. */
(() => {
  "use strict";
  const seccion = document.querySelector(".trayecto");
  if (!seccion) return;
  const $ = (s, d = seccion) => d.querySelector(s);
  const fija = $(".trayecto__fija"), pista = $(".trayecto__pista"), linea = $(".trayecto__linea"), lista = $("#hitos");
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");
  const tramo = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const suave = (k) => k * k * (3 - 2 * k);

  /* ---------- Contenido ---------- */
  const foto = ([archivo, alt, encuadre], clase, n) => `<button type="button" class="${clase}" data-foto="${n}" tabindex="-1"${encuadre ? ` style="--encuadre:${encuadre}"` : ""}><img src="assets/fotos/${archivo}.jpg" alt="${alt}" loading="lazy"></button>`;
  const PLANES = `<svg viewBox="-2 -2 4 4" aria-hidden="true">
    <g><circle cx="-1" cy="-1" r="1" fill="${COLOR.prevenir}"/><text x="-1" y="-1">Prevenir</text></g>
    <g><circle cx="1" cy="-1" r="1" fill="${COLOR.gestionar}"/><text x="1" y="-1">Gestionar</text></g>
    <g><circle cx="1" cy="1" r="1" fill="${COLOR.recuperar}"/><text x="1" y="1">Recuperar</text></g>
    <g class="micelio-punto"><circle cx="-1" cy="1" r=".52" fill="${COLOR.micelio}"/><text x="-1" y="1">Micelio</text></g></svg>`;
  lista.innerHTML = HITOS.map((h, i) => {
    const planes = h.figura === "planes", fecha = (t) => `<p class="hito__fecha">${t}</p>`;
    const anillo = planes ? `<div class="anillo anillo--planes">${PLANES}</div>`
      : h.fotos ? `<div class="anillo">${h.fotos.slice(0, 3).map((f, n) => foto(f, n ? "satelite" : "anillo__foto", n)).join("")}</div>`
      : `<div class="anillo anillo--fecha"><div class="anillo__foto">${fecha(h.fecha.replace(/ (?=\d{4}$)/, "\n"))}</div></div>`;
    return `<li class="hito ${i % 2 ? "hito--alto" : "hito--bajo"} ${i % 2 || planes ? "hito--izq" : "hito--der"}${planes ? " hito--planes" : ""}" data-i="${i}">${anillo}
      <div class="hito__txt">${planes || h.fotos ? fecha(h.fecha) : ""}<h3>${h.titulo}</h3><p>${h.texto}</p>${h.fotos ? `<button type="button" class="hito__ver" data-foto="0">Ver ${h.fotos.length > 1 ? `las ${h.fotos.length} fotos` : "la foto"}</button>` : ""}</div></li>`;
  }).join("");
  const hitos = [...lista.children].map((el, i) => ({
    el, i, anillo: $(".anillo", el), foto: $(".anillo__foto", el), txt: $(".hito__txt", el), planes: el.classList.contains("hito--planes"), rellenos: [...el.querySelectorAll(".anillo--planes g:not(.micelio-punto)")],
  }));

  /* ---------- Recorrido ---------- */
  const RITMO = .8;                                   // cuánto se desliza la página por cada píxel que avanza de costado
  const cabecera = document.querySelector(".cabecera");
  let modo = "", cab = 0, V = 0, tope = 0, tramos = [];   // V: lo que se ve en el sentido del recorrido; tope: hasta dónde avanza
  const arco = (r, giro, x, y, grande = 0) => `A${r} ${r} 0 ${grande} ${giro} ${x} ${y}`;
  // El isotipo de un solo trazo: anillo, medio giro, anillo, medio giro, anillo. vueltas: cuándo se cierra cada uno.
  const isotipo = (cx, cy, a, entra) => {
    const vuelta = (x, y, ox, oy, giro) => arco(a, giro, ox, oy) + arco(a, giro, x, y);
    const seguido = vuelta(cx, cy - a, cx + 2 * a, cy - a, 1) + arco(a, 1, cx + a, cy, 1) + vuelta(cx + a, cy, cx + a, cy + 2 * a, 0);
    if (entra === "alto") return { x: cx - a, y: cy - 2 * a, vueltas: [1, 2.25, 3.5], d: vuelta(cx - a, cy - 2 * a, cx - a, cy, 1) + arco(a, 1, cx, cy - a) + vuelta(cx, cy - a, cx + 2 * a, cy - a, 0) + arco(a, 0, cx + a, cy) + vuelta(cx + a, cy, cx + a, cy + 2 * a, 1) };
    if (entra === "bajo") return { x: cx - a, y: cy, vueltas: [1, 2.25, 4], d: vuelta(cx - a, cy, cx - a, cy - 2 * a, 0) + arco(a, 0, cx, cy - a) + seguido };
    return { x: cx - 2 * a, y: cy - a, vueltas: [1, 2.5, 4.25], d: vuelta(cx - 2 * a, cy - a, cx, cy - a, 0) + arco(a, 0, cx, cy - a) + seguido };
  };

  const medir = () => {
    const base = pista.getBoundingClientRect(), W = fija.clientWidth, deCostado = modo === "costado";
    const caja = (el) => { const r = el.getBoundingClientRect(); return { x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height }; };
    cab = cabecera.offsetHeight; V = deCostado ? W : window.innerHeight - cab;
    if (deCostado) {
      tope = Math.max(0, pista.offsetWidth - W);
      seccion.style.height = `${tope * RITMO + fija.offsetHeight}px`;
    } else { seccion.style.height = ""; tope = Infinity; }

    tramos = [];
    let x0, y0, libre, fin = 0;                       // punto donde quedó la línea, hasta dónde sigue derecha y cuándo terminó
    hitos.forEach((h) => {
      const a = caja(h.anillo), t = caja(h.txt), r = a.w / 2, cx = a.x + r, cy = a.y + r;
      const alto = h.el.classList.contains("hito--alto"), izq = h.el.classList.contains("hito--izq");
      let lazo;
      if (h.planes) lazo = isotipo(cx, cy, a.w / 4, deCostado ? (alto ? "alto" : "bajo") : "costado");
      else if (deCostado) {
        const y = alto ? cy - r : cy + r, g = alto ? 1 : 0;
        lazo = { x: cx, y, d: arco(r, g, cx, 2 * cy - y) + arco(r, g, cx, y) };
      } else {
        const x = izq ? cx - r : cx + r, g = izq ? 0 : 1;
        lazo = { x, y: cy, d: arco(r, g, 2 * cx - x, cy) + arco(r, g, x, cy) };
      }
      // Camino hasta el lazo: derecho junto al texto anterior, una curva y derecho otra vez
      let d;
      if (deCostado) {
        const llega = lazo.x - (h.planes ? a.w / 4 : r) * .9;
        if (h.i === 0) d = `M-40 ${lazo.y}L${lazo.x} ${lazo.y}`;
        else { const m = (llega - libre) * .5; d = `M${x0} ${y0}L${libre} ${y0}C${libre + m} ${y0} ${llega - m} ${lazo.y} ${llega} ${lazo.y}L${lazo.x} ${lazo.y}`; }
      } else {
        const llega = lazo.y - (h.planes ? a.w / 4 : r) * .98;
        if (h.i === 0) d = `M${lazo.x} ${lazo.y - r * .8}L${lazo.x} ${lazo.y}`;
        else { const m = (llega - libre) * .55; d = `M${x0} ${y0}L${x0} ${libre}C${x0} ${libre + m} ${lazo.x} ${llega - m} ${lazo.x} ${llega}L${lazo.x} ${lazo.y}`; }
      }
      // Cuándo se dibuja: el lazo, mientras el antecedente cruza el medio de la pantalla; el camino, entre uno y otro
      const u = deCostado ? lazo.x : cy;
      let desde = Math.max(fin, u - V * (deCostado ? .8 : .86)), hasta = u - V * (deCostado ? .44 : .48);
      if (h.planes) hasta = deCostado ? tope * .985 : cy - V * .34;
      if (h.i === 0) { desde = 0; hasta = Math.max(0, hasta); if (deCostado) hasta = 0; }
      hasta = Math.max(desde + 1, hasta);
      tramos.push({ d, desde: fin, hasta: desde, hito: h }, { d: `M${lazo.x} ${lazo.y}${lazo.d}`, desde, hasta, hito: h, lazo: true, vueltas: lazo.vueltas });
      h.foco = deCostado ? cx : cy; h.texto = deCostado ? t.x : t.y;
      h.origen = deCostado ? (alto ? "50% 0" : "50% 100%") : izq ? "0 50%" : "100% 50%";
      x0 = lazo.x; y0 = lazo.y; fin = hasta;
      libre = deCostado ? t.x + t.w : caja(h.el).y + h.el.offsetHeight - parseFloat(getComputedStyle(h.el).paddingBottom) + 6;
    });
    linea.innerHTML = tramos.map((t) => `<path d="${t.d}"/>`).join("");
    tramos.forEach((t, i) => { t.path = linea.children[i]; t.largo = t.path.getTotalLength(); t.path.style.strokeDasharray = `${t.largo} ${t.largo + 60}`; t.k = -1; });
  };

  /* ---------- Dibujo ---------- */
  let entrada = 0;                                    // el primer antecedente se dibuja solo, al llegar a la página
  const pintar = (pos) => {
    if (modo === "costado") pista.style.transform = `translate3d(${-pos}px,0,0)`;
    const e = Math.max(entrada, modo === "costado" ? pos / (V * .25) : 0);
    tramos.forEach((t, i) => {
      const k = modo === "quieta" ? 1 : i === 0 ? suave(tramo(e, 0, .4)) : i === 1 ? suave(tramo(e, .3, 1)) : tramo(pos, t.desde, t.hasta);
      if (k === t.k) return;
      t.k = k;
      t.path.style.strokeDashoffset = t.largo * (1 - k);
      t.path.style.visibility = k ? "" : "hidden";    // sin esto queda a la vista la punta redonda
      if (!t.lazo) return;
      const { hito: h } = t;
      h.el.classList.toggle("cerrado", k > .93);
      if (h.foto) h.foto.style.clipPath = k < 1 ? `circle(${suave(tramo(k, .04, .96)) * 101}% at ${h.origen})` : "";
      h.rellenos.forEach((g, j) => g.style.setProperty("--k", suave(tramo(k * t.vueltas[2], t.vueltas[j] - .9, t.vueltas[j])).toFixed(3)));
    });
    hitos.forEach((h) => {
      if (modo === "quieta" || h.texto < pos + V * .88 && (h.i || modo === "baja" || pos > V * .06)) h.el.classList.add("visto");
      const p = (h.foco - pos) / V - .5;
      if (Math.abs(p) < 1) h.anillo.style.setProperty("--p", p.toFixed(3));
    });
  };

  let actual = 0, cuadro = 0, antes = 0, inicio = 0;
  const meta = () => Math.min(tope, Math.max(0, (cab - seccion.getBoundingClientRect().top) / (modo === "costado" ? RITMO : 1)));
  const avanzar = (ahora) => {
    cuadro = 0;
    if (!seccion.offsetWidth || modo === "quieta") return;
    const m = meta(), dt = Math.min(64, ahora - antes || 16);
    antes = ahora;
    actual += (m - actual) * (1 - Math.exp(-dt / 95));  // la misma inercia que las otras escenas
    if (Math.abs(m - actual) < .4) actual = m;
    if (entrada < 1 && (inicio || hitos[0].foco - hitos[0].anillo.offsetWidth * .3 < actual + V || modo === "costado")) {
      inicio ||= ahora;
      entrada = tramo(ahora - inicio, 150, 1900);
    }
    pintar(actual);
    if (actual !== m || (inicio && entrada < 1)) cuadro = requestAnimationFrame(avanzar);
  };
  const seguir = () => { if (cuadro || modo === "quieta" || !seccion.offsetWidth) return; antes = performance.now(); cuadro = requestAnimationFrame(avanzar); };
  window.addEventListener("scroll", seguir, { passive: true });

  const preparar = () => {
    const w = window.innerWidth, h = window.innerHeight;
    modo = quieto.matches ? "quieta" : w > 860 && h >= 600 && w / h > 1.15 ? "costado" : "baja";
    seccion.classList.toggle("trayecto--fija", modo === "costado");
    seccion.classList.toggle("trayecto--viva", modo !== "quieta");
    if (modo !== "costado") pista.style.transform = "";
    if (!seccion.offsetWidth) return;
    medir(); actual = meta(); pintar(actual); seguir();
  };
  quieto.addEventListener("change", preparar);
  window.addEventListener("resize", preparar);
  const vigia = new ResizeObserver(preparar);        // también avisa al entrar a Antecedentes y al cargar la tipografía
  vigia.observe(fija); vigia.observe(lista);
  preparar();

  // Con teclado, la página avanza hasta el antecedente que recibe el foco
  lista.addEventListener("focusin", (ev) => {
    const h = hitos[ev.target.closest(".hito").dataset.i], r = ev.target.getBoundingClientRect();
    h.el.classList.add("visto");
    if (modo !== "costado" || (r.left >= 0 && r.right <= window.innerWidth)) return;
    window.scrollTo({ top: window.scrollY + (Math.min(tope, Math.max(0, h.foco - V * .35)) - meta()) * RITMO });
  });
  $(".trayecto__intro .btn").addEventListener("focus", (ev) => {
    if (modo === "costado" && ev.target.matches(":focus-visible") && ev.target.getBoundingClientRect().right < 0) window.scrollTo({ top: window.scrollY - meta() * RITMO });
  });

  /* ---------- Fotos completas ---------- */
  const visor = document.querySelector(".visor"), img = $("img", visor), pie = $("figcaption", visor), cuenta = $(".visor__cuenta", visor);
  let fotos = [], n = 0;
  const ver = (i) => {
    n = (i + fotos.length) % fotos.length;
    img.src = `assets/fotos/${fotos[n][0]}.jpg`; img.alt = fotos[n][1];
    pie.textContent = fotos[n][1]; cuenta.textContent = `${n + 1} de ${fotos.length}`;
  };
  // La pantalla se abre desde el círculo de la foto y al cerrar vuelve a él
  let desde = null;
  const abertura = () => {
    const r = desde.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    return [`circle(${r.width / 2}px at ${x}px ${y}px)`, `circle(${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px at ${x}px ${y}px)`];
  };
  lista.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-foto]");
    if (!b) return;
    const h = b.closest(".hito");
    fotos = HITOS[h.dataset.i].fotos; desde = b.matches(".hito__ver") ? $(".anillo__foto", h) : b;
    visor.classList.toggle("visor--una", fotos.length < 2);
    ver(+b.dataset.foto); visor.showModal();
    if (modo !== "quieta") visor.animate({ clipPath: abertura() }, { duration: 650, easing: "cubic-bezier(.6,0,.2,1)" });
  });
  const cerrar = () => {
    if (modo === "quieta") { visor.close(); return; }
    visor.animate({ clipPath: abertura().reverse() }, { duration: 420, easing: "cubic-bezier(.5,0,.2,1)", fill: "forwards" }).finished.then((a) => { visor.close(); a.cancel(); });
  };
  visor.addEventListener("cancel", (ev) => { ev.preventDefault(); cerrar(); });
  visor.addEventListener("click", (ev) => {
    const paso = ev.target.closest("[data-paso]");
    if (paso) ver(n + +paso.dataset.paso);
    else if (ev.target === visor || ev.target.closest(".visor__cerrar")) cerrar();
  });
  visor.addEventListener("keydown", (ev) => {
    if (ev.key === "ArrowRight") ver(n + 1);
    if (ev.key === "ArrowLeft") ver(n - 1);
  });
  visor.addEventListener("wheel", (ev) => ev.preventDefault(), { passive: false });
  window.addEventListener("hashchange", () => { if (visor.open) visor.close(); });
})();
