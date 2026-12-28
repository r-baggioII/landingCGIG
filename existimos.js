/* "¿Por qué existimos?": las tres cifras pasan solas mientras la sección está a la vista.
   El número cuenta cada vez que aparece. Hay un botón de pausa, y se puede pasar con un click en las flechas, las barras o la figura.
   En celular son tres tarjetas que cuentan al entrar en pantalla; con movimiento reducido queda todo quieto. */
(() => {
  "use strict";
  const DURACION = 6000;                             // milisegundos que se ve cada cifra
  const seccion = document.querySelector(".existimos");
  if (!seccion) return;
  const $$ = (s) => [...seccion.querySelectorAll(s)];
  const panel = seccion.querySelector(".existimos__panel"), datos = $$(".dato");
  const avance = seccion.querySelector(".existimos__avance"), barras = $$(".existimos__avance i"), pausa = seccion.querySelector(".existimos__pausa");
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");

  const cifra = (d) => d.querySelector("[data-cuenta]");
  const poner = (el, k) => { el.textContent = el.dataset.pre + Math.round(el.dataset.cuenta * k) + el.dataset.suf; };
  const contar = (d) => {
    const el = cifra(d), turno = el.turno = (el.turno || 0) + 1, inicio = performance.now();
    const paso = (t) => {
      if (el.turno !== turno) return;                // empezó otra cuenta
      const k = Math.min(1, Math.max(0, (t - inicio) / 1500));
      poner(el, 1 - (1 - k) ** 4);
      if (k < 1) requestAnimationFrame(paso);
    };
    poner(el, 0); requestAnimationFrame(paso);
  };

  let modo = "", actual = -1, transcurrido = 0, antes = 0, cuadro = 0, aLaVista = false, pausado = false;
  const mostrar = (i) => {
    actual = i; transcurrido = 0;
    datos.forEach((d, j) => { d.classList.toggle("activo", j === i); d.classList.toggle("pasado", j < i); });
    contar(datos[i]);
  };
  const pintarBarras = () => barras.forEach((b, j) => { b.style.transform = `scaleX(${j < actual ? 1 : j > actual ? 0 : transcurrido / DURACION})`; });
  // Pasar a mano: la cifra elegida empieza sus 6 segundos de cero. En pausa, queda quieta
  const ir = (i) => { mostrar((i + datos.length) % datos.length); pintarBarras(); };
  const corre = () => modo === "slides" && aLaVista && !pausado && !document.hidden;
  const andar = (ahora) => {
    cuadro = 0;
    if (!corre()) return;
    transcurrido += Math.min(100, ahora - antes); antes = ahora;
    if (actual < 0) mostrar(0);
    else if (transcurrido >= DURACION) mostrar((actual + 1) % datos.length);
    pintarBarras();
    cuadro = requestAnimationFrame(andar);
  };
  const seguir = () => { if (!cuadro && corre()) { antes = performance.now(); cuadro = requestAnimationFrame(andar); } };
  const pausar = (si) => {
    pausado = si;
    pausa.classList.toggle("en-pausa", si);
    pausa.setAttribute("aria-label", si ? "Reanudar" : "Pausar");
    seguir();
  };
  pausa.addEventListener("click", () => pausar(!pausado));
  panel.addEventListener("click", (ev) => {
    if (modo !== "slides") return;
    const barra = ev.target.closest(".existimos__barra"), flecha = ev.target.closest(".existimos__flecha");
    if (barra) ir($$(".existimos__barra").indexOf(barra));
    else if (flecha) ir(actual + +flecha.dataset.paso);
    else if (ev.target.closest(".dato__tarjeta")) ir(actual + 1);
  });
  document.addEventListener("visibilitychange", seguir);
  new IntersectionObserver(([e]) => { aLaVista = e.isIntersecting; seguir(); }, { threshold: .4 }).observe(panel);

  const vigia = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting || modo !== "tarjetas") return;
    vigia.unobserve(e.target); contar(e.target);
  }), { threshold: .45 });

  const preparar = () => {
    const nuevo = quieto.matches ? "quieta" : window.innerWidth > 860 && window.innerHeight >= 600 ? "slides" : "tarjetas";
    if (nuevo === modo) return;
    modo = nuevo; actual = -1;
    seccion.classList.toggle("existimos--slides", modo === "slides");
    avance.hidden = modo !== "slides";
    datos.forEach((d) => {
      const el = cifra(d);
      el.turno = (el.turno || 0) + 1;
      d.classList.remove("activo", "pasado"); poner(el, modo === "quieta" ? 1 : 0);
      vigia.unobserve(d); if (modo === "tarjetas") vigia.observe(d);
    });
    if (modo === "slides") { datos[0].classList.add("activo"); seguir(); }
  };
  quieto.addEventListener("change", preparar);
  window.addEventListener("resize", preparar);
  preparar();
})();
