/* Animación de inicio: corre sola, una vez, al abrir la web en Inicio. No depende del scroll.
   Guion, tomado del video de la marca (CGIC_logo-animation):
     1. se escribe CGIC y debajo aparece el nombre completo, con tiempo para leerlo
     2. las letras se pliegan en dos filas y se cierran en el isotipo
     3. el círculo amarillo del manual de marca crece detrás del más chico y aparecen los textos
   Si alguien toca, escribe o hace scroll, salta al final. Con movimiento reducido se ve la portada directamente. */
(() => {
  "use strict";
  const escena = document.querySelector(".escena");
  if (!escena) return;
  const fija = escena.querySelector(".escena__fija"), lienzo = escena.querySelector(".escena__lienzo"), marco = escena.querySelector(".portada__logo");
  const cabecera = document.querySelector(".cabecera"), raiz = document.documentElement;
  // Milisegundos: escribir las letras, dejarlas quietas y convertirlas en el isotipo
  const ESCRIBE = 1000, QUIETO = 2000, CONVIERTE = 1900, TEXTOS = .66;   // TEXTOS: en qué parte de la conversión aparecen

  // El alto de la cabecera lo usan otras secciones (--cab)
  const medirCabecera = () => raiz.style.setProperty("--cab", `${cabecera.offsetHeight}px`);
  window.addEventListener("resize", medirCabecera);
  document.fonts?.ready.then(medirCabecera);
  medirCabecera();

  const mostrarTextos = () => raiz.classList.remove("en-apertura");    // la clase viene puesta desde el <head>
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !escena.offsetWidth || window.scrollY > 0) { mostrarTextos(); return; }

  /* ---------- Marca: medidas tomadas de cgic-negro.svg y cgic-circular.svg ---------- */
  const NEGRO = "#000", AMARILLO = "#FFFF66", NOMBRE = "Centro de Gestión Integral de Crisis";
  const PALABRA = { ancho: 431.43, x: [63.84, 199.44, 286.64, 373.83] };                  // centros de C, G, I, C
  const ISOTIPO = { lado: 256.88, radio: 69.24, x: [69.24, 187.65, 69.24, 187.65], y: [69.24, 69.24, 187.65, 187.65] };

  const tramo = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const paso = (t, a, b) => { const k = tramo(t, a, b); return k * k * (3 - 2 * k); };
  const mezcla = (a, b, k) => a + (b - a) * k;
  const TAU = Math.PI * 2, rad = (g) => g * Math.PI / 180;

  /* ---------- Dibujo ---------- */
  const ctx = lienzo.getContext("2d");
  // cierre: 0 = letra, 1 = círculo del isotipo. trazo: cuánto se escribió de la letra
  const pieza = (k, e, cierre, trazo) => {
    if (!trazo) return;
    ctx.save();
    ctx.translate(e.x, e.y); ctx.scale(e.u, e.u);
    ctx.fillStyle = ctx.strokeStyle = NEGRO;
    if (k === 2) {                                     // I → círculo chico
      const w = mezcla(19.55, 68.1, cierre), h = mezcla(124.34, 68.1, cierre), hueco = 14 * cierre;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h * trazo, w / 2 * cierre);
      if (hueco > .2) { ctx.moveTo(hueco, 0); ctx.arc(0, 0, hueco, 0, TAU, true); }
      ctx.fill("evenodd");
    } else {                                           // C y G → círculos grandes
      const r = mezcla(53.67, 59.2, cierre), abierto = 1 - cierre;
      const desde = TAU - rad(k === 1 ? 43.2 : 25.6) * abierto, hasta = k === 1 ? 0 : rad(27.5) * abierto;
      const curva = k === 1 ? tramo(trazo, 0, .75) : trazo, barra = abierto * (k === 1 ? tramo(trazo, .75, 1) : 0);
      ctx.lineWidth = mezcla(20.33, 20.07, cierre);
      ctx.beginPath();
      ctx.arc(0, 0, r, desde, mezcla(desde, hasta, curva), true);
      if (cierre >= .999) ctx.closePath();
      ctx.stroke();
      if (barra > .01) {                               // travesaño de la G: a la derecha termina en la curva del círculo
        const x = mezcla(50, -4.25, barra), R = r + ctx.lineWidth / 2, y0 = -6.78, y1 = 14.21;
        ctx.beginPath();
        ctx.moveTo(x, y0); ctx.arc(0, 0, R, Math.asin(y0 / R), Math.asin(y1 / R)); ctx.lineTo(x, y1);
        ctx.fill();
      }
    }
    ctx.restore();
  };

  // El nombre completo mide lo mismo de ancho que la palabra CGIC. arriba: borde superior de las mayúsculas
  const nombre = (x, arriba, ancho, ver) => {
    if (!ver) return;
    ctx.save();
    ctx.font = "400 100px Outfit, Arial, sans-serif";
    const m = ctx.measureText(NOMBRE), izq = m.actualBoundingBoxLeft, k = ancho / (izq + m.actualBoundingBoxRight);
    ctx.translate(x + izq * k, arriba + 70 * k + 14 * (1 - ver)); ctx.scale(k, k);
    ctx.globalAlpha = ver; ctx.fillStyle = NEGRO; ctx.fillText(NOMBRE, 0, 0);
    ctx.restore();
  };

  const pintar = (ms) => {
    const W = fija.clientWidth, H = fija.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
    const ancho = Math.round(W * dpr), alto = Math.round(H * dpr);
    if (lienzo.width !== ancho || lienzo.height !== alto) { lienzo.width = ancho; lienzo.height = alto; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // Principio: la palabra al centro de la pantalla. Final: el isotipo en su lugar de la portada
    const anchoP = Math.min(W * (W < H ? .82 : .56), 820), uP = anchoP / PALABRA.ancho, yP = Math.min(H, window.innerHeight - cabecera.offsetHeight) / 2 - 30 * uP;
    const rf = fija.getBoundingClientRect(), r = marco.getBoundingClientRect(), lado = r.width, X = r.left - rf.left, Y = r.top - rf.top;
    const uF = lado / ISOTIPO.lado;
    const inicio = (k) => ({ x: (W - anchoP) / 2 + PALABRA.x[k] * uP, y: yP });
    const final = (k) => ({ x: X + lado / 2 + (ISOTIPO.x[k] - ISOTIPO.lado / 2) * uF, y: Y + lado / 2 + (ISOTIPO.y[k] - ISOTIPO.lado / 2) * uF });

    const t = tramo(ms, ESCRIBE + QUIETO, ESCRIBE + QUIETO + CONVIERTE), viaje = paso(t, .2, .56), cierre = paso(t, .3, .64);
    const u = mezcla(uP, uF, viaje), y0 = mezcla(yP, final(0).y, viaje);
    // La fila de abajo primero baja y recién después se acomoda, para no cruzarse con la de arriba
    const bajar = mezcla(136 * u * paso(t, .04, .28), final(2).y - final(0).y, paso(t, .38, .6)), corre = paso(t, .22, .57);
    const piezas = [0, 1, 2, 3].map((k) => ({ x: mezcla(inicio(k).x, final(k).x, k < 2 ? viaje : corre), y: k < 2 ? y0 : y0 + bajar, u }));

    const a = paso(t, .6, .94), o = piezas[2];
    if (a > 0) {                                       // el amarillo sale del círculo chico y llega al tamaño de los grandes
      ctx.fillStyle = AMARILLO; ctx.beginPath();
      ctx.arc(o.x, o.y, mezcla(14, ISOTIPO.radio, a) * o.u, 0, TAU); ctx.fill();
    }
    piezas.forEach((p, k) => pieza(k, p, cierre, paso(ms, ESCRIBE * k * .18, ESCRIBE * (k * .18 + .46))));
    nombre((W - anchoP) / 2, yP + (64 + 30) * uP, anchoP, paso(ms, ESCRIBE * .8, ESCRIBE * 1.25) * (1 - paso(ms, ESCRIBE + QUIETO - 250, ESCRIBE + QUIETO)));
    if (t >= TEXTOS) mostrarTextos();
  };

  /* ---------- Reloj ---------- */
  const GESTOS = ["wheel", "touchstart", "pointerdown", "keydown", "scroll", "hashchange"];
  let pasaron = 0, antes = performance.now(), cuadro = 0;
  const terminar = () => {
    cancelAnimationFrame(cuadro);
    GESTOS.forEach((g) => window.removeEventListener(g, terminar));
    escena.classList.remove("escena--viva");           // el logo de la portada toma el lugar del dibujo
    lienzo.remove(); mostrarTextos();
  };
  const avanzar = (ahora) => {
    pasaron += Math.min(100, Math.max(0, ahora - antes)); antes = ahora;
    if (pasaron >= ESCRIBE + QUIETO + CONVIERTE) { terminar(); return; }
    pintar(pasaron);
    cuadro = requestAnimationFrame(avanzar);
  };
  GESTOS.forEach((g) => window.addEventListener(g, terminar, { passive: true }));
  escena.classList.add("escena--viva");
  cuadro = requestAnimationFrame(avanzar);
})();
