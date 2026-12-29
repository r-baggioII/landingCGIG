/* "¿Por qué existimos?": las tres cifras pasan solas mientras la sección está a la vista.
   El número cuenta cada vez que aparece. Hay un botón de pausa, y se puede pasar con un click en las flechas, las barras o la figura.
   En celular cada cifra es una tarjeta del alto de la pantalla y pasan de costado, solas o con el dedo.
   Con movimiento reducido no avanzan solas. En ventanas anchas y muy bajas son tres tarjetas juntas. */
(() => {
  "use strict";
  // Milisegundos que se ve cada cifra y que tarda en contar. En celular pasan 2,5 veces más rápido
  let duracion = 6000, conteo = 1500;
  const seccion = document.querySelector(".existimos");
  if (!seccion) return;
  const $$ = (s) => [...seccion.querySelectorAll(s)];
  const panel = seccion.querySelector(".existimos__panel"), carril = seccion.querySelector(".existimos__datos"), datos = $$(".dato");
  const avance = seccion.querySelector(".existimos__avance"), barras = $$(".existimos__avance i"), pausa = seccion.querySelector(".existimos__pausa");
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");

  const cifra = (d) => d.querySelector("[data-cuenta]");
  const poner = (el, k) => { el.textContent = el.dataset.pre + Math.round(el.dataset.cuenta * k) + el.dataset.suf; };
  const contar = (d) => {
    const el = cifra(d), turno = el.turno = (el.turno || 0) + 1, inicio = performance.now();
    const paso = (t) => {
      if (el.turno !== turno) return;                // empezó otra cuenta
      const k = Math.min(1, Math.max(0, (t - inicio) / conteo));
      poner(el, 1 - (1 - k) ** 4);
      if (k < 1) requestAnimationFrame(paso);
    };
    if (quieto.matches) { poner(el, 1); return; }
    poner(el, 0); requestAnimationFrame(paso);
  };

  let modo = "", actual = -1, transcurrido = 0, antes = 0, cuadro = 0, aLaVista = false, pausado = false;
  const mostrar = (i) => {
    actual = i; transcurrido = 0;
    datos.forEach((d, j) => { d.classList.toggle("activo", j === i); d.classList.toggle("pasado", j < i); });
    contar(datos[i]);
  };
  const pintarBarras = () => barras.forEach((b, j) => { b.style.transform = `scaleX(${j < actual ? 1 : j > actual ? 0 : transcurrido / duracion})`; });
  // Pasar a mano: la cifra elegida empieza su tiempo de cero. En pausa, queda quieta
  const ir = (i) => { mostrar((i + datos.length) % datos.length); correr(); pintarBarras(); };

  // Celular: el carril se desliza hasta la tarjeta. viajando: se mueve solo; tocando: hay un dedo encima
  let viajando = false, tocando = false, reposo = 0;
  const ancho = () => datos[1].offsetLeft - datos[0].offsetLeft;
  const correr = (deGolpe) => {
    if (modo !== "carril") return;
    const x = Math.max(0, actual) * ancho();
    if (Math.abs(carril.scrollLeft - x) < 2) return;
    viajando = true;
    carril.scrollTo({ left: x, behavior: deGolpe || quieto.matches ? "instant" : "smooth" });
  };
  const leer = () => {
    const i = Math.min(datos.length - 1, Math.max(0, Math.round(carril.scrollLeft / ancho())));
    if (i !== actual && actual >= 0) { mostrar(i); pintarBarras(); }
  };
  carril.addEventListener("scroll", () => {
    if (modo !== "carril") return;
    if (!viajando) leer();
    clearTimeout(reposo); reposo = setTimeout(() => { viajando = false; if (!tocando) leer(); }, 140);
  }, { passive: true });
  carril.addEventListener("touchstart", () => { tocando = true; viajando = false; }, { passive: true });
  ["touchend", "touchcancel"].forEach((t) => carril.addEventListener(t, () => { tocando = false; seguir(); }, { passive: true }));

  const corre = () => (modo === "slides" || modo === "carril" && !quieto.matches) && aLaVista && !pausado && !tocando && !document.hidden;
  const andar = (ahora) => {
    cuadro = 0;
    if (!corre()) return;
    transcurrido += Math.min(100, ahora - antes); antes = ahora;
    if (actual < 0) mostrar(0);
    else if (transcurrido >= duracion) ir(actual + 1);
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
    if (modo !== "slides" && modo !== "carril") return;
    const barra = ev.target.closest(".existimos__barra"), flecha = ev.target.closest(".existimos__flecha");
    if (barra) ir($$(".existimos__barra").indexOf(barra));
    else if (flecha) ir(actual + +flecha.dataset.paso);
    else if (modo === "slides" && ev.target.closest(".dato__tarjeta")) ir(actual + 1);
  });
  document.addEventListener("visibilitychange", seguir);
  const vista = new IntersectionObserver((es) => { aLaVista = es.at(-1).intersectionRatio >= (modo === "carril" ? .59 : .39); seguir(); }, { threshold: [0, .4, .6] });

  const vigia = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting || modo !== "tarjetas") return;
    vigia.unobserve(e.target); contar(e.target);
  }), { threshold: .45 });

  const preparar = () => {
    const nuevo = window.innerWidth <= 860 ? "carril" : quieto.matches ? "quieta" : window.innerHeight >= 600 ? "slides" : "tarjetas";
    if (nuevo === modo) { correr(true); return; }          // al girar el celular, la tarjeta sigue en su lugar
    modo = nuevo; actual = -1;
    [duracion, conteo] = modo === "carril" ? [2400, 700] : [6000, 1500];
    seccion.classList.toggle("existimos--slides", modo === "slides");
    seccion.classList.toggle("existimos--carril", modo === "carril");
    avance.hidden = modo !== "slides" && modo !== "carril";
    pausa.hidden = quieto.matches;
    carril.scrollLeft = 0;
    vista.disconnect(); vista.observe(modo === "carril" ? carril : panel);
    datos.forEach((d) => {
      const el = cifra(d);
      el.turno = (el.turno || 0) + 1;
      d.classList.remove("activo", "pasado"); poner(el, quieto.matches ? 1 : 0);
      vigia.unobserve(d); if (modo === "tarjetas") vigia.observe(d);
    });
    if (modo === "slides") { datos[0].classList.add("activo"); seguir(); }
    if (modo === "carril" && quieto.matches) ir(0);
  };
  quieto.addEventListener("change", () => { modo = ""; preparar(); });
  window.addEventListener("resize", preparar);
  preparar();
})();
