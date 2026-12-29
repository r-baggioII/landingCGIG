/* Escena de inicio: el scroll mueve la animación hacia adelante y hacia atrás hasta que se forma CGIC.
   Desde ahí el cierre se completa solo y la página se frena al final de la escena, con la portada entera.
   Guion:
     0. Apertura: el logo CGIC entero sobre negro, sin texto
     1. "De la crisis": el logo se rompe y sus letras se dispersan
     2. "a la resiliencia": las letras se ordenan
     3. Se reúnen y forman CGIC, Centro de Gestión Integral de Crisis
     4. Cierre, sin scroll: CGIC se convierte en el isotipo, enmarcado en un cuadrado amarillo,
        y aparece la portada completa, con todos sus textos a la vez
   Hay dos versiones con el mismo guion: esta dibuja en 2D; con index.html?escena=3d dibuja escena-3d.js. */
(() => {
  "use strict";
  const escena = document.querySelector(".escena");
  if (!escena) return;
  const $ = (s) => escena.querySelector(s);
  const fija = $(".escena__fija"), lienzo = $(".escena__lienzo");
  const titulo = $(".escena__titulo"), linea2 = $(".escena__l2"), nombre = $(".escena__nombre"), pista = $(".escena__pista");
  const h1 = $("h1"), bajada = $(".portada__bajada"), botones = $(".botones"), marco = $(".portada__logo");
  const cabecera = document.querySelector(".cabecera"), raiz = document.documentElement;

  /* ---------- Marca: medidas tomadas de cgic-negro.svg y cgic-circular.svg ---------- */
  const NEGRO = "#000", BLANCO = "#fff", AMARILLO = "#FFFF66", ROJO = "#FF4A4A", SALMON = "#FFC4A6", PIEDRA = "#CECEAA";
  const PALABRA = { ancho: 431.43, alto: 127.96, x: [63.84, 199.44, 286.64, 373.83] };   // centros de C, G, I, C
  const ISOTIPO = { lado: 256.88, x: [69.24, 187.65, 69.24, 187.65], y: [69.24, 69.24, 187.65, 187.65] };

  // Letras dispersas: x, y (fracción de la pantalla), tamaño y giro. Dejan libre la franja del título.
  const APAISADO = [
    [.07, .30, 1.9, 40], [.27, .21, .8, -70], [.41, .21, .9, 35], [.55, .20, .7, 160],
    [.72, .23, 1.1, -120], [.80, .39, .7, 80], [.86, .57, .8, -50], [.92, .26, 1.6, 200],
    [.06, .85, 1.6, 100], [.14, .57, .7, 130], [.37, .87, 1.2, 70], [.24, .78, 1.2, -160],
    [.68, .91, .7, -30], [.59, .80, .9, 20], [.97, .61, 1, -20], [.86, .86, 2.1, 75]];
  const VERTICAL = [
    [.08, .20, 2, 40], [.42, .17, 1.2, -70], [.65, .22, 1.3, 35], [.93, .18, 1.8, 160],
    [.27, .30, .8, -120], [.50, .30, .9, 80], [.75, .32, .8, -50], [.96, .32, .8, 200],
    [.08, .69, 1.3, -30], [.30, .77, 1.6, 130], [.53, .71, 1.1, 70], [.76, .75, 1.5, -160],
    [.07, .90, 1.6, 100], [.35, .89, .8, 20], [.63, .88, 1.1, -20], [.95, .90, 1.9, 75]];
  const COLORES = { 4: ROJO, 9: SALMON, 5: AMARILLO, 11: ROJO, 14: PIEDRA };

  /* ---------- Utilidades ---------- */
  const tramo = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const suave = (k) => k * k * (3 - 2 * k);
  const paso = (t, a, b) => suave(tramo(t, a, b));
  const mezcla = (a, b, k) => a + (b - a) * k;
  // PASE: parte del recorrido que mueve el scroll. El resto es un margen para absorber el impulso mientras corre el cierre
  const PASE = 5 / 7, DURACION = 1900, REGRESO = 900;
  // La apertura ocupa el primer tramo del scroll (avance); después t va de 0 a CORTE con el scroll y de CORTE a 1 con el cierre
  const APERTURA = .2, CORTE = .44;
  const tiempo = (avance, cierre) => cierre > 0 ? mezcla(CORTE, 1, cierre) : tramo(avance, APERTURA, 1) * CORTE;
  const TAU = Math.PI * 2, rad = (g) => g * Math.PI / 180;

  /* ---------- Medidas (se recalculan al cambiar el tamaño) ---------- */
  let W, H, M = null, viva = false;
  const medir = () => {
    W = fija.clientWidth; H = fija.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    lienzo.width = Math.round(W * dpr); lienzo.height = Math.round(H * dpr);
    const cab = cabecera.offsetHeight, vertical = W < H, base = Math.min(W, H) / 900 * (vertical ? 1.25 : 1);

    // Orden: CGIC repetido en filas, arriba y abajo del título
    const cols = vertical ? 4 : 8, filas = vertical ? 2 : 1, aire = vertical ? 0 : .7, celda = W / (cols + aire);
    const arriba = titulo.offsetTop - titulo.offsetHeight / 2, abajo = arriba + titulo.offsetHeight;
    const piso = pista.offsetTop - 4;                // las letras de abajo no pisan el indicador
    const alto = Math.min(arriba - cab, piso - abajo) / filas;
    const uOrden = Math.min(celda * .62, alto * .66) / PALABRA.alto;
    const orden = (i) => {
      const f = Math.floor(i / cols), inferior = f >= filas;
      const y0 = inferior ? abajo : cab, y1 = inferior ? piso : arriba;
      return [W / 2 + (i % cols - (cols - 1) / 2 + (i % cols < cols / 2 ? -aire : aire) / 2) * celda, y0 + (y1 - y0) * ((f % filas) + .5) / filas];
    };

    // Palabra CGIC al centro
    const anchoP = Math.min(W * (vertical ? .82 : .56), Math.max(820, H * 1.15)), uP = anchoP / PALABRA.ancho, yP = H * .47 + cab * .2;
    nombre.style.top = `${yP + PALABRA.alto * uP / 2 + Math.max(24, H * .045)}px`;

    // Apertura: la misma palabra, más grande y centrada en la pantalla
    const anchoA = Math.min(W * (vertical ? .86 : .68), (H - cab) * 1.9), uA = anchoA / PALABRA.ancho, yA = (H + cab) / 2 - 8;

    // Cuadrado amarillo del final, en el lugar que le reserva la portada, y el isotipo dentro
    const rf = fija.getBoundingClientRect(), r = marco.getBoundingClientRect(), lado = Math.min(r.width, r.height);
    const cuadrado = { x: r.left - rf.left + (r.width - lado) / 2, y: r.top - rf.top + (r.height - lado) / 2, lado, radio: Math.min(24, lado * .08) };
    const isotipo = (cx, cy, ancho) => (k) => {
      const u = ancho / ISOTIPO.lado;
      return { x: cx + (ISOTIPO.x[k] - ISOTIPO.lado / 2) * u, y: cy + (ISOTIPO.y[k] - ISOTIPO.lado / 2) * u, u, giro: 0 };
    };
    const final = isotipo(cuadrado.x + lado / 2, cuadrado.y + lado / 2, lado * .7);
    M = {
      piezas: (vertical ? VERTICAL : APAISADO).map(([x, y, s, giro], i) => {
        const k = i % 4, [ox, oy] = orden(i);
        return {
          k, color: COLORES[i] || BLANCO,
          entero: { x: (W - anchoA) / 2 + PALABRA.x[k] * uA, y: yA, u: uA, giro: 0 },
          disperso: { x: x * W, y: y * H, u: s * base, giro: rad(giro) },
          orden: { x: ox, y: oy, u: uOrden, giro: 0 },
          palabra: { x: (W - anchoP) / 2 + PALABRA.x[k] * uP, y: yP, u: uP, giro: 0 },
          final: final(k),
        };
      }),
      centro: { x: W / 2, y: yP }, apertura: { x: W / 2, y: yA }, cuadrado,
    };
  };

  /* ---------- Guion: qué hay en pantalla en el momento t ---------- */
  const alcance = (c) => Math.hypot(Math.max(c.x, W - c.x), Math.max(c.y, H - c.y)) + 2;
  const entre = (a, b, k) => ({ x: mezcla(a.x, b.x, k), y: mezcla(a.y, b.y, k), u: mezcla(a.u, b.u, k), giro: mezcla(a.giro, b.giro, k) });

  const cuadroDe = (avance, t) => {
    const romper = paso(avance, .01, APERTURA);
    const ordenar = paso(t, .015, .19), reunir = paso(t, .26, .40), aIsotipo = paso(t, .61, .76);
    const c = { t, W, H, romper, apertura: M.apertura, ordenar, reunir, cierre: paso(t, .65, .79), cuadrado: M.cuadrado, amarillo: null };
    if (reunir < 1) {
      c.piezas = M.piezas.map((p) => ({ k: p.k, color: p.color, ...entre(entre(entre(p.entero, p.disperso, romper), p.orden, ordenar), p.palabra, reunir) }));
      if (!romper) c.piezas.length = 4;              // todavía hay un solo logo
      c.blanco = { ...M.centro, r: alcance(M.centro) * tramo(t, .315, .40) ** 1.6 };
      return c;
    }
    c.blanco = { ...M.centro, r: 1e5 };
    const [base] = M.piezas, estados = M.piezas.slice(0, 4).map((p) => entre(p.palabra, p.final, aIsotipo));
    // La fila de abajo primero baja y recién después se acomoda, para no cruzarse con la de arriba
    [2, 3].forEach((k) => {
      const { palabra: a, final: b } = M.piezas[k];
      const bajar = 136 * estados[k].u * paso(t, .55, .64);
      estados[k].y = estados[0].y + mezcla(bajar, b.y - base.final.y, paso(t, .68, .77));
      estados[k].x = mezcla(a.x, b.x, paso(t, .62, .76));
    });
    c.piezas = estados.map((e, k) => ({ k, color: NEGRO, ...e }));
    // El amarillo sale del círculo chico y se detiene en el borde del cuadrado
    const a = tramo(t, .77, .92) ** 1.5, { x, y, lado } = M.cuadrado, o = c.piezas[2];
    if (a > 0) c.amarillo = { x: o.x, y: o.y, r: mezcla(14 * o.u, Math.hypot(Math.max(o.x - x, x + lado - o.x), Math.max(o.y - y, y + lado - o.y)) + 2, a) };
    return c;
  };

  /* ---------- Dibujo en 2D ---------- */
  const dibujo2D = () => {
    const ctx = lienzo.getContext("2d");
    // cierre: 0 = letra, 1 = círculo del isotipo
    const pieza = (k, e, cierre, color) => {
      ctx.save();
      ctx.translate(e.x, e.y); ctx.rotate(e.giro); ctx.scale(e.u, e.u);
      ctx.fillStyle = ctx.strokeStyle = color;
      if (k === 2) {                                   // I → círculo chico
        const w = mezcla(19.55, 68.1, cierre), h = mezcla(124.34, 68.1, cierre), hueco = 14 * cierre;
        ctx.beginPath();
        ctx.roundRect(-w / 2, -h / 2, w, h, w / 2 * cierre);
        if (hueco > .2) { ctx.moveTo(hueco, 0); ctx.arc(0, 0, hueco, 0, TAU, true); }
        ctx.fill("evenodd");
      } else {                                         // C y G → círculos grandes
        const r = mezcla(53.67, 59.2, cierre), abierto = 1 - cierre;
        ctx.lineWidth = mezcla(20.33, 20.07, cierre);
        ctx.beginPath();
        if (k === 1) ctx.arc(0, 0, r, 0, TAU - rad(43.2) * abierto);
        else ctx.arc(0, 0, r, rad(27.5) * abierto, TAU - rad(25.6) * abierto);
        if (cierre >= .999) ctx.closePath();
        ctx.stroke();
        if (k === 1 && abierto > .01) {                // travesaño de la G: a la derecha termina en la curva del círculo
          const x = mezcla(50, -4.25, abierto), R = r + ctx.lineWidth / 2, y0 = -6.78, y1 = 14.21;
          ctx.beginPath();
          ctx.moveTo(x, y0); ctx.arc(0, 0, R, Math.asin(y0 / R), Math.asin(y1 / R)); ctx.lineTo(x, y1);
          ctx.fill();
        }
      }
      ctx.restore();
    };
    const disco = (x, y, r, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, TAU); ctx.fill(); };

    return {
      medir: () => ctx.setTransform(lienzo.width / W, 0, 0, lienzo.height / H, 0, 0),
      pintar: (c) => {
        const { x, y, r } = c.blanco;
        ctx.fillStyle = r >= 1e5 ? BLANCO : NEGRO; ctx.fillRect(0, 0, W, H);
        if (c.reunir < 1) {
          const orden = [...c.piezas].reverse();     // las blancas quedan encima de las de color
          orden.forEach((p) => pieza(p.k, p, 0, p.color));
          if (r > 0) {                               // dentro del blanco, las letras pasan a negro
            ctx.save();
            ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip();
            ctx.fillStyle = BLANCO; ctx.fillRect(0, 0, W, H);
            orden.forEach((p) => pieza(p.k, p, 0, NEGRO));
            ctx.restore();
          }
          return;
        }
        if (c.amarillo) {
          const q = c.cuadrado;
          ctx.save();
          ctx.beginPath(); ctx.roundRect(q.x, q.y, q.lado, q.lado, q.radio); ctx.clip();
          disco(c.amarillo.x, c.amarillo.y, c.amarillo.r, AMARILLO);
          ctx.restore();
        }
        c.piezas.forEach((p) => pieza(p.k, p, c.cierre, NEGRO));
      },
    };
  };

  // Si se pide la versión 3D y el navegador no puede con ella, queda la 2D
  const quiere3D = new URLSearchParams(location.search).get("escena") === "3d";
  const dibujo = (quiere3D && window.CGIC_ESCENA_3D?.(lienzo, () => { if (viva && M) { dibujo.medir(); pintar(); } })) || dibujo2D();

  let avance = 0, cierre = 0;                          // lo que mueve el scroll y lo que se completa solo
  const pintar = () => {
    const t = tiempo(avance, cierre), llegaTitulo = paso(avance, .10, .18);
    dibujo.pintar(cuadroDe(avance, t));

    /* Textos */
    const ver = (el, o, y = 0) => { el.style.opacity = o; el.style.transform = y ? `translateY(${y}px)` : ""; el.style.visibility = o > 0 ? "" : "hidden"; };
    const sale = paso(t, .255, .305), despide = 1 - tramo(t, .53, .58);
    ver(titulo, llegaTitulo * (1 - sale), 28 * (1 - llegaTitulo) - sale * H * .08);
    linea2.style.clipPath = `inset(-10% ${100 - 100 * paso(t, .09, .18)}% -10% 0)`;
    ver(nombre, Math.min(tramo(t, .385, .415), despide), mezcla(18, 0, paso(t, .385, .415)));
    ver(pista, despide);                               // acompaña todo el scroll

    // La portada llega entera. El contenido real no se oculta a los lectores de pantalla: solo cambia su opacidad
    const llega = paso(t, .76, .92);
    [h1, bajada, botones].forEach((el) => { el.style.opacity = llega; el.style.transform = llega < 1 ? `translateY(${24 * (1 - llega)}px)` : ""; });
    botones.style.pointerEvents = llega > .5 ? "" : "none";
  };

  /* ---------- Scroll ---------- */
  let cuadro = 0, antes = 0, previo = 0;
  let completa = false, anclada = false;               // completa: el cierre va hacia la portada; anclada: ya se llegó al final
  const recorrido = () => escena.offsetHeight - H;
  const meta = () => tramo(-escena.getBoundingClientRect().top, 0, recorrido());
  // La escena está fija en la pantalla: mover el scroll dentro de ella no se nota
  const llevarA = (m) => window.scrollTo({ top: escena.getBoundingClientRect().top + window.scrollY + recorrido() * m, behavior: "instant" });
  const estadoCabecera = () => {
    const visible = viva && escena.offsetHeight > 0 && escena.getBoundingClientRect().bottom >= H - 1;
    raiz.classList.toggle("sobre-escena", visible);
    raiz.classList.toggle("en-negativo", visible && tiempo(avance, cierre) < .405);
    // Mientras dura la animación no se ve el botón de WhatsApp. La clase ya viene puesta desde el <head>
    raiz.classList.toggle("en-apertura", viva && escena.offsetHeight > 0 && cierre < 1);
  };
  // Freno: durante el cierre la página termina en la portada (ver escena.css), así el impulso del scroll no la pasa de largo.
  // Se suelta cuando la portada ya se vio un momento y el gesto terminó; si el gesto no para, a los TOPE milisegundos
  // Con el dedo el impulso es más corto que con un trackpad, así que se suelta antes
  const tactil = matchMedia("(pointer: coarse)").matches;
  const PAUSA = tactil ? 350 : 700, CALMA = 160, TOPE = tactil ? 1200 : 2200;
  let frenada = false, lista = 0, gesto = 0;           // sin ningún gesto todavía (un enlace directo a #que-es) no se frena
  const frenar = () => {
    frenada = true; lista = 0;
    raiz.style.setProperty("--freno", `${escena.offsetHeight + escena.getBoundingClientRect().top - escena.closest("main").getBoundingClientRect().top}px`);
    raiz.classList.add("escena-frenada");
    if (escena.getBoundingClientRect().bottom < H) llevarA(1);
  };
  const soltar = () => { frenada = false; raiz.classList.remove("escena-frenada"); };
  const revisarFreno = (ahora) => {
    if (!frenada) return;
    if (!completa) return soltar();
    if (cierre < 1) return;
    lista ||= ahora;
    if (ahora - lista >= TOPE || (ahora - lista >= PAUSA && ahora - gesto >= CALMA)) soltar();
  };
  // tope: lo más abajo que se llegó con la portada puesta. Subir se mide desde ahí y no desde el final de la escena:
  // en celular la barra de direcciones cambia el alto de la pantalla y ese final puede no alcanzarse
  let tope = 0;
  const decidir = (m) => {
    tope = anclada ? Math.max(tope, m) : 0;
    if (m < PASE) completa = anclada = false;
    else if (m > previo) { if (!completa && gesto) frenar(); completa = true; }
    else if (anclada && (tope - m) * recorrido() > 24) completa = anclada = false;   // al subir desde la portada, el cierre se deshace solo
    if (completa && m >= 1) anclada = true;
    previo = m;
  };
  const avanzar = (ahora) => {
    cuadro = 0;
    if (!viva || !fija.clientHeight) return soltar();
    const m = meta(), pasaron = ahora - antes || 16, dt = Math.min(64, pasaron);
    antes = ahora;
    decidir(m);
    const destino = cierre > 0 ? 1 : Math.min(1, m / PASE);
    avance += (destino - avance) * (1 - Math.exp(-dt / 95));      // sigue al scroll con un poco de inercia
    if (Math.abs(destino - avance) < (completa ? .004 : .0003)) avance = destino;
    if (completa && avance === 1) cierre = Math.min(1, cierre + Math.min(250, pasaron) / DURACION);   // con pocos cuadros por segundo dura lo mismo
    else if (!completa) cierre = Math.max(0, cierre - dt / REGRESO);
    if (!frenada && escena.getBoundingClientRect().bottom <= 0) avance = cierre = 1;          // ya pasó de largo
    pintar(); estadoCabecera();

    if (completa && cierre === 1 && !anclada) { anclada = true; llevarA(1); }
    else if (!completa && cierre === 0 && m >= PASE) llevarA(PASE * .985);
    revisarFreno(ahora);
    const quieta = completa ? cierre === 1 : cierre === 0 && avance === Math.min(1, meta() / PASE);
    if (!quieta || frenada) cuadro = requestAnimationFrame(avanzar);
  };
  const alMover = () => {
    if (!viva || !fija.clientHeight) return;
    if (!cuadro) { antes = performance.now(); cuadro = requestAnimationFrame(avanzar); }
  };
  // Al cargar, volver a Inicio o cambiar el tamaño: directo al estado que corresponde, salvo que haya un movimiento en curso
  const ubicar = () => {
    if (cuadro) return;
    const m = previo = meta();
    completa = anclada = m >= PASE;
    avance = Math.min(1, m / PASE); cierre = completa ? 1 : 0;
    if (completa && m < 1 && gesto) llevarA(1);
  };

  const quieto = matchMedia("(prefers-reduced-motion: reduce)");
  let ancho = 0, alcanza = false;                      // alcanza: la pantalla es bastante alta para la escena
  const preparar = () => {
    const visible = escena.offsetWidth > 0;
    // Con el dedo se decide una vez por ancho: la barra de direcciones cambia el alto en pleno scroll
    if (!tactil || window.innerWidth !== ancho) alcanza = window.innerHeight >= (window.innerWidth >= 700 ? 420 : 520);
    ancho = window.innerWidth;
    viva = !quieto.matches && alcanza && "roundRect" in CanvasRenderingContext2D.prototype;   // iPhone con iOS 15 o anterior: portada fija
    raiz.style.setProperty("--cab", `${cabecera.offsetHeight}px`);
    escena.classList.toggle("escena--viva", viva);
    if (!viva) soltar();
    if (!viva) [titulo, nombre, pista, h1, bajada, botones].forEach((el) => el.removeAttribute("style"));
    else if (visible) { medir(); dibujo.medir(); ubicar(); pintar(); }
    else W = 0;                                        // al volver a Inicio se mide de nuevo
    estadoCabecera();
  };
  window.addEventListener("scroll", alMover, { passive: true });
  ["wheel", "touchmove", "keydown", "pointerdown"].forEach((tipo) => window.addEventListener(tipo, () => { gesto = performance.now(); }, { passive: true }));
  // Los enlaces, el historial y el teclado no esperan al freno
  document.addEventListener("click", (ev) => { if (frenada && ev.target.closest("a")) { anclada = true; soltar(); } }, true);
  window.addEventListener("popstate", soltar);
  window.addEventListener("hashchange", () => { cancelAnimationFrame(cuadro); cuadro = 0; preparar(); });
  escena.closest("main").addEventListener("focusin", (ev) => {
    if (frenada && !escena.contains(ev.target)) { anclada = true; soltar(); ev.target.scrollIntoView({ block: "nearest" }); }
  });
  quieto.addEventListener("change", preparar);
  // Si la escena mide lo mismo no hay nada que rehacer (en celular, la barra de direcciones avisa a cada rato)
  const alCambiar = () => { if (!viva || fija.clientWidth !== W || fija.clientHeight !== H) preparar(); };
  new ResizeObserver(alCambiar).observe(fija);         // también avisa al entrar o salir de Inicio
  window.addEventListener("resize", alCambiar);
  document.fonts?.ready.then(preparar);
  // Con teclado, al llegar a los botones la escena va a su final
  botones.addEventListener("focusin", () => {
    if (viva && meta() < 1) llevarA(1);
  });
  preparar();
})();
