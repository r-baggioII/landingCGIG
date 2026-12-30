/* Apertura de Proyectos: se anima sola cada vez que se entra a la página, sin scroll.
   Un solo movimiento: los proyectos arrancan sueltos en los bordes, giran hacia el título y quedan unidos por un círculo. */
(() => {
  "use strict";
  const ESPERA = 400, DURACION = 3200;               // milisegundos antes de arrancar y lo que dura
  const seccion = document.querySelector(".apertura");
  if (!seccion) return;
  const fija = seccion.querySelector(".apertura__fija"), orbita = seccion.querySelector(".apertura__orbita");
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");
  const tramo = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const suave = (k) => k * k * (3 - 2 * k), mezcla = (a, b, k) => a + (b - a) * k;
  const TAU = Math.PI * 2, rad = (g) => g * Math.PI / 180;

  // Lugar de partida: x, y (fracción de la pantalla) y tamaño, en el sentido del reloj. Dejan libre el título.
  const ANCHA = {
    sueltos: [[.07, .15, 1.5], [.35, .05, .7], [.67, .06, 1.1], [.94, .2, .8], [.96, .66, 1.6], [.79, .94, .8], [.42, .95, 1.2], [.1, .8, .9]],
    lugares: [292.5, 337.5, 22.5, 67.5, 112.5, 157.5, 202.5, 247.5],
  };
  const ANGOSTA = {
    sueltos: [[.08, .09, 1.5], [.48, .03, .8], [.88, .07, 1.2], [.99, .25, .8], [.95, .82, 1.5], [.6, .97, .9], [.2, .94, 1.3], [.01, .74, .8]],
    lugares: [254, 286, 318, 42, 74, 106, 138, 222],
  };

  orbita.innerHTML = `<svg><ellipse pathLength="1" stroke-dasharray="1 1"/></svg>` +
    PROYECTOS.map((p) => `<span style="--c:${p.color}"><img src="assets/emblemas/${p.id}.webp?v=2" alt="" width="96" height="96"></span>`).join("");
  const linea = orbita.querySelector("ellipse"), circulos = [...orbita.querySelectorAll("span")];

  let W, H, D, rx, ry, piezas = [], viva = false;
  const medir = () => {
    W = fija.clientWidth; H = fija.clientHeight;
    const angosta = W <= 700, { sueltos, lugares } = angosta ? ANGOSTA : ANCHA;
    D = angosta ? Math.min(W * .17, H * .1) : Math.min(W * .1, H * .155, 132);
    rx = Math.min(W / 2 - D / 2 - (angosta ? 10 : 40), 640); ry = H / 2 - D / 2 - 14;
    linea.setAttribute("cx", W / 2); linea.setAttribute("cy", H / 2); linea.setAttribute("rx", rx); linea.setAttribute("ry", ry);
    circulos.forEach((c) => { c.style.width = c.style.height = `${D}px`; });
    // En coordenadas del círculo (ángulo y distancia) los proyectos giran alrededor del título y nunca lo cruzan
    piezas = sueltos.map(([x, y, s], i) => {
      const dx = (x - .5) * W / rx, dy = (y - .5) * H / ry, de = Math.atan2(dy, dx);
      return { de, giro: ((rad(lugares[i]) - de) % TAU + TAU) % TAU, r: Math.hypot(dx, dy), s };
    });
  };
  const pintar = (t) => {
    piezas.forEach((p, i) => {
      const k = suave(tramo(t, i * .02, .7 + i * .02)), a = p.de + p.giro * k, r = mezcla(p.r, 1, k);
      circulos[i].style.transform = `translate(${W / 2 + Math.cos(a) * rx * r - D / 2}px,${H / 2 + Math.sin(a) * ry * r - D / 2}px) scale(${mezcla(p.s, 1, k)})`;
    });
    const trazo = suave(tramo(t, .62, .95));
    linea.style.strokeDashoffset = 1 - trazo;
    linea.style.opacity = trazo ? 1 : 0;
  };

  let pasaron = 0, cuadro = 0, antes = 0, adentro = false;
  const momento = () => tramo(pasaron, ESPERA, ESPERA + DURACION);
  const avanzar = (ahora) => {
    cuadro = 0;
    if (!viva || !fija.clientHeight) return;
    pasaron += Math.min(100, ahora - antes); antes = ahora;
    pintar(momento());
    if (momento() < 1) cuadro = requestAnimationFrame(avanzar);
  };
  const preparar = () => {
    viva = !quieto.matches && window.innerHeight >= (window.innerWidth >= 700 ? 420 : 520);
    seccion.classList.toggle("apertura--viva", viva);
    const visible = fija.clientHeight > 0;
    if (visible && !adentro) pasaron = 0;              // recién se entra a Proyectos: empieza de nuevo
    adentro = visible;
    if (!viva || !visible) return;
    medir(); pintar(momento());
    if (!cuadro && momento() < 1) { antes = performance.now(); cuadro = requestAnimationFrame(avanzar); }
  };
  quieto.addEventListener("change", preparar);
  window.addEventListener("resize", preparar);
  window.addEventListener("hashchange", preparar);     // scripts.js ya cambió de página cuando corre esto
  new ResizeObserver(preparar).observe(fija);
  preparar();
})();
