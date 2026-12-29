/* Antecedentes, línea del tiempo.
   En pantallas anchas están todas las fechas a la vista y se ve un antecedente por vez: se elige una fecha
   o se avanza con Anterior y Siguiente (también con las flechas del teclado). Si no se toca nada avanza sola, y la línea roja va creciendo hacia la fecha que sigue.
   En celular es una lista vertical, con todo a la vista. Los antecedentes salen de data.js. */
(() => {
  "use strict";
  const seccion = document.querySelector(".trayecto");
  if (!seccion) return;
  const $ = (s, d = seccion) => d.querySelector(s);
  const lista = $("#hitos"), fechas = $("#fechas"), cuenta = $(".trayecto__cuenta");
  const [anterior, siguiente] = seccion.querySelectorAll("[data-avanza]");
  const quieto = matchMedia("(prefers-reduced-motion: reduce)"), ancha = matchMedia("(min-width:861px)");

  /* ---------- Contenido ---------- */
  const foto = ([archivo, alt, encuadre], clase, n) => `<button type="button" class="${clase}" data-foto="${n}" tabindex="-1"${encuadre ? ` style="--encuadre:${encuadre}"` : ""}><img src="assets/fotos/${n ? "chicas/" : ""}${archivo}.webp" alt="${alt}" loading="lazy" decoding="async"></button>`;
  const ANILLO = `<svg class="anillo__trazo" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="50" pathLength="1"/></svg>`;
  const PLANES = `<svg viewBox="-2 -2 4 4" aria-hidden="true">
    <g><circle cx="-1" cy="-1" r="1" fill="${COLOR.prevenir}"/><text x="-1" y="-1">Prevenir</text></g>
    <g><circle cx="1" cy="-1" r="1" fill="${COLOR.gestionar}"/><text x="1" y="-1">Gestionar</text></g>
    <g><circle cx="1" cy="1" r="1" fill="${COLOR.recuperar}"/><text x="1" y="1">Recuperar</text></g>
    <g><circle cx="-1" cy="1" r=".52" fill="${COLOR.micelio}"/><text class="chico" x="-1" y="1">Micelio</text></g></svg>`;
  lista.innerHTML = HITOS.map((h) => {
    const planes = h.figura === "planes";
    const anillo = planes ? `<div class="anillo anillo--planes">${PLANES}</div>`
      : h.fotos ? `<div class="anillo">${foto(h.fotos[0], "anillo__foto", 0)}${ANILLO}${h.fotos.slice(1, 3).map((f, n) => foto(f, "satelite", n + 1)).join("")}</div>`
      : `<div class="anillo anillo--fecha" aria-hidden="true"><div class="anillo__foto">${h.fecha.replace(/ (?=\d{4}$)/, "\n")}</div>${ANILLO}</div>`;
    return `<li class="hito${planes || h.fotos ? "" : " hito--sin-foto"}">${anillo}
      <div class="hito__txt"><p class="hito__fecha">${h.fecha}</p><h3>${h.titulo}</h3><p>${h.texto}</p>${h.fotos ? `<button type="button" class="hito__ver" data-foto="0">Ver ${h.fotos.length > 1 ? `las ${h.fotos.length} fotos` : "la foto"}</button>` : ""}</div></li>`;
  }).join("");
  fechas.innerHTML = HITOS.map((h, i) => `<li><button type="button" data-i="${i}" aria-label="${h.fecha}: ${h.titulo}">${h.fecha}</button></li>`).join("");
  fechas.style.setProperty("--total", HITOS.length);
  const hitos = [...lista.children], botones = [...fechas.querySelectorAll("button")], ULTIMO = hitos.length - 1;

  /* ---------- Pantallas anchas: un antecedente por vez ---------- */
  // Avance solo: PAUSA en cada antecedente. espera: milisegundos que lleva a la vista
  const PAUSA = 6000, pausa = $(".trayecto__pausa");
  let actual = 0, espera = 0, pausado = quieto.matches, encima = false, visible = false;
  const estirar = () => fechas.style.setProperty("--avance", Math.min(1, (actual + Math.max(0, espera) / PAUSA) / ULTIMO));
  const elegir = (i, solo) => {
    espera = solo ? 0 : -3000;                                    // si se eligió a mano, queda un poco más
    cuenta.setAttribute("aria-live", solo ? "off" : "polite");
    actual = Math.min(ULTIMO, Math.max(0, i));
    hitos.forEach((h, j) => h.classList.toggle("activo", j === actual));
    botones.forEach((b, j) => {
      b.classList.toggle("pasada", j < actual);
      if (j === actual) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
    });
    estirar();
    anterior.disabled = !actual;
    siguiente.textContent = actual === ULTIMO ? "← Volver a la primera" : `Siguiente: ${HITOS[actual + 1].fecha} →`;
    cuenta.textContent = `${actual + 1} de ${hitos.length}`;
  };
  fechas.addEventListener("click", (ev) => { const b = ev.target.closest("button"); if (b) elegir(+b.dataset.i); });
  anterior.addEventListener("click", () => elegir(actual - 1));
  siguiente.addEventListener("click", () => elegir(actual === ULTIMO ? 0 : actual + 1));
  seccion.addEventListener("keydown", (ev) => {
    const lado = { ArrowLeft: -1, ArrowRight: 1 }[ev.key];
    if (!lado || !ancha.matches || ev.altKey || ev.ctrlKey || ev.metaKey) return;
    ev.preventDefault(); elegir(actual + lado);
    if (ev.target.closest(".fechas")) botones[actual].focus();
  });

  // Espera si alguien está leyendo o mirando una foto: con el mouse encima, con el teclado o con la foto abierta
  seccion.addEventListener("pointermove", (ev) => { encima = ev.pointerType === "mouse" && !!ev.target.closest(".anillo,.hito__txt"); });
  seccion.addEventListener("pointerleave", () => { encima = false; });
  window.addEventListener("scroll", () => { encima = false; }, { passive: true });   // el mouse quedó encima por el scroll, no por elegirlo
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: .5 }).observe(lista);
  pausa.hidden = quieto.matches;
  pausa.addEventListener("click", () => {
    pausado = !pausado;
    if (!pausado) espera = Math.max(espera, PAUSA - 800);         // al reanudar sigue enseguida
    pausa.classList.toggle("en-pausa", pausado);
    pausa.setAttribute("aria-label", pausado ? "Reanudar" : "Pausar");
  });
  let antes = performance.now();
  setInterval(() => {
    const ahora = performance.now(), ms = Math.min(300, ahora - antes); antes = ahora;
    if (pausado || encima || !visible || document.hidden || !ancha.matches || visor.open || $(":is(.fechas,.hitos) :focus-visible")) return;
    espera += ms;
    if (espera < PAUSA) estirar(); else elegir(actual === ULTIMO ? 0 : actual + 1, true);
  }, 100);

  /* ---------- Celular: lista; cada antecedente aparece al llegar ---------- */
  const vigia = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting && !ancha.matches) { vigia.unobserve(e.target); e.target.classList.add("activo"); }
  }), { threshold: .15 });
  const preparar = () => {
    vigia.disconnect();
    if (ancha.matches) { elegir(actual, true); return; }
    hitos.forEach((h) => { h.classList.toggle("activo", quieto.matches); vigia.observe(h); });
  };
  ancha.addEventListener("change", preparar);
  preparar();

  /* ---------- Fotos completas ---------- */
  const visor = document.querySelector(".visor"), img = $("img", visor), pie = $("figcaption", visor), numero = $(".visor__cuenta", visor);
  let fotos = [], n = 0;
  const ver = (i) => {
    n = (i + fotos.length) % fotos.length;
    img.src = `assets/fotos/${fotos[n][0]}.webp`; img.alt = fotos[n][1];
    pie.textContent = fotos[n][1]; numero.textContent = `${n + 1} de ${fotos.length}`;
    if (fotos.length > 1) new Image().src = `assets/fotos/${fotos[(n + 1) % fotos.length][0]}.webp`;   // la próxima ya queda cargada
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
    fotos = HITOS[hitos.indexOf(h)].fotos; desde = b.matches(".hito__ver") ? $(".anillo__foto", h) : b;
    visor.classList.toggle("visor--una", fotos.length < 2);
    ver(+b.dataset.foto); visor.showModal();
    if (!quieto.matches) visor.animate({ clipPath: abertura() }, { duration: 650, easing: "cubic-bezier(.6,0,.2,1)" });
  });
  const cerrar = () => {
    if (quieto.matches) { visor.close(); return; }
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
